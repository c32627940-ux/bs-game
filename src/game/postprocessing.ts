import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { GraphicsQuality, TimeOfDay, WeatherMode } from './types';

// Shared live shader uniforms updated once per frame (zero GC) for wind-swaying foliage & rain-rippled puddles
export const LIVE_WORLD_SHADER_UNIFORMS = {
  uTime: { value: 0 },
  uRain: { value: 0 },
  uWind: { value: 1.0 },
  uSunDir: { value: new THREE.Vector3(-0.6, 0.45, 0.5).normalize() },
  uSunColor: { value: new THREE.Color(0xffc98e) },
  uNightFactor: { value: 0.0 },
};

export function updateLiveWorldShaders(
  time: number,
  rainFactor: number,
  windStrength: number,
  sunDir: THREE.Vector3,
  sunColor: THREE.Color,
  nightFactor: number
): void {
  LIVE_WORLD_SHADER_UNIFORMS.uTime.value = time;
  LIVE_WORLD_SHADER_UNIFORMS.uRain.value = rainFactor;
  LIVE_WORLD_SHADER_UNIFORMS.uWind.value = windStrength;
  LIVE_WORLD_SHADER_UNIFORMS.uSunDir.value.copy(sunDir).normalize();
  LIVE_WORLD_SHADER_UNIFORMS.uSunColor.value.copy(sunColor);
  LIVE_WORLD_SHADER_UNIFORMS.uNightFactor.value = nightFactor;
}

/**
 * Enhances street puddle MeshPhysicalMaterial via onBeforeCompile:
 * - Organic world-space FBM puddle edge erosion (eliminates geometric circle borders)
 * - Real-time animated concentric raindrop impact ripples + wind micro-ripples in normals
 * - Grazing-angle Fresnel sky & neon sheen while surrounding dry asphalt stays strictly matte
 */
export function enhancePuddleMaterial(mat: THREE.MeshPhysicalMaterial): void {
  if (mat.userData.__puddleEnhanced) return;
  mat.userData.__puddleEnhanced = true;
  mat.customProgramCacheKey = () => 'zone6_gta6_puddle_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uPuddleTime = LIVE_WORLD_SHADER_UNIFORMS.uTime;
    shader.uniforms.uPuddleRain = LIVE_WORLD_SHADER_UNIFORMS.uRain;
    shader.uniforms.uPuddleNight = LIVE_WORLD_SHADER_UNIFORMS.uNightFactor;

    shader.vertexShader =
      `varying vec3 vPuddleWorld;\nvarying vec2 vPuddleLocalUv;\n` +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `
        #include <worldpos_vertex>
        vPuddleWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vPuddleLocalUv = uv;
        `
      );

    shader.fragmentShader =
      `
      uniform float uPuddleTime;
      uniform float uPuddleRain;
      uniform float uPuddleNight;
      varying vec3 vPuddleWorld;
      varying vec2 vPuddleLocalUv;

      float puddleHash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }

      float puddleNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(puddleHash(i), puddleHash(i + vec2(1.0, 0.0)), u.x),
          mix(puddleHash(i + vec2(0.0, 1.0)), puddleHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      vec2 puddleRippleGrad(vec2 wp, float t, float rain) {
        vec2 grad = vec2(
          sin(wp.x * 5.2 + t * 1.4) * cos(wp.y * 4.7 - t * 1.1),
          cos(wp.x * 4.5 - t * 1.2) * sin(wp.y * 5.6 + t * 1.5)
        ) * 0.018;
        if (rain > 0.05) {
          vec2 cellUv = wp * 1.45;
          vec2 cellId = floor(cellUv);
          vec2 local = fract(cellUv) - 0.5;
          float rnd = puddleHash(cellId);
          float cycle = fract(t * (0.95 + rnd * 0.55) + rnd * 13.7);
          vec2 dropPos = (vec2(puddleHash(cellId + 7.1), puddleHash(cellId + 19.3)) - 0.5) * 0.52;
          vec2 dVec = local - dropPos;
          float d = length(dVec) + 0.0001;
          float ring = sin((d - cycle * 0.48) * 52.0) * exp(-d * 7.5) * (1.0 - cycle);
          float mask = smoothstep(0.45, 0.02, abs(d - cycle * 0.44));
          grad += (dVec / d) * ring * mask * rain * 0.24;
        }
        return grad;
      }
      ` +
      shader.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
          #include <normal_fragment_maps>
          vec2 rGrad = puddleRippleGrad(vPuddleWorld.xz, uPuddleTime, uPuddleRain);
          normal = normalize(normal + vec3(rGrad.x, rGrad.y, 0.0));
          `
        )
        .replace(
          '#include <dithering_fragment>',
          `
          vec2 pCent = vPuddleLocalUv * 2.0 - 1.0;
          float radialD = length(pCent);
          float edgeN = puddleNoise(vPuddleWorld.xz * 1.35) * 0.32 + puddleNoise(vPuddleWorld.xz * 3.1) * 0.14;
          float organicMask = 1.0 - smoothstep(0.42, 0.94, radialD + edgeN - 0.22);
          if (organicMask < 0.02) discard;
          vec3 vDirP = normalize(cameraPosition - vPuddleWorld);
          float fresP = pow(1.0 - max(dot(vDirP, vec3(0.0, 1.0, 0.0)), 0.0), 3.2);
          // Subtle Demo City wet-asphalt pool glint catching warm amber streetlamps & twilight sky (strictly inside puddles!)
          vec3 wetGlint = mix(vec3(0.11, 0.15, 0.24), vec3(0.26, 0.17, 0.10), uPuddleNight * 0.72 + 0.18);
          gl_FragColor.rgb += wetGlint * fresP * (0.09 + uPuddleNight * 0.11 + uPuddleRain * 0.18);
          gl_FragColor.a *= organicMask * mix(0.58, 0.94, fresP);
          #include <dithering_fragment>
          `
        );
  };
  mat.needsUpdate = true;
}

/**
 * Enhances shared tree & bush foliage materials via onBeforeCompile:
 * - Organic GPU vertex wind sway (height-weighted so roots stay grounded while canopies rustle)
 * - Sunlit chlorophyll subsurface scattering (warm translucent glow on backlit leaf rims)
 */
export function enhanceFoliageMaterial(mat: THREE.MeshStandardMaterial): void {
  if (mat.userData.__foliageEnhanced) return;
  mat.userData.__foliageEnhanced = true;
  mat.customProgramCacheKey = () => 'zone6_gta6_foliage_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = LIVE_WORLD_SHADER_UNIFORMS.uTime;
    shader.uniforms.uWindAmp = LIVE_WORLD_SHADER_UNIFORMS.uWind;
    shader.uniforms.uFoliageSunDir = LIVE_WORLD_SHADER_UNIFORMS.uSunDir;
    shader.uniforms.uFoliageSunColor = LIVE_WORLD_SHADER_UNIFORMS.uSunColor;

    shader.vertexShader =
      `
      uniform float uWindTime;
      uniform float uWindAmp;
      varying vec3 vLeafWorldPos;
      ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 leafWp = modelMatrix * vec4(transformed, 1.0);
        float swayH = clamp((leafWp.y - 0.5) * 0.16, 0.0, 1.0);
        float gust = sin(uWindTime * 1.45 + leafWp.x * 0.22 + leafWp.z * 0.19);
        float flutter = sin(uWindTime * 3.8 + leafWp.x * 1.7 - leafWp.z * 1.4) * 0.28;
        float disp = (gust + flutter) * 0.11 * uWindAmp * swayH;
        transformed.x += disp;
        transformed.z += disp * 0.65;
        vLeafWorldPos = leafWp.xyz;
        `
      );

    shader.fragmentShader =
      `
      uniform vec3 uFoliageSunDir;
      uniform vec3 uFoliageSunColor;
      varying vec3 vLeafWorldPos;
      ` +
      shader.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `
        #include <lights_fragment_end>
        // Warm backlit leaf subsurface translucency when sun shines through canopy (strictly matte foliage, zero specular shine)
        vec3 leafViewDir = normalize(cameraPosition - vLeafWorldPos);
        float backLit = pow(clamp(dot(leafViewDir, -normalize(uFoliageSunDir)), 0.0, 1.0), 3.0);
        float sunUp = smoothstep(0.02, 0.28, uFoliageSunDir.y);
        reflectedLight.directDiffuse += diffuseColor.rgb * uFoliageSunColor * backLit * sunUp * 0.36;
        reflectedLight.directSpecular *= 0.06;
        reflectedLight.indirectSpecular *= 0.0;
        `
      );
  };
  mat.needsUpdate = true;
}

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
        if (y > 0.025 && uCloudCoverage > 0.05) {
          vec2 cirrusUv = dir.xz / (y + 0.26) * vec2(1.75, 0.46);
          float cStreak = fbm(cirrusUv + vec2(uTime * 0.0042, -uTime * 0.0021));
          float cirrusMask = smoothstep(0.58, 0.85, cStreak) * smoothstep(0.03, 0.25, y) * 0.28;
          sky = mix(sky, mix(uCloudColor, uSunColor, 0.32), cirrusMask);
        }

        // GTA 6 / RAGE 9 Volumetric Multi-Layer Cumulus Clouds with Henyey-Greenstein Silver Lining
        if (y > 0.012 && uCloudCoverage > 0.01) {
          vec2 cloudUv = dir.xz / (y + 0.145) * 0.72;
          vec2 drift = vec2(uTime * 0.0072, uTime * 0.0031);
          float baseN = fbm(cloudUv + drift);
          float detailN = fbm(cloudUv * 2.35 - drift * 1.45 + vec2(4.2, 8.7));
          float billowN = fbm(cloudUv * 4.8 + drift * 0.9 + vec2(11.3, 2.9));
          float shape = baseN * 0.62 + detailN * 0.28 + billowN * 0.14;
          float cov = 1.0 - uCloudCoverage;
          float density = smoothstep(cov, cov + 0.30, shape);

          // 3-step optical depth march toward sun for true volumetric anvil self-shadowing & coral-gold rims
          vec2 sunStep = sunDir.xz * 0.085;
          float s1 = fbm(cloudUv + drift + sunStep);
          float s2 = fbm(cloudUv + drift + sunStep * 2.3);
          float s3 = fbm(cloudUv * 2.35 - drift * 1.45 + vec2(4.2, 8.7) + sunStep * 1.8);
          float opticalDepth = clamp((s1 * 0.5 + s2 * 0.35 + s3 * 0.25 - baseN * 0.55) * 3.1, 0.0, 1.0);
          float powder = 1.0 - exp(-density * 2.8);
          float hgPhase = 0.25 / pow(1.0 + 0.52 - 1.44 * sunDot, 1.5);
          float silverLining = clamp(hgPhase * 0.14, 0.0, 1.25) * (1.0 - opticalDepth * 0.65) * uSunGlowStrength;

          float litFactor = clamp(0.56 - opticalDepth * 0.62 + pow(sunDot, 4.0) * 0.45, 0.0, 1.0);
          vec3 cloudCol = mix(uCloudShadowColor, uCloudColor, litFactor);
          cloudCol += uSunColor * silverLining * (0.55 + 0.45 * powder);
          if (uCityGlowStrength > 0.04) {
            cloudCol += uCityGlowColor * (1.0 - litFactor) * uCityGlowStrength * 0.52 * smoothstep(0.48, 0.04, y);
          }

          // Humid Southern atmospheric perspective blending distant clouds into horizon haze
          float horizonFade = smoothstep(0.015, 0.20, y);
          vec3 hazyCloud = mix(uHorizonColor, cloudCol, smoothstep(0.02, 0.26, y));
          sky = mix(sky, hazyCloud, density * horizonFade * 0.90);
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
    // Demo City Inspired Blue-Hour Twilight: deep indigo zenith -> atmospheric slate-violet mid -> warm amber-coral urban horizon
    u.uTopColor.value.setHex(0x0c1733);
    u.uMidColor.value.setHex(0x2d3c63);
    u.uHorizonColor.value.setHex(0xc98a72);
    u.uGroundColor.value.setHex(0x282736);
    u.uSunColor.value.setHex(0xffb86c);
    u.uSunGlowStrength.value = 0.88;
    u.uSunDiscSize.value = 0.9982;
    u.uCloudColor.value.setHex(0xe4a988);
    u.uCloudShadowColor.value.setHex(0x262e48);
    u.uCloudCoverage.value = 0.56;
    u.uStarIntensity.value = 0.34;
    u.uCityGlowColor.value.setHex(0xff8e3c);
    u.uCityGlowStrength.value = 0.44;
    u.uIsMoon.value = 0.0;
  } else if (tod === 'midnight') {
    u.uTopColor.value.setHex(0x020612);
    u.uMidColor.value.setHex(0x09142c);
    u.uHorizonColor.value.setHex(0x172444);
    u.uGroundColor.value.setHex(0x070b14);
    u.uSunColor.value.setHex(0xd6e8ff);
    u.uSunGlowStrength.value = 0.56;
    u.uSunDiscSize.value = 0.9986;
    u.uCloudColor.value.setHex(0x324a78);
    u.uCloudShadowColor.value.setHex(0x091020);
    u.uCloudCoverage.value = 0.42;
    u.uStarIntensity.value = 1.0;
    u.uCityGlowColor.value.setHex(0xff8438);
    u.uCityGlowStrength.value = 0.42;
    u.uIsMoon.value = 1.0;
  } else {
    // Vivid GTA 6 Southern Summer Daylight: rich azure zenith, warm humid horizon haze & sculpted billowing cumulus
    u.uTopColor.value.setHex(0x1b58b4);
    u.uMidColor.value.setHex(0x62a4e2);
    u.uHorizonColor.value.setHex(0xd0e3f4);
    u.uGroundColor.value.setHex(0x8090a0);
    u.uSunColor.value.setHex(0xfff4d6);
    u.uSunGlowStrength.value = 0.78;
    u.uSunDiscSize.value = 0.9984;
    u.uCloudColor.value.setHex(0xffffff);
    u.uCloudShadowColor.value.setHex(0x88a4c4);
    u.uCloudCoverage.value = 0.52;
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
export function createUrbanEnvironmentMap(
  renderer: THREE.WebGLRenderer,
  mode: TimeOfDay
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileCubemapShader();

  const buildForMode = (targetMode: TimeOfDay): THREE.Texture => {
    const mode = targetMode;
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

    // Ultra-soft, matte-safe urban sky bounce panels (gentle color fill with zero studio-lightbox glare)
    const panels: { pos: [number, number, number]; scale: [number, number, number]; color: number; intensity: number }[] =
      mode === 'dusk'
        ? [
            { pos: [-22, 12, 14], scale: [14, 10, 1], color: 0xffd7a0, intensity: 0.64 }, // Soft golden-hour sunset key
            { pos: [18, 20, -16], scale: [22, 14, 1], color: 0x8ea8ea, intensity: 0.38 }, // Twilight sky fill
            { pos: [0, 7, 18], scale: [18, 5, 1], color: 0xf2baa0, intensity: 0.28 }, // Warm peach horizon bounce
            { pos: [0, 7, -18], scale: [18, 5, 1], color: 0xd4b6cc, intensity: 0.24 }, // Rose-violet bounce
            { pos: [18, 6, 4], scale: [8, 3, 1], color: 0xff7038, intensity: 0.22 }, // Subtle rooftop orange neon
            { pos: [-18, 6, -6], scale: [8, 3, 1], color: 0x38e4ff, intensity: 0.22 }, // Subtle rooftop cyan neon
          ]
        : mode === 'midnight'
        ? [
            { pos: [16, 22, -14], scale: [10, 10, 1], color: 0xb2d2ff, intensity: 0.48 }, // Soft moonlight reflection
            { pos: [-16, 6, 14], scale: [14, 2.6, 1], color: 0xffaa44, intensity: 0.54 }, // Warm sodium streetlights
            { pos: [16, 6, 14], scale: [14, 2.6, 1], color: 0xffb259, intensity: 0.54 },
            { pos: [0, 5, -18], scale: [16, 2.6, 1], color: 0xff9838, intensity: 0.44 },
            { pos: [-18, 3.5, -4], scale: [7, 2.8, 1], color: 0xf43f5e, intensity: 0.28 }, // Storefront neon bounce
            { pos: [18, 3.5, -4], scale: [7, 2.8, 1], color: 0x38bdf8, intensity: 0.28 },
          ]
        : [
            { pos: [-14, 24, 18], scale: [16, 16, 1], color: 0xfff8e6, intensity: 0.56 }, // Natural Georgia daylight sun
            { pos: [18, 22, -16], scale: [24, 16, 1], color: 0x9ec5f0, intensity: 0.36 }, // Soft sky dome fill
            { pos: [0, 10, 22], scale: [22, 8, 1], color: 0xe6eff8, intensity: 0.26 }, // Horizon clouds
            { pos: [0, 10, -22], scale: [22, 8, 1], color: 0xd4e2f0, intensity: 0.22 },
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

    const rt = pmrem.fromScene(envScene, 0.09);
    domeGeo.dispose();
    domeMat.dispose();
    boxGeo.dispose();
    silBoxGeo.dispose();
    panelMats.forEach((m) => m.dispose());
    return rt.texture;
  };

  const tex = buildForMode(mode);
  pmrem.dispose();
  return tex;
}

export function createUrbanEnvironmentMaps(
  renderer: THREE.WebGLRenderer
): Record<TimeOfDay, THREE.Texture> {
  return {
    dusk: createUrbanEnvironmentMap(renderer, 'dusk'),
    midnight: createUrbanEnvironmentMap(renderer, 'midnight'),
    overcast: createUrbanEnvironmentMap(renderer, 'overcast'),
  };
}

/**
 * Global PBR matte-calibration pass for all static & dynamic geometry (buildings, roads, sidewalks,
 * vehicles, characters, weapons, props & prison interiors).
 * Eliminates plastic/wet-glazed Fresnel shine by normalizing roughness/metalness/envMapIntensity,
 * removing glossy roughnessMaps on matte surfaces, clamping steep normalMap glints, and attaching
 * a shared lightweight GLSL specular-damping hook (when applyShaderClamp is true, after static batching).
 */
function applySpecularClampShader(
  mat: THREE.MeshStandardMaterial,
  cacheKey: string,
  directScale: number,
  indirectScale: number
): void {
  if (mat.userData.__matteShaderKey === cacheKey) return;
  // Never overwrite specialized shaders such as foliage wind sway or rain puddles
  const hasForeignCompile =
    mat.onBeforeCompile &&
    mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile &&
    !mat.userData.__matteShaderKey;
  if (hasForeignCompile) return;

  mat.userData.__matteShaderKey = cacheKey;
  mat.customProgramCacheKey = () => cacheKey;
  const dStr = directScale.toFixed(3);
  const iStr = indirectScale.toFixed(3);
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `
      #include <lights_fragment_end>
      reflectedLight.directSpecular *= ${dStr};
      reflectedLight.indirectSpecular *= ${iStr};
      `
    );
  };
  mat.needsUpdate = true;
}

export function calibrateWorldMaterials(
  root: THREE.Object3D,
  applyShaderClamp = true
): void {
  const seen = new Set<THREE.Material>();

  const calibrateOne = (mat: THREE.Material): void => {
    if (seen.has(mat)) return;
    seen.add(mat);

    const std = mat as THREE.MeshStandardMaterial;
    if (!('isMeshStandardMaterial' in std) || !std.isMeshStandardMaterial) return;

    const phys = mat as THREE.MeshPhysicalMaterial;
    const isPhysical = Boolean('isMeshPhysicalMaterial' in phys && phys.isMeshPhysicalMaterial);

    // Preserve specialized puddle shader settings while keeping glare controlled
    if (mat.userData?.__puddleEnhanced) {
      std.roughness = Math.max(std.roughness, 0.34);
      std.envMapIntensity = Math.min(std.envMapIntensity, 0.24);
      if (isPhysical) {
        phys.clearcoat = Math.min(phys.clearcoat, 0.14);
        phys.clearcoatRoughness = Math.max(phys.clearcoatRoughness, 0.42);
        phys.specularIntensity = Math.min(phys.specularIntensity ?? 1.0, 0.22);
      }
      return;
    }

    // Transparent glass (car windows, storefront glass) — clean tint with zero blinding glare
    if (std.transparent && std.opacity < 0.94) {
      std.roughness = Math.max(std.roughness, 0.65);
      std.metalness = 0;
      std.envMapIntensity = Math.min(std.envMapIntensity, 0.06);
      if (isPhysical) {
        phys.clearcoat = 0;
        phys.clearcoatRoughness = 1.0;
        phys.specularIntensity = 0.14;
        phys.iridescence = 0;
      }
      if (applyShaderClamp) {
        applySpecularClampShader(std, 'zone6_glass_soft_v1', 0.18, 0.14);
      }
      return;
    }

    // Vehicle body paint — grounded lived-in matte-satin street paint (never glossy candy plastic)
    if (std.userData?.preserveCarPaint) {
      std.roughness = Math.max(std.roughness, 0.86);
      std.metalness = Math.min(std.metalness, 0.04);
      std.envMapIntensity = Math.min(std.envMapIntensity, 0.03);
      if (isPhysical) {
        phys.clearcoat = 0;
        phys.clearcoatRoughness = 1.0;
        phys.specularIntensity = 0.10;
        phys.reflectivity = 0.08;
        phys.sheen = 0;
        phys.iridescence = 0;
      }
      if (applyShaderClamp) {
        applySpecularClampShader(std, 'zone6_car_satin_v1', 0.14, 0.08);
      }
      return;
    }

    // Metallic urban hardware, firearms, rims & chains — weathered brushed steel with zero chrome glare
    if (std.metalness >= 0.35 || std.userData?.__calibratedKind === 'metal') {
      std.userData.__calibratedKind = 'metal';
      std.roughness = Math.max(std.roughness, 0.82);
      if (std.roughnessMap) {
        std.roughnessMap = null;
        std.needsUpdate = true;
      }
      std.metalness = Math.min(std.metalness, 0.24);
      std.envMapIntensity = Math.min(std.envMapIntensity, 0.05);
      if (std.normalMap && std.normalScale) {
        std.normalScale.set(
          Math.min(Math.abs(std.normalScale.x), 0.45) * Math.sign(std.normalScale.x || 1),
          Math.min(Math.abs(std.normalScale.y), 0.45) * Math.sign(std.normalScale.y || 1)
        );
      }
      if (isPhysical) {
        phys.clearcoat = 0;
        phys.clearcoatRoughness = 1.0;
        phys.specularIntensity = 0.16;
        phys.reflectivity = 0.12;
        phys.anisotropy = 0;
        phys.iridescence = 0;
      }
      if (applyShaderClamp) {
        applySpecularClampShader(std, 'zone6_metal_satin_v1', 0.20, 0.12);
      }
      return;
    }

    // Everyday non-metallic textures (roads, brick, stucco, concrete, sidewalks, wood, skin, fabric, foliage, furniture)
    std.roughness = 1.0;
    if (std.roughnessMap) {
      std.roughnessMap = null;
      std.needsUpdate = true;
    }
    std.metalness = 0;
    std.envMapIntensity = 0;
    if (std.normalMap && std.normalScale) {
      std.normalScale.set(
        Math.min(Math.abs(std.normalScale.x), 0.45) * Math.sign(std.normalScale.x || 1),
        Math.min(Math.abs(std.normalScale.y), 0.45) * Math.sign(std.normalScale.y || 1)
      );
    }
    if (isPhysical) {
      phys.clearcoat = 0;
      phys.clearcoatRoughness = 1.0;
      phys.specularIntensity = 0;
      phys.reflectivity = 0;
      phys.sheen = 0;
      phys.iridescence = 0;
    }
    if (applyShaderClamp) {
      applySpecularClampShader(std, 'zone6_matte_flat_v1', 0.05, 0.0);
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
 * Next-Gen RAGE 9 / GTA 6 Filmic Post Shader:
 * - Screen-space Volumetric Sun Shafts (Crepuscular God Rays streaming around buildings & trees)
 * - Subtle Anamorphic Horizontal Lens Glare on true HDR highlights (sirens, neon, headlights, sun)
 * - Subtle Southern Asphalt Horizon Heat Shimmer during warm daytime/dusk
 * - Filmic Local Clarity micro-contrast, Split-Tone Cinema Color Grading, Vignette & ADS Peripheral Focus
 * Operates in linear HDR before OutputPass (ACESFilmic tone mapping + sRGB conversion).
 */
const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uTime: { value: 0.0 },
    uShadowTint: { value: new THREE.Vector3(0.94, 0.96, 1.06) },
    uHighlightTint: { value: new THREE.Vector3(1.06, 1.01, 0.93) },
    uContrast: { value: 1.08 },
    uSaturation: { value: 1.08 },
    uVignetteStrength: { value: 0.22 },
    uAdsFocus: { value: 0.0 },
    uEnableDof: { value: 1.0 },
    uSharpen: { value: 0.22 },
    uGrainStrength: { value: 0.013 },
    uChromaEdge: { value: 0.0007 },
    uSpeedFactor: { value: 0.0 },
    uDamagePulse: { value: 0.0 },
    uSlowMoFactor: { value: 0.0 },
    uSunScreenPos: { value: new THREE.Vector2(0.5, 0.72) },
    uSunRayStrength: { value: 0.0 },
    uSunColor: { value: new THREE.Vector3(1.0, 0.82, 0.56) },
    uAnamorphicStrength: { value: 0.22 },
    uHeatHaze: { value: 0.0 },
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
    uniform vec2 uSunScreenPos;
    uniform float uSunRayStrength;
    uniform vec3 uSunColor;
    uniform float uAnamorphicStrength;
    uniform float uHeatHaze;
    varying vec2 vUv;

    float filmHash(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 uv = vUv;
      vec2 centered = uv - 0.5;
      float radial = length(centered * vec2(1.18, 1.0));
      vec2 invRes = 1.0 / uResolution;

      // Subtle Southern summer asphalt heat shimmer strictly along the distant mid-horizon band
      if (uHeatHaze > 0.005 && uAdsFocus < 0.25) {
        float horizonBand = exp(-pow((uv.y - 0.50) * 7.5, 2.0)) * smoothstep(0.14, 0.42, radial);
        float shimmer = sin(uv.x * 78.0 + uTime * 5.4) * cos(uv.y * 54.0 - uTime * 3.8);
        uv.x += shimmer * 0.00055 * uHeatHaze * horizonBand;
      }

      // Base sample with peripheral lens dispersion + dynamic high-speed velocity pull
      vec3 col = texture2D(tDiffuse, uv).rgb;
      float speedEdge = smoothstep(0.28, 0.92, radial) * uSpeedFactor;
      float edgeDisp = smoothstep(0.38, 0.95, radial) * (uChromaEdge + uSpeedFactor * 0.0032 + uDamagePulse * 0.0022);
      if (edgeDisp > 0.00005) {
        vec2 dir = centered * edgeDisp;
        col.r = texture2D(tDiffuse, uv + dir).r;
        col.b = texture2D(tDiffuse, uv - dir).b;
      }

      // Subtle directional radial velocity streaks along viewport edges when speeding in a car
      if (speedEdge > 0.025) {
        vec2 radStep = centered * (0.0065 * speedEdge);
        vec3 s1 = texture2D(tDiffuse, uv - radStep).rgb;
        vec3 s2 = texture2D(tDiffuse, uv - radStep * 2.0).rgb;
        col = mix(col, (col * 0.50 + s1 * 0.32 + s2 * 0.18), speedEdge * 0.55);
      }

      // Architectural clarity & micro-sharpen (clamped unsharp mask so brick, signs, chrome & weapons pop)
      float blurMask = smoothstep(0.32, 0.78, radial) * uAdsFocus * uEnableDof;
      if (uSharpen > 0.005 && blurMask < 0.05 && speedEdge < 0.12) {
        vec3 n = texture2D(tDiffuse, uv + vec2(0.0, invRes.y)).rgb;
        vec3 s = texture2D(tDiffuse, uv - vec2(0.0, invRes.y)).rgb;
        vec3 e = texture2D(tDiffuse, uv + vec2(invRes.x, 0.0)).rgb;
        vec3 w = texture2D(tDiffuse, uv - vec2(invRes.x, 0.0)).rgb;
        vec3 avg = (n + s + e + w) * 0.25;
        vec3 detail = clamp(col - avg, vec3(-0.16), vec3(0.16));
        col += detail * uSharpen;
      }

      // Subtle optical peripheral focus when aiming down sights (keeps center reticle 100% tack-sharp!)
      if (blurMask > 0.01) {
        vec2 texel = invRes * (1.85 * blurMask);
        vec3 s1 = texture2D(tDiffuse, uv + vec2( texel.x,  texel.y)).rgb;
        vec3 s2 = texture2D(tDiffuse, uv + vec2(-texel.x,  texel.y)).rgb;
        vec3 s3 = texture2D(tDiffuse, uv + vec2( texel.x, -texel.y)).rgb;
        vec3 s4 = texture2D(tDiffuse, uv + vec2(-texel.x, -texel.y)).rgb;
        vec3 blurred = (col * 2.0 + s1 + s2 + s3 + s4) * (1.0 / 6.0);
        col = mix(col, blurred, blurMask * 0.72);
      }

      // Sanitize HDR input (prevents HalfFloat NaN/Inf/negative artifacts around additive VFX)
      col = vec3(
        col.r >= 0.0 ? min(col.r, 24.0) : 0.0,
        col.g >= 0.0 ? min(col.g, 24.0) : 0.0,
        col.b >= 0.0 ? min(col.b, 24.0) : 0.0
      );

      // RAGE 9 Volumetric Screen-Space Sun Shafts (10-tap radial crepuscular light scattering)
      if (uSunRayStrength > 0.008) {
        vec2 deltaUv = (uv - uSunScreenPos) * (0.62 / 10.0);
        vec2 rayUv = uv;
        float jitter = filmHash(gl_FragCoord.xy + fract(uTime * 7.1) * 113.0);
        rayUv -= deltaUv * jitter;
        vec3 shafts = vec3(0.0);
        float decay = 0.89;
        float weight = 0.125;
        for (int i = 0; i < 10; i++) {
          rayUv -= deltaUv;
          vec3 rawSamp = texture2D(tDiffuse, clamp(rayUv, vec2(0.002), vec2(0.998))).rgb;
          vec3 samp = vec3(
            rawSamp.r >= 0.0 ? min(rawSamp.r, 3.0) : 0.0,
            rawSamp.g >= 0.0 ? min(rawSamp.g, 3.0) : 0.0,
            rawSamp.b >= 0.0 ? min(rawSamp.b, 3.0) : 0.0
          );
          float sLuma = dot(samp, vec3(0.2126, 0.7152, 0.0722));
          float skyMask = smoothstep(0.76, 1.55, sLuma);
          shafts += samp * skyMask * weight;
          weight *= decay;
        }
        float sunDistFade = exp(-length((uv - uSunScreenPos) * vec2(1.4, 1.0)) * 1.45);
        col += shafts * uSunColor * uSunRayStrength * (0.42 + 0.58 * sunDistFade);
      }

      // Subtle GTA 6 Cinema Anamorphic Horizontal Lens Glare on true HDR light sources (sirens, neon, headlights, sun)
      if (uAnamorphicStrength > 0.01) {
        vec3 streak = vec3(0.0);
        float offs[4];
        offs[0] = 3.5; offs[1] = 8.0; offs[2] = 15.0; offs[3] = 24.0;
        float wts[4];
        wts[0] = 0.34; wts[1] = 0.25; wts[2] = 0.16; wts[3] = 0.09;
        for (int k = 0; k < 4; k++) {
          vec2 stepX = vec2(invRes.x * offs[k], 0.0);
          vec3 rawL = texture2D(tDiffuse, clamp(uv - stepX, vec2(0.001), vec2(0.999))).rgb;
          vec3 rawR = texture2D(tDiffuse, clamp(uv + stepX, vec2(0.001), vec2(0.999))).rgb;
          vec3 aL = vec3(rawL.r >= 0.0 ? rawL.r : 0.0, rawL.g >= 0.0 ? rawL.g : 0.0, rawL.b >= 0.0 ? rawL.b : 0.0);
          vec3 aR = vec3(rawR.r >= 0.0 ? rawR.r : 0.0, rawR.g >= 0.0 ? rawR.g : 0.0, rawR.b >= 0.0 ? rawR.b : 0.0);
          vec3 hiL = max(aL - vec3(1.65), vec3(0.0));
          vec3 hiR = max(aR - vec3(1.65), vec3(0.0));
          streak += min(hiL + hiR, vec3(3.2)) * wts[k];
        }
        col += streak * vec3(0.92, 0.96, 1.12) * uAnamorphicStrength;
      }

      // Split-tone cinematic color grading (rich cool urban shadows + warm golden sunlit highlights)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      float highlightWeight = smoothstep(0.16, 0.84, luma);
      vec3 gradeTint = mix(uShadowTint, uHighlightTint, highlightWeight);
      col *= gradeTint;

      // Subtle filmic S-curve contrast & natural vibrance (deep shadows without crushing detail)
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
  private smaaPass: SMAAPass | null = null;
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

  public setSunScreenState(
    screenX: number,
    screenY: number,
    rayStrength: number,
    sunColor: THREE.Color
  ): void {
    if (!this.gradePass) return;
    this.gradePass.uniforms['uSunScreenPos'].value.set(screenX, screenY);
    this.gradePass.uniforms['uSunRayStrength'].value = Math.max(0, Math.min(1, rayStrength));
    this.gradePass.uniforms['uSunColor'].value.set(sunColor.r, sunColor.g, sunColor.b);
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
      const gtaoScale = this.quality === 'ultra' ? 0.65 : 0.45;
      this.gtaoPass.setSize(
        Math.max(1, Math.floor(this.width * gtaoScale)),
        Math.max(1, Math.floor(this.height * gtaoScale))
      );
    }
    if (this.bloomPass) {
      const bloomScale = this.quality === 'ultra' ? 0.5 : 0.38;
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
      try {
        this.composer.render();
      } catch {
        this.renderer.render(this.scene, this.camera);
      }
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
    const gl = this.renderer.getContext();
    const isWebGL2 = this.renderer.capabilities.isWebGL2;
    const supportsHalfFloatRT =
      isWebGL2 &&
      Boolean(
        gl.getExtension('EXT_color_buffer_float') ||
          gl.getExtension('EXT_color_buffer_half_float')
      );
    const maxSamples = isWebGL2 ? this.renderer.capabilities.maxSamples || 0 : 0;
    const samples =
      supportsHalfFloatRT && maxSamples > 0
        ? this.quality === 'ultra'
          ? Math.min(4, maxSamples)
          : Math.min(2, maxSamples)
        : 0;

    this.renderTarget = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(this.width * pr)),
      Math.max(1, Math.floor(this.height * pr)),
      {
        type: supportsHalfFloatRT ? THREE.HalfFloatType : THREE.UnsignedByteType,
        samples,
      }
    );

    this.composer = new EffectComposer(this.renderer, this.renderTarget);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(this.width, this.height);

    // 1. Primary HDR Scene Render Pass
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // 2. Ground-Truth Ambient Occlusion (GTAO) reserved for Ultra so High stays fast and never trips GPU watchdog timeouts
    if (this.quality === 'ultra' && isWebGL2) {
      const gtaoScale = 0.6;
      const gtao = new GTAOPass(
        this.scene,
        this.camera,
        Math.max(1, Math.floor(this.width * gtaoScale)),
        Math.max(1, Math.floor(this.height * gtaoScale))
      );
      gtao.output = GTAOPass.OUTPUT.Default;
      gtao.blendIntensity = 0.68;
      gtao.updateGtaoMaterial({
        radius: 0.84,
        distanceExponent: 1.6,
        thickness: 1.05,
        distanceFallOff: 0.9,
        scale: 1.18,
        samples: 10,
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
      // Prevent GTAO from rendering sprites & transparent additive VFX (bullets, fire, headlights, puddles) as black boxes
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

    // 3. Calibrated HDR Selective UnrealBloom (strict HDR threshold so only true lights, neon & sun bloom!)
    const bloomScale = this.quality === 'ultra' ? 0.5 : 0.38;
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(
        Math.max(1, Math.floor(this.width * bloomScale)),
        Math.max(1, Math.floor(this.height * bloomScale))
      ),
      0.16,
      0.38,
      1.12
    );
    this.composer.addPass(this.bloomPass);

    // 4. RAGE 9 Volumetric God Rays, Anamorphic Glare, Heat Shimmer, Filmic Grading & ADS Peripheral Focus
    this.gradePass = new ShaderPass(CinematicGradeShader);
    this.gradePass.uniforms['uResolution'].value.set(this.width * pr, this.height * pr);
    this.gradePass.uniforms['uEnableDof'].value = this.quality === 'ultra' ? 1.0 : 0.55;
    this.composer.addPass(this.gradePass);

    // 5. Ultra SMAA (in linear space before OutputPass) for razor-crisp architectural & powerline edges
    if (this.quality === 'ultra') {
      this.smaaPass = new SMAAPass();
      this.composer.addPass(this.smaaPass);
    }

    // 6. ACESFilmic Tone Mapping + Linear-to-sRGB OutputPass
    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    // 7. Fast FXAA smoothing on High (Ultra uses linear SMAA above)
    if (this.quality !== 'ultra') {
      this.fxaaPass = new ShaderPass(FXAAShader);
      this.fxaaPass.uniforms['resolution'].value.set(
        1 / Math.max(1, this.width * pr),
        1 / Math.max(1, this.height * pr)
      );
      this.composer.addPass(this.fxaaPass);
    }

    this.applyAtmosphereParams();
  }

  private applyAtmosphereParams(): void {
    if (this.bloomPass) {
      if (this.timeOfDay === 'dusk') {
        // Selective HDR bloom strictly for glowing highway lamps, taillights, interstate signs & lit windows
        this.bloomPass.threshold = 1.24;
        this.bloomPass.strength = 0.12;
        this.bloomPass.radius = 0.34;
      } else if (this.timeOfDay === 'midnight') {
        this.bloomPass.threshold = 1.15;
        this.bloomPass.strength = 0.17;
        this.bloomPass.radius = 0.38;
      } else {
        // Crisp Atlanta daylight: zero specular haze or glare on walls, cars, characters, or roads
        this.bloomPass.threshold = 1.48;
        this.bloomPass.strength = 0.035;
        this.bloomPass.radius = 0.22;
      }
    }

    if (this.gradePass) {
      const u = this.gradePass.uniforms;
      u['uSharpen'].value = this.quality === 'ultra' ? 0.26 : 0.18;
      u['uChromaEdge'].value = this.quality === 'ultra' ? 0.0007 : 0.0004;
      u['uAnamorphicStrength'].value =
        this.timeOfDay === 'midnight'
          ? 0.08
          : this.timeOfDay === 'dusk'
          ? 0.03
          : 0.0;
      u['uHeatHaze'].value =
        this.weather === 'clear'
          ? this.timeOfDay === 'overcast'
            ? 0.65
            : this.timeOfDay === 'dusk'
            ? 0.45
            : 0.0
          : 0.0;

      if (this.timeOfDay === 'dusk') {
        // Iconic GTA 6 Golden-Hour Palette: deep cool indigo shadows + luminous warm coral-gold highlights
        u['uShadowTint'].value.set(0.92, 0.92, 1.09);
        u['uHighlightTint'].value.set(1.09, 1.01, 0.90);
        u['uContrast'].value = 1.10;
        u['uSaturation'].value = 1.07;
        u['uVignetteStrength'].value = 0.19;
        u['uGrainStrength'].value = 0.013;
      } else if (this.timeOfDay === 'midnight') {
        // GTA 6 Neon Night: electric cyan/cobalt shadows + hot amber/magenta specular punch
        u['uShadowTint'].value.set(0.89, 0.95, 1.14);
        u['uHighlightTint'].value.set(1.09, 0.99, 0.91);
        u['uContrast'].value = 1.12;
        u['uSaturation'].value = 1.14;
        u['uVignetteStrength'].value = 0.25;
        u['uGrainStrength'].value = 0.017;
      } else {
        // Photoreal GTA 6 Summer Daylight: crisp tonal depth, natural warm-sun / cool-shadow separation
        u['uShadowTint'].value.set(0.95, 0.98, 1.05);
        u['uHighlightTint'].value.set(1.04, 1.01, 0.96);
        u['uContrast'].value = 1.10;
        u['uSaturation'].value = 1.05;
        u['uVignetteStrength'].value = 0.13;
        u['uGrainStrength'].value = 0.010;
      }

      // Weather-specific realistic filmic color grading accents
      if (this.weather === 'snow') {
        u['uShadowTint'].value.multiply(new THREE.Vector3(0.96, 0.99, 1.06));
        u['uHighlightTint'].value.multiply(new THREE.Vector3(0.97, 0.99, 1.04));
        u['uSaturation'].value *= 0.9;
        u['uContrast'].value *= 0.98;
      } else if (this.weather === 'rain') {
        u['uShadowTint'].value.multiply(new THREE.Vector3(0.93, 0.98, 1.07));
        u['uContrast'].value *= 1.04;
        u['uAnamorphicStrength'].value *= 1.35;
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
    this.smaaPass?.dispose();
    this.smaaPass = null;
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
