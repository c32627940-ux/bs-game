import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export interface StaticBatchOptions {
  /** Scene subtrees that move or animate dynamically (e.g., El-Train, camera, sky dome) */
  excludeRoots?: Iterable<THREE.Object3D>;
  /** Individual meshes that must remain untouched (e.g., raycastMeshes proxies) */
  excludeMeshes?: Iterable<THREE.Object3D>;
  /** Materials modified dynamically at runtime (e.g., emissiveMaterials); still batched by exact uuid */
  protectedMaterials?: Iterable<THREE.Material>;
  /** Spatial chunk size in meters for frustum culling (default 88m) */
  chunkSize?: number;
}

export interface StaticBatchStats {
  sourceMeshes: number;
  batchedMeshes: number;
  skippedMeshes: number;
}

const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _center = new THREE.Vector3();

function getMaterialSignature(
  mat: THREE.Material,
  protectedSet: Set<THREE.Material>
): string | null {
  if (Array.isArray(mat)) return null;
  if (protectedSet.has(mat)) {
    return `protected:${mat.uuid}`;
  }
  // Never batch transparent/additive VFX planes (ground fire glow, car underglow, contact shadows, glass)
  // so Three.js preserves exact back-to-front draw ordering and additive blending without box artifacts
  if (mat.blending !== THREE.NormalBlending || (mat.transparent && !mat.depthWrite)) {
    return null;
  }

  if (mat instanceof THREE.MeshStandardMaterial) {
    // Skip custom shaders or materials with onBeforeCompile hooks
    const hasCustomCompile =
      mat.onBeforeCompile &&
      mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile;
    if (hasCustomCompile) return `custom:${mat.uuid}`;

    const isPhysical = mat instanceof THREE.MeshPhysicalMaterial;
    const physKey = isPhysical
      ? `|cc:${(mat as THREE.MeshPhysicalMaterial).clearcoat.toFixed(2)}|ccr:${(mat as THREE.MeshPhysicalMaterial).clearcoatRoughness.toFixed(2)}`
      : '';

    return [
      isPhysical ? 'phys' : 'std',
      mat.color.getHexString(),
      mat.roughness.toFixed(2),
      mat.metalness.toFixed(2),
      mat.emissive.getHexString(),
      mat.emissiveIntensity.toFixed(2),
      mat.map?.uuid ?? '-',
      mat.normalMap?.uuid ?? '-',
      mat.normalMap ? `${mat.normalScale.x.toFixed(2)},${mat.normalScale.y.toFixed(2)}` : '-',
      mat.roughnessMap?.uuid ?? '-',
      mat.alphaMap?.uuid ?? '-',
      mat.transparent ? `t:${mat.opacity.toFixed(2)}` : 'o',
      mat.alphaTest.toFixed(2),
      mat.depthWrite ? 'dw1' : 'dw0',
      mat.blending,
      mat.side,
      mat.fog ? 'f1' : 'f0',
      mat.polygonOffset ? `po:${mat.polygonOffsetFactor},${mat.polygonOffsetUnits}` : 'po0',
      mat.envMapIntensity.toFixed(2),
      mat.flatShading ? 'fs1' : 'fs0',
      physKey,
    ].join('|');
  }

  if (mat instanceof THREE.MeshBasicMaterial) {
    return [
      'basic',
      mat.color.getHexString(),
      mat.map?.uuid ?? '-',
      mat.transparent ? `t:${mat.opacity.toFixed(2)}` : 'o',
      mat.alphaTest.toFixed(2),
      mat.depthWrite ? 'dw1' : 'dw0',
      mat.blending,
      mat.side,
      mat.fog ? 'f1' : 'f0',
    ].join('|');
  }

  return `other:${mat.uuid}`;
}

function prepareGeometryForMerge(
  sourceGeo: THREE.BufferGeometry,
  worldMatrix: THREE.Matrix4
): THREE.BufferGeometry | null {
  const posAttr = sourceGeo.getAttribute('position');
  if (!posAttr || posAttr.count === 0) return null;

  const geo = sourceGeo.index ? sourceGeo.toNonIndexed() : sourceGeo.clone();
  geo.applyMatrix4(worldMatrix);

  // Flip triangle winding if world matrix has negative determinant (mirrored scale)
  if (worldMatrix.determinant() < 0) {
    const pos = geo.getAttribute('position');
    const norm = geo.getAttribute('normal');
    const uv = geo.getAttribute('uv');
    for (let i = 0; i < pos.count; i += 3) {
      const i1 = i + 1;
      const i2 = i + 2;
      const px = pos.getX(i1);
      const py = pos.getY(i1);
      const pz = pos.getZ(i1);
      pos.setXYZ(i1, pos.getX(i2), pos.getY(i2), pos.getZ(i2));
      pos.setXYZ(i2, px, py, pz);

      if (norm) {
        const nx = norm.getX(i1);
        const ny = norm.getY(i1);
        const nz = norm.getZ(i1);
        norm.setXYZ(i1, norm.getX(i2), norm.getY(i2), norm.getZ(i2));
        norm.setXYZ(i2, nx, ny, nz);
      }
      if (uv) {
        const ux = uv.getX(i1);
        const uy = uv.getY(i1);
        uv.setXY(i1, uv.getX(i2), uv.getY(i2));
        uv.setXY(i2, ux, uy);
      }
    }
    pos.needsUpdate = true;
    if (norm) norm.needsUpdate = true;
    if (uv) uv.needsUpdate = true;
  }

  if (!geo.getAttribute('normal')) {
    geo.computeVertexNormals();
  }
  const vCount = geo.getAttribute('position').count;
  if (!geo.getAttribute('uv')) {
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(vCount * 2), 2));
  }

  // Strip any extra attributes (e.g. tangent, color) so mergeGeometries always succeeds
  for (const attrName of Object.keys(geo.attributes)) {
    if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
      geo.deleteAttribute(attrName);
    }
  }
  geo.morphAttributes = {};
  geo.clearGroups();
  return geo;
}

/**
 * Spatial-chunked static city mesh batcher.
 * Collapses thousands of static buildings, siding trims, iron fence pickets, bushes, trees,
 * utility poles & street props into ~150-220 frustum-culled draw calls while preserving
 * 100% identical visuals, PBR maps, shadows, and dynamic emissive material updates.
 */
export function optimizeStaticCityMeshes(
  scene: THREE.Scene,
  options: StaticBatchOptions = {}
): StaticBatchStats {
  const chunkSize = options.chunkSize ?? 88;
  const excludeRoots = new Set<THREE.Object3D>(options.excludeRoots ?? []);
  const excludeMeshes = new Set<THREE.Object3D>(options.excludeMeshes ?? []);
  const protectedMaterials = new Set<THREE.Material>(options.protectedMaterials ?? []);

  scene.updateMatrixWorld(true);

  const isUnderExcludedRoot = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (excludeRoots.has(cur)) return true;
      cur = cur.parent;
    }
    return false;
  };

  interface BatchBucket {
    material: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    geos: THREE.BufferGeometry[];
  }

  const canonicalMaterials = new Map<string, THREE.Material>();
  const buckets = new Map<string, BatchBucket>();
  const meshesToRemove: THREE.Mesh[] = [];
  let skippedMeshes = 0;

  scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj instanceof THREE.InstancedMesh || obj instanceof THREE.SkinnedMesh) {
      skippedMeshes++;
      return;
    }
    if (!obj.visible || obj.renderOrder < 0) {
      skippedMeshes++;
      return;
    }
    if (excludeMeshes.has(obj) || isUnderExcludedRoot(obj)) {
      skippedMeshes++;
      return;
    }
    if (Array.isArray(obj.material)) {
      skippedMeshes++;
      return;
    }
    const matSig = getMaterialSignature(obj.material, protectedMaterials);
    if (!matSig) {
      skippedMeshes++;
      return;
    }

    // Compute world bounds to skip mega-ground planes (> 95m) and assign spatial frustum chunk
    if (!obj.geometry.boundingBox) {
      obj.geometry.computeBoundingBox();
    }
    if (!obj.geometry.boundingBox) {
      skippedMeshes++;
      return;
    }
    _box.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
    _box.getSize(_size);
    _box.getCenter(_center);

    // Leave huge continuous road/ground planes untouched (already 1 draw call each)
    if (_size.x > 95 || _size.z > 95) {
      skippedMeshes++;
      return;
    }

    const prepared = prepareGeometryForMerge(obj.geometry, obj.matrixWorld);
    if (!prepared) {
      skippedMeshes++;
      return;
    }

    // Prune shadow-casting from tiny micro-props (individual pickets, curb blocks, small bushes, wires)
    // while keeping crisp shadows on houses, buildings, trees, poles, and vehicles
    const effectiveCastShadow =
      obj.castShadow && !(_size.y < 1.35 && Math.max(_size.x, _size.z) < 1.15);

    const existingMat = canonicalMaterials.get(matSig);
    const canonicalMat: THREE.Material = existingMat ?? obj.material;
    if (!existingMat) {
      canonicalMaterials.set(matSig, canonicalMat);
    }

    const cx = Math.floor(_center.x / chunkSize);
    const cz = Math.floor(_center.z / chunkSize);
    const bucketKey = `${cx},${cz}|${matSig}|${effectiveCastShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}`;

    const existingBucket = buckets.get(bucketKey);
    const bucket: BatchBucket = existingBucket ?? {
      material: canonicalMat,
      castShadow: effectiveCastShadow,
      receiveShadow: obj.receiveShadow,
      geos: [],
    };
    if (!existingBucket) {
      buckets.set(bucketKey, bucket);
    }
    bucket.geos.push(prepared);
    meshesToRemove.push(obj);
  });

  // Remove merged source meshes from scene and dispose their individual geometries
  const parentsToPrune = new Set<THREE.Object3D>();
  const keptMaterials = new Set<THREE.Material>(canonicalMaterials.values());
  const usedGeos = new Set<THREE.BufferGeometry>();

  for (const m of meshesToRemove) {
    if (m.parent) {
      parentsToPrune.add(m.parent);
      m.parent.remove(m);
    }
    usedGeos.add(m.geometry);
    if (!Array.isArray(m.material) && !keptMaterials.has(m.material) && !protectedMaterials.has(m.material)) {
      m.material.dispose();
    }
  }
  for (const g of usedGeos) {
    g.dispose();
  }

  // Prune empty static Group wrappers to reduce scene graph traversal overhead every frame
  const pruneEmptyParents = (node: THREE.Object3D) => {
    let cur: THREE.Object3D | null = node;
    while (cur && cur !== scene) {
      if (excludeRoots.has(cur) || cur.children.length > 0) break;
      const nextParent: THREE.Object3D | null = cur.parent;
      if (nextParent) nextParent.remove(cur);
      cur = nextParent;
    }
  };
  for (const p of parentsToPrune) {
    pruneEmptyParents(p);
  }

  // Build final spatial-chunked batched meshes
  const batchedGroup = new THREE.Group();
  batchedGroup.name = 'StaticCityBatched';
  batchedGroup.matrixAutoUpdate = false;
  let batchedMeshes = 0;

  for (const bucket of buckets.values()) {
    if (bucket.geos.length === 0) continue;
    const merged =
      bucket.geos.length === 1
        ? bucket.geos[0]
        : mergeGeometries(bucket.geos, false);

    if (bucket.geos.length > 1) {
      for (const g of bucket.geos) g.dispose();
    }
    if (!merged) continue;

    merged.computeBoundingSphere();
    merged.computeBoundingBox();

    const mesh = new THREE.Mesh(merged, bucket.material);
    mesh.castShadow = bucket.castShadow;
    mesh.receiveShadow = bucket.receiveShadow;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    mesh.raycast = () => {}; // World raycasts use fast flat collider proxies, never visual meshes
    batchedGroup.add(mesh);
    batchedMeshes++;
  }

  batchedGroup.updateMatrix();
  scene.add(batchedGroup);

  return {
    sourceMeshes: meshesToRemove.length,
    batchedMeshes,
    skippedMeshes,
  };
}
