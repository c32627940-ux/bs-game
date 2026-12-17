import { init as initRecast, NavMesh, NavMeshQuery } from '@recast-navigation/core';
import { generateSoloNavMesh } from '@recast-navigation/generators';
import { WorldBoxCollider } from './mapBuilder';
import { getCityElevation } from './terrain3d';

export interface NavWaypoint {
  x: number;
  z: number;
}

/**
 * Real Recast & Detour Navigation (WASM) NavMesh pathfinding engine for Zone 6 NPCs.
 *
 * Builds a clean walkable Recast Solo NavMesh from the city road/sidewalk plane +
 * every building & obstacle collider box, then serves real Detour shortest-path
 * queries (`computePath`, `findNearestWalkable`, `findRandomPointAround`) so gang
 * members, APD officers, and civilians smoothly route around buildings and alley cuts.
 */
export class RecastNavigationEngine {
  private navMesh: NavMesh | null = null;
  private query: NavMeshQuery | null = null;
  private ready = false;
  private disposed = false;

  public isReady(): boolean {
    return this.ready;
  }

  /**
   * Asynchronously initializes Recast WASM and bakes the Zone 6 walkable NavMesh.
   */
  public async init(colliders: WorldBoxCollider[]): Promise<void> {
    if (this.disposed || this.ready) return;
    try {
      await initRecast();
      if (this.disposed) return;

      const positions: number[] = [];
      const indices: number[] = [];

      const pushBox = (
        minX: number,
        minY: number,
        minZ: number,
        maxX: number,
        maxY: number,
        maxZ: number
      ) => {
        const base = positions.length / 3;
        positions.push(
          minX, minY, minZ,
          maxX, minY, minZ,
          maxX, maxY, minZ,
          minX, maxY, minZ,
          minX, minY, maxZ,
          maxX, minY, maxZ,
          maxX, maxY, maxZ,
          minX, maxY, maxZ
        );
        // Outward-facing triangles (CCW)
        indices.push(
          // +Y top
          base + 3, base + 7, base + 6, base + 3, base + 6, base + 2,
          // -Z back
          base + 0, base + 3, base + 2, base + 0, base + 2, base + 1,
          // +Z front
          base + 4, base + 5, base + 6, base + 4, base + 6, base + 7,
          // -X left
          base + 0, base + 4, base + 7, base + 0, base + 7, base + 3,
          // +X right
          base + 1, base + 2, base + 6, base + 1, base + 6, base + 5
        );
      };

      // 1. Subdivided 3D walkable city heightfield (-290..+290 in X, -236..+236 in Z) following getCityElevation
      const segX = 76;
      const segZ = 62;
      const minX = -290;
      const maxX = 290;
      const minZ = -236;
      const maxZ = 236;
      const stepX = (maxX - minX) / segX;
      const stepZ = (maxZ - minZ) / segZ;

      const baseGround = positions.length / 3;
      for (let iz = 0; iz <= segZ; iz++) {
        const z = minZ + iz * stepZ;
        for (let ix = 0; ix <= segX; ix++) {
          const x = minX + ix * stepX;
          positions.push(x, getCityElevation(x, z), z);
        }
      }
      const row = segX + 1;
      for (let iz = 0; iz < segZ; iz++) {
        for (let ix = 0; ix < segX; ix++) {
          const a = baseGround + iz * row + ix;
          const b = a + 1;
          const c = a + row;
          const d = c + 1;
          indices.push(a, c, d, a, d, b);
        }
      }

      // 2. Carve every solid obstacle/building/car/prop collider out of the walkable heightfield
      //    (compare against local ground elevation so hillside buildings & canopies filter accurately!)
      for (const col of colliders) {
        const cx = (col.minX + col.maxX) * 0.5;
        const cz = (col.minZ + col.maxZ) * 0.5;
        const gh = getCityElevation(cx, cz);
        if (col.minY > gh + 2.15) continue;
        if (col.maxY < gh + 0.35) continue;
        const w = col.maxX - col.minX;
        const d = col.maxZ - col.minZ;
        if (w < 0.35 || d < 0.35) continue;
        // Clamp obstacle tops relative to local hillside ground so Recast voxelizes fast & blocks roofs
        pushBox(
          col.minX,
          gh - 2.0,
          col.minZ,
          col.maxX,
          Math.min(gh + 5.2, Math.max(gh + 2.8, col.maxY)),
          col.maxZ
        );
      }

      const result = generateSoloNavMesh(positions, indices, {
        cs: 1.0,
        ch: 0.35,
        walkableSlopeAngle: 40,
        walkableHeight: 6,
        walkableClimb: 2,
        walkableRadius: 1,
        maxEdgeLen: 12,
        maxSimplificationError: 1.3,
        minRegionArea: 8,
        mergeRegionArea: 20,
        maxVertsPerPoly: 6,
        detailSampleDist: 6,
        detailSampleMaxError: 1,
      });

      if (this.disposed) {
        if (result.success) result.navMesh.destroy();
        return;
      }

      if (result.success) {
        this.navMesh = result.navMesh;
        this.query = new NavMeshQuery(this.navMesh, { maxNodes: 1024 });
        this.ready = true;
      } else {
        console.warn('[RecastNav] Solo NavMesh generation returned:', result.error);
      }
    } catch (err) {
      console.warn('[RecastNav] Initialization skipped:', err);
    }
  }

  /**
   * Computes a smooth Detour shortest path around buildings & walls from (fromX, fromZ) to (toX, toZ).
   * Returns null if Recast is still initializing or target is unreachable (caller falls back cleanly).
   */
  public computePath(
    fromX: number,
    fromZ: number,
    toX: number,
    toZ: number
  ): NavWaypoint[] | null {
    if (!this.ready || !this.query) return null;
    try {
      const res = this.query.computePath(
        { x: fromX, y: getCityElevation(fromX, fromZ) + 0.25, z: fromZ },
        { x: toX, y: getCityElevation(toX, toZ) + 0.25, z: toZ },
        {
          halfExtents: { x: 4.5, y: 4.5, z: 4.5 },
          maxPathPolys: 128,
          maxStraightPathPoints: 32,
        }
      );
      if (!res.success || !res.path || res.path.length < 2) return null;
      const out: NavWaypoint[] = [];
      // Skip index 0 (start position) and collect intermediate + final corners
      for (let i = 1; i < res.path.length; i++) {
        out.push({ x: res.path[i].x, z: res.path[i].z });
      }
      return out;
    } catch {
      return null;
    }
  }

  /**
   * Projects any world (x, z) coordinate onto the nearest valid Recast NavMesh polygon.
   */
  public findNearestWalkable(x: number, z: number): NavWaypoint | null {
    if (!this.ready || !this.query) return null;
    try {
      const res = this.query.findClosestPoint(
        { x, y: getCityElevation(x, z) + 0.25, z },
        { halfExtents: { x: 6, y: 4.5, z: 6 } }
      );
      if (!res.success) return null;
      return { x: res.point.x, z: res.point.z };
    } catch {
      return null;
    }
  }

  /**
   * Finds a random reachable walkable point on the Recast NavMesh within `radius` meters.
   */
  public findRandomPointAround(x: number, z: number, radius: number): NavWaypoint | null {
    if (!this.ready || !this.query) return null;
    try {
      const res = this.query.findRandomPointAroundCircle(
        { x, y: getCityElevation(x, z) + 0.25, z },
        radius,
        { halfExtents: { x: 5, y: 4.5, z: 5 } }
      );
      if (!res.success) return null;
      return { x: res.randomPoint.x, z: res.randomPoint.z };
    } catch {
      return null;
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.ready = false;
    if (this.query) {
      this.query.destroy();
      this.query = null;
    }
    if (this.navMesh) {
      this.navMesh.destroy();
      this.navMesh = null;
    }
  }
}
