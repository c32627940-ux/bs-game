import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { GraphicsQuality, TimeOfDay, WeatherMode } from './types';

export interface AtmosphericSkyUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTime: THREE.IUniform<number>;
  uTopColor: THREE.IUniform<THREE.Color>;
  uMidColor: THREE.IUniform<THREE.Color>;
  uHorizonColor: THREE.IUniform<THREE.Color>;
  uGroundColor: THREE.IUniform<THREE.Color>;
  uSunDir: THREE.IUniform<THREE.Vector3>;
  uSunColor: THREE.IUniform<THREE.Color>;
  uSunGlowStrength: THREE.IUniform<number>;
  uSunDiscSize: THREE.IUniform<number>;
  uCloudColor: THREE.IUniform<THREE.Color>;
  uCloudShadowColor: THREE.IUniform<THREE.Color>;
  uCloudCoverage: THREE.IUniform<number>;
  uStarIntensity: THREE.IUniform<number>;
  uCityGlowColor: THREE.IUniform<THREE.Color>;
  uCityGlowStrength: THREE.IUniform<number>;
  uIsMoon: THREE.IUniform<number>;
}

/**
 * Procedural GLSL Atmospheric Sky Dome Shader:
 * - Multi-band Rayleigh + Mie horizon scattering with seamless fog blending
 * - Crisp sun disc + golden corona (day/dusk) or cratered lunar disc (midnight)
 * - Dual-layer perspective-projected FBM cumulus + high wispy cirrus clouds
 * - Urban skyglow underside illumination on night clouds & twinkling multi-layer stars
 */
export function createAtmosphericSkyMaterial(): THREE.ShaderMaterial {
  const uniforms: AtmosphericSkyUniforms = {
    uTime: { value: 0 },
    uTopColor: { value: new THREE.Color(0x2864b4) },
    uMidColor: { value: new THREE.Color(0x6da4dc) },
    uHorizonColor: { value: new THREE.Color(0xcde0f2) },
    uGroundColor: { value: new THREE.Color(0x8899aa) },
    uSunDir: { value: new THREE.Vector3(-0.45, 0.72, 0.52).normalize() },
    uSunColor: { value: new THREE.Color(0xfff4da) },
    uSunGlowStrength: { value: 0.75 },
    uSunDiscSize: { value: 0.9988 },
    uCloudColor: { value: new THREE.Color(0xfffaf2) },
    uCloudShadowColor: { value: new THREE.Color(0x8aa2be) },
    uCloudCoverage: { value: 0.48 },
    uStarIntensity: { value: 0.0 },
    uCityGlowColor: { value: new THREE.Color(0xff9a44) },
    uCityGlowStrength: { value: 0.0 },
    uIsMoon: { value: 0.0 },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uGroundColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunGlowStrength;
      uniform float uSunDiscSize;
      uniform vec3 uCloudColor;
      uniform vec3 uCloudShadowColor;
      uniform float uCloudCoverage;
      uniform float uStarIntensity;
      uniform vec3 uCityGlowColor;
      uniform float uCityGlowStrength;
      uniform float uIsMoon;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      float valueNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.52;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += amp * valueNoise(p);
          p = rot * p * 2.05 + vec2(17.1, 31.7);
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vDir);
        float y = dir.y;
        float h = clamp(y, 0.0, 1.0);

        // Multi-band Rayleigh atmospheric sky gradient with rich zenith depth
        vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.26, h));
        sky = mix(sky, uTopColor, smoothstep(0.18, 0.84, h));

        // Mie forward scattering, atmospheric sun shafts & crisp sun/cratered-moon disc
        vec3 sunDir = normalize(uSunDir);
        float sunDot = max(dot(dir, sunDir), 0.0);
        float wideMie = pow(sunDot, 5.0) * 0.24 * uSunGlowStrength;
        float tightCorona = pow(sunDot, 44.0) * 0.46 * uSunGlowStrength;
        float disc = smoothstep(uSunDiscSize, uSunDiscSize + 0.0008, sunDot);
        sky += uSunColor * (wideMie + tightCorona) * smoothstep(-0.06, 0.14, y);
        if (disc > 0.005) {
          float discShade = 1.0;
          if (uIsMoon > 0.5) {
            // Subtle lunar maria crater pattern on midnight full moon
            vec2 moonUv = (dir.xy - sunDir.xy) * 42.0;
            float maria = fbm(moonUv + vec2(3.1, 5.4));
            discShade = mix(0.68, 1.15, smoothstep(0.32, 0.68, maria));
          }
          sky += uSunColor * disc * (uIsMoon > 0.5 ? 1.25 * discShade : 1.45) * smoothstep(-0.02, 0.05, y);
        }

        // Warm Atlanta downtown city-glow dome hugging the horizon
        if (uCityGlowStrength > 0.01) {
          float horizonBand = exp(-max(y, 0.0) * 8.2) * smoothstep(-0.08, 0.02, y);
          float azim = 0.68 + 0.32 * sin(atan(dir.x, dir.z) * 2.0 + 0.55);
          sky += uCityGlowColor * horizonBand * azim * uCityGlowStrength;
        }

        // Twinkling multi-layer starfield at midnight (two density tiers for realistic depth)
        if (uStarIntensity > 0.01 && y > 0.03) {
          vec2 starUv = dir.xz / (y + 0.24) * 62.0;
          vec2 cell = floor(starUv);
          vec2 local = fract(starUv) - 0.5;
          float rnd = hash21(cell);
          if (rnd > 0.962) {
            float d = length(local);
            float twinkle = 0.66 + 0.34 * sin(uTime * (2.0 + rnd * 4.8) + rnd * 62.0);
            float star = smoothstep(0.19, 0.02, d) * twinkle * smoothstep(0.05, 0.28, y);
            vec3 starCol = mix(vec3(0.80, 0.90, 1.0), vec3(1.0, 0.92, 0.78), fract(rnd * 37.0));
            sky += starCol * star * uStarIntensity * 1.55;
          }
        }

        // High-altitude wispy cirrus streaks for atmospheric depth
        if (y > 0.03 && uCloudCoverage > 0.05) {
          vec2 cirrusUv = dir.xz / (y + 0.28) * vec2(1.65, 0.48);
          float cStreak = fbm(cirrusUv + vec2(uTime * 0.004, -uTime * 0.002));
          float cirrusMask = smoothstep(0.60, 0.84, cStreak) * smoothstep(0.04, 0.26, y) * 0.24;
          sky = mix(sky, mix(uCloudColor, uSunColor, 0.25), cirrusMask);
        }

        // Perspective-projected drifting 3D volumetric-style cumulus clouds
        if (y > 0.015 && uCloudCoverage > 0.01) {
          vec2 cloudUv = dir.xz / (y + 0.16) * 0.74;
          vec2 drift = vec2(uTime * 0.0075, uTime * 0.0032);
          float n1 = fbm(cloudUv + drift);
          float n2 = fbm(cloudUv * 2.2 - drift * 1.35 + vec2(4.2, 8.7));
          float density = smoothstep(1.0 - uCloudCoverage, 1.0 - uCloudCoverage + 0.32, n1 * 0.70 + n2 * 0.36);

          // Self-shadowing + sunlit silver-lining rim towards uSunDir + urban city underglow at night
          float nLit = fbm(cloudUv + drift + sunDir.xz * 0.15);
          float litFactor = clamp(0.50 + (n1 - nLit) * 2.6 + pow(sunDot, 5.0) * 0.6, 0.0, 1.0);
          vec3 cloudCol = mix(uCloudShadowColor, uCloudColor, litFactor);
          cloudCol += uSunColor * pow(sunDot, 10.0) * 0.42 * uSunGlowStrength;
          if (uCityGlowStrength > 0.05) {
            cloudCol += uCityGlowColor * (1.0 - litFactor) * uCityGlowStrength * 0.45 * smoothstep(0.45, 0.05, y);
          }

          float horizonFade = smoothstep(0.02, 0.22, y);
          sky = mix(sky, cloudCol, density * horizonFade * 0.86);
        }

        // Seamless lower-hemisphere ground bounce transition
        if (y < 0.0) {
          sky = mix(uHorizonColor, uGroundColor, smoothstep(0.0, -0.35, y));
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
}

export function updateAtmosphericSkyUniforms(
  mat: THREE.ShaderMaterial,
  tod: TimeOfDay,
  sunPos: THREE.Vector3,
  weather: WeatherMode = 'clear'
): void {
  const u = mat.uniforms as AtmosphericSkyUniforms;
  u.uSunDir.value.copy(sunPos).normalize();
  if (tod === 'dusk') {
    u.uTopColor.value.setHex(0x2e4178);
    u.uMidColor.value.setHex(0x8874a4);
    u.uHorizonColor.value.setHex(0xe5ae96);
    u.uGroundColor.value.setHex(0x65524b);
    u.uSunColor.value.setHex(0xffc378);
    u.uSunGlowStrength.value = 0.85;
    u.uSunDiscSize.value = 0.9981;
    u.uCloudColor.value.setHex(0xffd4ae);
    u.uCloudShadowColor.value.setHex(0x5a5275);
    u.uCloudCoverage.value = 0.54;
    u.uStarIntensity.value = 0.16;
    u.uCityGlowColor.value.setHex(0xff8a46);
    u.uCityGlowStrength.value = 0.22;
    u.uIsMoon.value = 0.0;
  } else if (tod === 'midnight') {
    u.uTopColor.value.setHex(0x030712);
    u.uMidColor.value.setHex(0x0b1630);
    u.uHorizonColor.value.setHex(0x162442);
    u.uGroundColor.value.setHex(0x080c15);
    u.uSunColor.value.setHex(0xd4e6ff);
    u.uSunGlowStrength.value = 0.48;
    u.uSunDiscSize.value = 0.9987;
    u.uCloudColor.value.setHex(0x30456e);
    u.uCloudShadowColor.value.setHex(0x0b1222);
    u.uCloudCoverage.value = 0.38;
    u.uStarIntensity.value = 1.0;
    u.uCityGlowColor.value.setHex(0xff8e3c);
    u.uCityGlowStrength.value = 0.36;
    u.uIsMoon.value = 1.0;
  } else {
    // Crisp, vivid sunny Atlanta Georgia daylight sky with bright drifting cumulus & cirrus clouds
    u.uTopColor.value.setHex(0x2362b8);
    u.uMidColor.value.setHex(0x6da9e0);
    u.uHorizonColor.value.setHex(0xcbe0f2);
    u.uGroundColor.value.setHex(0x8899a8);
    u.uSunColor.value.setHex(0xfff5dc);
    u.uSunGlowStrength.value = 0.68;
    u.uSunDiscSize.value = 0.9985;
    u.uCloudColor.value.setHex(0xffffff);
    u.uCloudShadowColor.value.setHex(0x96b0cc);
    u.uCloudCoverage.value = 0.48;
    u.uStarIntensity.value = 0.0;
    u.uCityGlowColor.value.setHex(0xffffff);
    u.uCityGlowStrength.value = 0.0;
    u.uIsMoon.value = 0.0;
  }

  // Weather-reactive overcast atmospheric overrides (Rainstorm & Winter Snowfall!)
  if (weather === 'rain') {
    const stormTop = new THREE.Color(tod === 'midnight' ? 0x050912 : tod === 'dusk' ? 0x262e42 : 0x3b495c);
    const stormMid = new THREE.Color(tod === 'midnight' ? 0x0e1628 : tod === 'dusk' ? 0x4b4e63 : 0x627082);
    const stormHor = new THREE.Color(tod === 'midnight' ? 0x1a2438 : tod === 'dusk' ? 0x736b78 : 0x8d9aa8);
    u.uTopColor.value.lerp(stormTop, 0.72);
    u.uMidColor.value.lerp(stormMid, 0.74);
    u.uHorizonColor.value.lerp(stormHor, 0.72);
    u.uCloudColor.value.lerp(stormHor, 0.7);
    u.uCloudShadowColor.value.lerp(stormTop, 0.75);
    u.uCloudCoverage.value = 0.86;
    u.uSunGlowStrength.value *= 0.25;
    u.uStarIntensity.value *= 0.08;
  } else if (weather === 'snow') {
    const snowTop = new THREE.Color(tod === 'midnight' ? 0x0b1526 : tod === 'dusk' ? 0x5c6a84 : 0x8ea2b8);
    const snowMid = new THREE.Color(tod === 'midnight' ? 0x182740 : tod === 'dusk' ? 0x9aa4b8 : 0xb9c8d8);
    const snowHor = new THREE.Color(tod === 'midnight' ? 0x243652 : tod === 'dusk' ? 0xcad0dc : 0xdce6f0);
    u.uTopColor.value.lerp(snowTop, 0.82);
    u.uMidColor.value.lerp(snowMid, 0.84);
    u.uHorizonColor.value.lerp(snowHor, 0.86);
    u.uGroundColor.value.lerp(snowHor, 0.7);
    u.uCloudColor.value.lerp(new THREE.Color(tod === 'midnight' ? 0x3c5276 : 0xeef4fa), 0.78);
    u.uCloudShadowColor.value.lerp(snowTop, 0.65);
    u.uCloudCoverage.value = 0.84;
    u.uSunGlowStrength.value *= 0.38;
    u.uStarIntensity.value *= 0.14;
  }
}

/**
 * Generates physically-matched procedural urban IBL (Image-Based Lighting) via PMREMGenerator
 * for each time-of-day (Dusk, Midnight, Daytime). Replaces generic white indoor studio reflections
 * so car clearcoats, wet asphalt puddles, chrome rims, glass & brushed gunmetal reflect the
 * actual Atlanta sky gradient, sunset/moonlight bounce, and warm sodium streetlamps.
 */
export function createUrbanEnvironmentMaps(
  renderer: THREE.WebGLRenderer
): Record<TimeOfDay, THREE.Texture> {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileCubemapShader();

  const buildForMode = (mode: TimeOfDay): THREE.Texture => {
    const envScene = new THREE.Scene();

    // Sky/Ground bounce enclosure shell
    const domeGeo = new THREE.SphereGeometry(40, 24, 16);
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        topColor: {
          value: new THREE.Color(
            mode === 'dusk' ? 0x4b5e9c : mode === 'midnight' ? 0x050a18 : 0x3878c8
          ),
        },
        horizonColor: {
          value: new THREE.Color(
            mode === 'dusk' ? 0xebbfa9 : mode === 'midnight' ? 0x1e2c4c : 0xd6e6f5
          ),
        },
        groundColor: {
          value: new THREE.Color(
            mode === 'dusk' ? 0x5d4f48 : mode === 'midnight' ? 0x0d1018 : 0x4c5250
          ),
        },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 groundColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = h >= 0.0
            ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.55))
            : mix(horizonColor * 0.55, groundColor, pow(clamp(-h, 0.0, 1.0), 0.45));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    envScene.add(new THREE.Mesh(domeGeo, domeMat));

    // Soft, matte-friendly urban ambient light panels (subtle natural sky bounce without studio chrome glare)
    const panels: { pos: [number, number, number]; scale: [number, number, number]; color: number; intensity: number }[] =
      mode === 'dusk'
        ? [
            { pos: [-22, 12, 14], scale: [14, 10, 1], color: 0xffd7a0, intensity: 1.35 }, // Soft golden-hour sunset key
            { pos: [18, 20, -16], scale: [22, 14, 1], color: 0x8ea8ea, intensity: 0.72 }, // Twilight sky fill
            { pos: [0, 7, 18], scale: [18, 5, 1], color: 0xf2baa0, intensity: 0.55 }, // Warm peach horizon bounce
            { pos: [0, 7, -18], scale: [18, 5, 1], color: 0xd4b6cc, intensity: 0.46 }, // Rose-violet bounce
            { pos: [18, 6, 4], scale: [8, 3, 1], color: 0xff7038, intensity: 0.42 }, // Subtle rooftop orange neon
            { pos: [-18, 6, -6], scale: [8, 3, 1], color: 0x38e4ff, intensity: 0.42 }, // Subtle rooftop cyan neon
          ]
        : mode === 'midnight'
        ? [
            { pos: [16, 22, -14], scale: [10, 10, 1], color: 0xb2d2ff, intensity: 0.92 }, // Soft moonlight reflection
            { pos: [-16, 6, 14], scale: [14, 2.6, 1], color: 0xffaa44, intensity: 1.05 }, // Warm sodium streetlights
            { pos: [16, 6, 14], scale: [14, 2.6, 1], color: 0xffb259, intensity: 1.05 },
            { pos: [0, 5, -18], scale: [16, 2.6, 1], color: 0xff9838, intensity: 0.88 },
            { pos: [-18, 3.5, -4], scale: [7, 2.8, 1], color: 0xf43f5e, intensity: 0.55 }, // Storefront neon bounce
            { pos: [18, 3.5, -4], scale: [7, 2.8, 1], color: 0x38bdf8, intensity: 0.55 },
          ]
        : [
            { pos: [-14, 24, 18], scale: [16, 16, 1], color: 0xfff8e6, intensity: 1.15 }, // Natural Georgia daylight sun
            { pos: [18, 22, -16], scale: [24, 16, 1], color: 0x9ec5f0, intensity: 0.68 }, // Soft sky dome fill
            { pos: [0, 10, 22], scale: [22, 8, 1], color: 0xe6eff8, intensity: 0.48 }, // Horizon clouds
            { pos: [0, 10, -22], scale: [22, 8, 1], color: 0xd4e2f0, intensity: 0.42 },
          ];

    const boxGeo = new THREE.PlaneGeometry(1, 1);
    const panelMats: THREE.MeshBasicMaterial[] = [];
    for (const p of panels) {
      const col = new THREE.Color(p.color).multiplyScalar(p.intensity);
      const m = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
      panelMats.push(m);
      const mesh = new THREE.Mesh(boxGeo, m);
      mesh.position.set(p.pos[0], p.pos[1], p.pos[2]);
      mesh.scale.set(p.scale[0], p.scale[1], p.scale[2]);
      mesh.lookAt(0, 0, 0);
      envScene.add(mesh);
    }

    // 360-degree Urban Skyline Silhouette Ring inside PMREM cubemap
    const silBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const silBodyMat = new THREE.MeshBasicMaterial({
      color: mode === 'midnight' ? 0x0b101c : mode === 'dusk' ? 0x2c2938 : 0x5c6878,
    });
    const silWinWarm = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xffc066).multiplyScalar(mode === 'midnight' ? 0.72 : mode === 'dusk' ? 0.48 : 0.14),
    });
    const silWinCool = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0x7dd3fc).multiplyScalar(mode === 'midnight' ? 0.62 : mode === 'dusk' ? 0.38 : 0.16),
    });
    panelMats.push(silBodyMat, silWinWarm, silWinCool);

    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      const dist = 24;
      const h = 5 + ((i * 7) % 11) * 1.15;
      const w = 3.2 + (i % 3) * 1.1;
      const tower = new THREE.Mesh(silBoxGeo, silBodyMat);
      tower.position.set(Math.cos(ang) * dist, h * 0.5 - 2.5, Math.sin(ang) * dist);
      tower.scale.set(w, h, 2.2);
      tower.lookAt(0, tower.position.y, 0);
      envScene.add(tower);

      if (mode !== 'overcast' || i % 3 === 0) {
        const winStrip = new THREE.Mesh(boxGeo, i % 3 === 0 ? silWinCool : silWinWarm);
        winStrip.position.set(Math.cos(ang) * (dist - 1.25), h * 0.45 - 1.2, Math.sin(ang) * (dist - 1.25));
        winStrip.scale.set(w * 0.72, h * 0.45, 1);
        winStrip.lookAt(0, winStrip.position.y, 0);
        envScene.add(winStrip);
      }
    }

    const rt = pmrem.fromScene(envScene, 0.055);
    domeGeo.dispose();
    domeMat.dispose();
    boxGeo.dispose();
    silBoxGeo.dispose();
    panelMats.forEach((m) => m.dispose());
    return rt.texture;
  };

  const maps: Record<TimeOfDay, THREE.Texture> = {
    dusk: buildForMode('dusk'),
    midnight: buildForMode('midnight'),
    overcast: buildForMode('overcast'),
  };
  pmrem.dispose();
  return maps;
}

/**
 * Global PBR matte-calibration pass for static city architecture, streets, props & prison interiors.
 * Prevents plastic/wet-glazed reflections on concrete, brick, wood, drywall, asphalt, furniture & painted props
 * while keeping subtle, tasteful specular response on transparent glass, water puddles, and metallic hardware.
 */
export function calibrateWorldMaterials(root: THREE.Object3D): void {
  const seen = new Set<THREE.Material>();

  const calibrateOne = (mat: THREE.Material): void => {
    if (seen.has(mat)) return;
    seen.add(mat);

    const std = mat as THREE.MeshStandardMaterial;
    if (!('isMeshStandardMaterial' in std) || !std.isMeshStandardMaterial) return;

    const phys = mat as THREE.MeshPhysicalMaterial;
    const isPhysical = Boolean('isMeshPhysicalMaterial' in phys && phys.isMeshPhysicalMaterial);

    // Keep transparent glass & water softly reflective without blowing out like neon mirrors
    if (std.transparent && std.opacity < 0.94) {
      std.roughness = Math.max(std.roughness, 0.16);
      std.envMapIntensity = Math.min(std.envMapIntensity, 0.5);
      if (isPhysical) {
        phys.clearcoat = Math.min(phys.clearcoat, 0.32);
        phys.clearcoatRoughness = Math.max(phys.clearcoatRoughness, 0.22);
      }
      return;
    }

    // Preserve controlled satin clearcoat if explicitly flagged (e.g. car body paint)
    if (std.userData?.preserveCarPaint) {
      std.roughness = Math.max(std.roughness, 0.42);
      std.envMapIntensity = Math.min(std.envMapIntensity, 0.48);
      if (isPhysical) {
        phys.clearcoat = Math.min(phys.clearcoat, 0.34);
        phys.clearcoatRoughness = Math.max(phys.clearcoatRoughness, 0.32);
      }
      return;
    }

    // Metallic urban hardware (poles, fences, steel bars, doors, dumpsters, appliances, signs)
    if (std.metalness >= 0.45) {
      std.roughness = Math.max(std.roughness, 0.56);
      std.metalness = Math.min(std.metalness, 0.68);
      std.envMapIntensity = Math.min(std.envMapIntensity, 0.38);
      if (isPhysical) {
        phys.clearcoat = Math.min(phys.clearcoat, 0.08);
        phys.clearcoatRoughness = Math.max(phys.clearcoatRoughness, 0.42);
      }
      return;
    }

    // Everyday non-metallic urban materials (brick, concrete, asphalt, wood, plaster, plastic, furniture, fabric, foliage)
    std.roughness = Math.max(std.roughness, 0.78);
    std.metalness = Math.min(std.metalness, 0.08);
    std.envMapIntensity = Math.min(std.envMapIntensity, 0.22);
    if (isPhysical) {
      phys.clearcoat = 0;
      phys.clearcoatRoughness = Math.max(phys.clearcoatRoughness, 0.5);
      if (phys.sheen > 0.25) phys.sheen = 0.22;
    }
  };

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    if (Array.isArray(mesh.material)) {
      for (const m of mesh.material) calibrateOne(m);
    } else {
      calibrateOne(mesh.material);
    }
  });
}

/**
 * Custom AAA Filmic Color Grading, Luma Micro-Sharpen, Subtle Vignette & Razor-Center ADS Focus Pass.
 * Operates in linear HDR before OutputPass (ACESFilmic tone mapping + sRGB conversion).
 * Designed with disciplined AAA cinema values — crisp architectural edges, rich color depth, zero muddiness.
 */
const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uTime: { value: 0.0 },
    uShadowTint: { value: new THREE.Vector3(0.95, 0.97, 1.05) },
    uHighlightTint: { value: new THREE.Vector3(1.05, 1.0, 0.94) },
    uContrast: { value: 1.07 },
    uSaturation: { value: 1.08 },
    uVignetteStrength: { value: 0.24 },
    uAdsFocus: { value: 0.0 },
    uEnableDof: { value: 1.0 },
    uSharpen: { value: 0.16 },
    uGrainStrength: { value: 0.015 },
    uChromaEdge: { value: 0.0008 },
    uSpeedFactor: { value: 0.0 },
    uDamagePulse: { value: 0.0 },
    uSlowMoFactor: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform vec3 uShadowTint;
    uniform vec3 uHighlightTint;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uVignetteStrength;
    uniform float uAdsFocus;
    uniform float uEnableDof;
    uniform float uSharpen;
    uniform float uGrainStrength;
    uniform float uChromaEdge;
    uniform float uSpeedFactor;
    uniform float uDamagePulse;
    uniform float uSlowMoFactor;
    varying vec2 vUv;

    float filmHash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float radial = length(centered * vec2(1.18, 1.0));
      vec2 invRes = 1.0 / uResolution;

      // Base sample with peripheral lens dispersion + dynamic high-speed velocity pull (zero shift at screen center)
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      float speedEdge = smoothstep(0.28, 0.92, radial) * uSpeedFactor;
      float edgeDisp = smoothstep(0.38, 0.95, radial) * (uChromaEdge + uSpeedFactor * 0.0032 + uDamagePulse * 0.0022);
      if (edgeDisp > 0.00005) {
        vec2 dir = centered * edgeDisp;
        col.r = texture2D(tDiffuse, vUv + dir).r;
        col.b = texture2D(tDiffuse, vUv - dir).b;
      }

      // Subtle directional radial velocity streaks along viewport edges when speeding in a car
      if (speedEdge > 0.025) {
        vec2 radStep = centered * (0.0065 * speedEdge);
        vec3 s1 = texture2D(tDiffuse, vUv - radStep).rgb;
        vec3 s2 = texture2D(tDiffuse, vUv - radStep * 2.0).rgb;
        col = mix(col, (col * 0.50 + s1 * 0.32 + s2 * 0.18), speedEdge * 0.55);
      }

      // Subtle architectural micro-sharpen (clamped unsharp mask so brick, signs & weapons stay razor-crisp)
      float blurMask = smoothstep(0.32, 0.78, radial) * uAdsFocus * uEnableDof;
      if (uSharpen > 0.005 && blurMask < 0.05 && speedEdge < 0.12) {
        vec3 n = texture2D(tDiffuse, vUv + vec2(0.0, invRes.y)).rgb;
        vec3 s = texture2D(tDiffuse, vUv - vec2(0.0, invRes.y)).rgb;
        vec3 e = texture2D(tDiffuse, vUv + vec2(invRes.x, 0.0)).rgb;
        vec3 w = texture2D(tDiffuse, vUv - vec2(invRes.x, 0.0)).rgb;
        vec3 avg = (n + s + e + w) * 0.25;
        vec3 detail = clamp(col - avg, vec3(-0.15), vec3(0.15));
        col += detail * uSharpen;
      }

      // Subtle optical peripheral focus when aiming down sights (keeps center reticle 100% tack-sharp!)
      if (blurMask > 0.01) {
        vec2 texel = invRes * (1.85 * blurMask);
        vec3 s1 = texture2D(tDiffuse, vUv + vec2( texel.x,  texel.y)).rgb;
        vec3 s2 = texture2D(tDiffuse, vUv + vec2(-texel.x,  texel.y)).rgb;
        vec3 s3 = texture2D(tDiffuse, vUv + vec2( texel.x, -texel.y)).rgb;
        vec3 s4 = texture2D(tDiffuse, vUv + vec2(-texel.x, -texel.y)).rgb;
        vec3 blurred = (col * 2.0 + s1 + s2 + s3 + s4) * (1.0 / 6.0);
        col = mix(col, blurred, blurMask * 0.72);
      }

      // Sanitize HDR input (prevents HalfFloat NaN/Inf/negative black-box artifacts around additive VFX)
      col = vec3(
        col.r >= 0.0 ? min(col.r, 24.0) : 0.0,
        col.g >= 0.0 ? min(col.g, 24.0) : 0.0,
        col.b >= 0.0 ? min(col.b, 24.0) : 0.0
      );

      // Split-tone cinematic color grading (cool urban shadows + warm key highlights)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float highlightWeight = smoothstep(0.18, 0.85, luma);
      vec3 gradeTint = mix(uShadowTint, uHighlightTint, highlightWeight);
      col *= gradeTint;

      // Subtle S-curve micro-contrast & saturation refinement (epsilon floor avoids undefined pow(0, y))
      col = pow(max(col, vec3(1e-5)), vec3(uContrast));
      float gradedLuma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float dynSat = uSaturation * (1.0 - uSlowMoFactor * 0.56 - uDamagePulse * 0.24);
      col = mix(vec3(gradedLuma), col, max(0.22, dynSat));

      // Cinematic kill-focus / Wasted slow-motion steel-noir tint
      if (uSlowMoFactor > 0.01) {
        vec3 slowTint = mix(vec3(1.0), vec3(0.90, 0.96, 1.12), uSlowMoFactor * 0.65);
        col *= slowTint;
      }

      // Arterial crimson edge pulse when low health or absorbing gunfire
      if (uDamagePulse > 0.01) {
        float dmgMask = smoothstep(0.30, 0.96, radial) * uDamagePulse;
        col = mix(col, col * vec3(1.22, 0.42, 0.36) + vec3(0.20, 0.015, 0.015), dmgMask * 0.68);
      }

      // Clean optical lens vignette (tightens subtly during ADS, high speed & slow-mo)
      float vigAmt = uVignetteStrength + uAdsFocus * 0.14 + uSlowMoFactor * 0.24 + uSpeedFactor * 0.08;
      float vig = 1.0 - smoothstep(0.42, 1.05, radial) * vigAmt;
      col *= vig;

      // Ultra-fine 35mm organic film micro-grain (eliminates sky/fog gradient banding)
      if (uGrainStrength > 0.001) {
        float grain = filmHash(gl_FragCoord.xy + fract(uTime * 17.3) * 251.0) - 0.5;
        col += vec3(grain * (uGrainStrength + uSlowMoFactor * 0.016));
      }

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `,
};

export class CinematicPostPipeline {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private renderTarget: THREE.WebGLRenderTarget | null = null;
  private gtaoPass: GTAOPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private gradePass: ShaderPass | null = null;
  private outputPass: OutputPass | null = null;
  private fxaaPass: ShaderPass | null = null;

  private quality: GraphicsQuality = 'high';
  private timeOfDay: TimeOfDay = 'dusk';
  private weather: WeatherMode = 'clear';
  private width = 1280;
  private height = 720;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
    quality: GraphicsQuality,
    timeOfDay: TimeOfDay
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.quality = quality;
    this.timeOfDay = timeOfDay;

    this.rebuild();
  }

  public setQuality(quality: GraphicsQuality): void {
    if (this.quality === quality) return;
    this.quality = quality;
    this.rebuild();
  }

  public getQuality(): GraphicsQuality {
    return this.quality;
  }

  public setTimeOfDay(tod: TimeOfDay): void {
    this.timeOfDay = tod;
    this.applyAtmosphereParams();
  }

  public setWeather(weather: WeatherMode): void {
    this.weather = weather;
    this.applyAtmosphereParams();
  }

  public setAdsFactor(adsBlend: number): void {
    if (this.gradePass) {
      this.gradePass.uniforms['uAdsFocus'].value = adsBlend;
    }
  }

  public setGameplayFx(speedFactor: number, damagePulse: number, slowMoFactor: number): void {
    if (!this.gradePass) return;
    this.gradePass.uniforms['uSpeedFactor'].value = Math.max(0, Math.min(1, speedFactor));
    this.gradePass.uniforms['uDamagePulse'].value = Math.max(0, Math.min(1, damagePulse));
    this.gradePass.uniforms['uSlowMoFactor'].value = Math.max(0, Math.min(1, slowMoFactor));
  }

  public setTime(t: number): void {
    if (this.gradePass) {
      this.gradePass.uniforms['uTime'].value = t;
    }
  }

  public setSize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    if (!this.composer) return;

    const pr = this.renderer.getPixelRatio();
    this.composer.setPixelRatio(pr);
    this.composer.setSize(this.width, this.height);

    if (this.gtaoPass) {
      this.gtaoPass.setSize(
        Math.max(1, Math.floor(this.width * 0.5)),
        Math.max(1, Math.floor(this.height * 0.5))
      );
    }
    if (this.bloomPass) {
      const bloomScale = this.quality === 'ultra' ? 0.5 : 0.35;
      this.bloomPass.resolution.set(
        Math.max(1, Math.floor(this.width * bloomScale)),
        Math.max(1, Math.floor(this.height * bloomScale))
      );
    }
    if (this.gradePass) {
      this.gradePass.uniforms['uResolution'].value.set(this.width * pr, this.height * pr);
    }
    if (this.fxaaPass) {
      this.fxaaPass.uniforms['resolution'].value.set(
        1 / Math.max(1, this.width * pr),
        1 / Math.max(1, this.height * pr)
      );
    }
  }

  public render(): void {
    if (this.composer && (this.quality === 'high' || this.quality === 'ultra')) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private rebuild(): void {
    this.disposePasses();

    // Low & Medium render directly to screen in a single GPU pass for maximum FPS
    if (this.quality === 'low' || this.quality === 'medium') {
      return;
    }

    const pr = this.renderer.getPixelRatio();
    const maxSamples = this.renderer.capabilities.maxSamples || 0;
    const samples = this.quality === 'ultra' ? Math.min(4, maxSamples) : Math.min(2, maxSamples);

    this.renderTarget = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(this.width * pr)),
      Math.max(1, Math.floor(this.height * pr)),
      {
        type: THREE.HalfFloatType,
        samples,
      }
    );

    this.composer = new EffectComposer(this.renderer, this.renderTarget);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(this.width, this.height);

    // 1. Primary HDR Scene Render Pass
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // 2. Ground Truth Ambient Occlusion (GTAO) reserved for Ultra (renders an extra full scene pass)
    if (this.quality === 'ultra') {
      const gtao = new GTAOPass(
        this.scene,
        this.camera,
        Math.max(1, Math.floor(this.width * 0.5)),
        Math.max(1, Math.floor(this.height * 0.5))
      );
      gtao.output = GTAOPass.OUTPUT.Default;
      gtao.blendIntensity = 0.64;
      gtao.updateGtaoMaterial({
        radius: 0.78,
        distanceExponent: 1.65,
        thickness: 1.0,
        distanceFallOff: 0.88,
        scale: 1.15,
        samples: 8,
      });
      gtao.updatePdMaterial({
        lumaPhi: 10,
        depthPhi: 2,
        normalPhi: 3,
        radius: 3,
        radiusExponent: 1,
        rings: 2,
        samples: 6,
      });
      // Prevent GTAO from rendering sprites & transparent additive VFX (bullets, fire, headlights) as opaque black boxes
      const gtaoInternal = gtao as unknown as {
        scene: THREE.Scene;
        _visibilityCache: THREE.Object3D[];
        _overrideVisibility: () => void;
      };
      gtaoInternal._overrideVisibility = function () {
        const cache = this._visibilityCache;
        this.scene.traverse((obj: THREE.Object3D) => {
          if (!obj.visible) return;
          const anyObj = obj as THREE.Object3D & {
            isSprite?: boolean;
            isPoints?: boolean;
            isLine?: boolean;
            isLine2?: boolean;
            isMesh?: boolean;
            material?: THREE.Material | THREE.Material[];
          };
          let hide = Boolean(anyObj.isSprite || anyObj.isPoints || anyObj.isLine || anyObj.isLine2);
          if (!hide && anyObj.isMesh && anyObj.material) {
            const mat = anyObj.material;
            if (Array.isArray(mat)) {
              hide = mat.some((m) => m.transparent || !m.depthWrite);
            } else {
              hide = mat.transparent || !mat.depthWrite;
            }
          }
          if (hide) {
            obj.visible = false;
            cache.push(obj);
          }
        });
      };
      this.gtaoPass = gtao;
      this.composer.addPass(gtao);
    }

    // 3. Calibrated HDR Selective UnrealBloom (high thresholds so only true HDR highlights glow softly!)
    const bloomScale = this.quality === 'ultra' ? 0.5 : 0.35;
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(
        Math.max(1, Math.floor(this.width * bloomScale)),
        Math.max(1, Math.floor(this.height * bloomScale))
      ),
      0.14,
      0.34,
      1.08
    );
    this.composer.addPass(this.bloomPass);

    // 4. Filmic Color Grading, Split-Toning, Micro-Contrast, Vignette & ADS Peripheral Focus
    this.gradePass = new ShaderPass(CinematicGradeShader);
    this.gradePass.uniforms['uResolution'].value.set(this.width * pr, this.height * pr);
    this.gradePass.uniforms['uEnableDof'].value = this.quality === 'ultra' ? 1.0 : 0.0;
    this.composer.addPass(this.gradePass);

    // 5. ACESFilmic Tone Mapping + Linear-to-sRGB OutputPass
    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    // 6. Post-tonemap FXAA edge smoothing pass (eliminates architectural, wire & vehicle silhouette jaggies)
    this.fxaaPass = new ShaderPass(FXAAShader);
    this.fxaaPass.uniforms['resolution'].value.set(
      1 / Math.max(1, this.width * pr),
      1 / Math.max(1, this.height * pr)
    );
    this.composer.addPass(this.fxaaPass);

    this.applyAtmosphereParams();
  }

  private applyAtmosphereParams(): void {
    if (this.bloomPass) {
      if (this.timeOfDay === 'dusk') {
        this.bloomPass.threshold = 1.18;
        this.bloomPass.strength = 0.1;
        this.bloomPass.radius = 0.32;
      } else if (this.timeOfDay === 'midnight') {
        this.bloomPass.threshold = 1.08;
        this.bloomPass.strength = 0.18;
        this.bloomPass.radius = 0.38;
      } else {
        // Crisp Atlanta daylight: zero haze/washout on roofs, roads, clouds or signs
        this.bloomPass.threshold = 1.25;
        this.bloomPass.strength = 0.06;
        this.bloomPass.radius = 0.26;
      }
    }

    if (this.gradePass) {
      const u = this.gradePass.uniforms;
      u['uSharpen'].value = this.quality === 'ultra' ? 0.26 : 0.18;
      u['uChromaEdge'].value = this.quality === 'ultra' ? 0.0008 : 0.0005;
      if (this.timeOfDay === 'dusk') {
        // Golden-hour Atlanta sunset: cool indigo shadows + warm amber sunlit highlights
        u['uShadowTint'].value.set(0.94, 0.93, 1.08);
        u['uHighlightTint'].value.set(1.07, 1.01, 0.92);
        u['uContrast'].value = 1.09;
        u['uSaturation'].value = 1.04;
        u['uVignetteStrength'].value = 0.18;
        u['uGrainStrength'].value = 0.014;
      } else if (this.timeOfDay === 'midnight') {
        u['uShadowTint'].value.set(0.90, 0.95, 1.12);
        u['uHighlightTint'].value.set(1.08, 0.99, 0.91);
        u['uContrast'].value = 1.11;
        u['uSaturation'].value = 1.12;
        u['uVignetteStrength'].value = 0.25;
        u['uGrainStrength'].value = 0.019;
      } else {
        // Photoreal NaturalVision sunny daylight (Images 2 & 4): crisp contrast, natural muted palette
        u['uShadowTint'].value.set(0.96, 0.98, 1.04);
        u['uHighlightTint'].value.set(1.03, 1.01, 0.97);
        u['uContrast'].value = 1.09;
        u['uSaturation'].value = 1.03;
        u['uVignetteStrength'].value = 0.12;
        u['uGrainStrength'].value = 0.01;
      }

      // Weather-specific realistic filmic color grading accents
      if (this.weather === 'snow') {
        u['uShadowTint'].value.multiply(new THREE.Vector3(0.96, 0.99, 1.06));
        u['uHighlightTint'].value.multiply(new THREE.Vector3(0.97, 0.99, 1.04));
        u['uSaturation'].value *= 0.9;
        u['uContrast'].value *= 0.98;
      } else if (this.weather === 'rain') {
        u['uShadowTint'].value.multiply(new THREE.Vector3(0.94, 0.98, 1.05));
        u['uContrast'].value *= 1.03;
      }
    }
  }

  private disposePasses(): void {
    this.gtaoPass?.dispose();
    this.gtaoPass = null;
    this.bloomPass?.dispose();
    this.bloomPass = null;
    this.gradePass?.dispose();
    this.gradePass = null;
    this.outputPass?.dispose();
    this.outputPass = null;
    this.fxaaPass?.dispose();
    this.fxaaPass = null;
    this.composer?.dispose();
    this.composer = null;
    this.renderTarget?.dispose();
    this.renderTarget = null;
  }

  public dispose(): void {
    this.disposePasses();
  }
}
