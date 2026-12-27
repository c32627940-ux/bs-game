/* ===== shop, parlour and hideout interiors =====
   Interiors are built on approach in small time slices: everything solid is merged per material into one mesh, carries baked
   bounce light + AO per vertex, and reflects a small analytic model of its own room (ceiling fixtures, walls, daylight). */
var z6i = z6i || { rooms: [], off: !1, tx: {}, budget: 6 };
(function (Z) {
  const h2 = (a, b) => {
      let s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return s - Math.floor(s);
    },
    rng = (e) => () => ((e = (e * 16807) % 2147483647) - 1) / 2147483646,
    clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
    ss = (a, b, x) => ((x = clamp((x - a) / (b - a), 0, 1)), x * x * (3 - 2 * x)),
    lin = new Map(),
    rgb = (c) => {
      let q = lin.get(c);
      if (!q) {
        let f = (v) => ((v /= 255), v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        lin.set(c, (q = [f((c >> 16) & 255), f((c >> 8) & 255), f(c & 255)]));
      }
      return q;
    };
  Object.assign(Z, { h2, rng, clamp, ss, rgb });

  /* ---------- textures ---------- */
  const cv = (w, h, f) => {
      let c = document.createElement(`canvas`);
      ((c.width = w), (c.height = h));
      let q = c.getContext(`2d`, { willReadFrequently: !0 });
      f(q, w, h);
      return c;
    },
    tex = (c, srgb, rep = 1) => {
      let t = new Ta(c);
      ((t.colorSpace = srgb ? ct : ``), (t.anisotropy = 8), rep && (t.wrapS = t.wrapT = x));
      return t;
    },
    lazy = (k, f) => Z.tx[k] || (Z.tx[k] = f());
  Object.assign(Z, { cv, tex, lazy });
  // per-pixel colour + height with tileable value noise
  const field = (n, seed) => {
    let R = rng(seed),
      g = new Float32Array(n * n);
    for (let i = 0; i < g.length; i++) g[i] = R();
    return (x, y) => {
      let X = Math.floor(x),
        Y = Math.floor(y),
        fx = x - X,
        fy = y - Y;
      ((fx = fx * fx * (3 - 2 * fx)), (fy = fy * fy * (3 - 2 * fy)));
      let a = ((X % n) + n) % n,
        b = (a + 1) % n,
        c = ((Y % n) + n) % n,
        d = (c + 1) % n;
      return (g[c * n + a] * (1 - fx) + g[c * n + b] * fx) * (1 - fy) + (g[d * n + a] * (1 - fx) + g[d * n + b] * fx) * fy;
    };
  };
  const paint = (S, f, ns) => {
    let col = cv(S, S, () => 0),
      hgt = cv(S, S, () => 0),
      q = col.getContext(`2d`),
      r = hgt.getContext(`2d`),
      A = q.createImageData(S, S),
      B = r.createImageData(S, S),
      o = [0, 0, 0, 0];
    for (let y = 0, i = 0; y < S; y++)
      for (let x = 0; x < S; x++, i += 4) {
        f(x / S, y / S, o);
        ((A.data[i] = o[0]), (A.data[i + 1] = o[1]), (A.data[i + 2] = o[2]), (A.data[i + 3] = 255));
        ((B.data[i] = B.data[i + 1] = B.data[i + 2] = o[3]), (B.data[i + 3] = 255));
      }
    (q.putImageData(A, 0, 0), r.putImageData(B, 0, 0));
    return { c: tex(col, 1), n: tex(W_(hgt, ns), 0) };
  };
  Z.T = {
    white: () => lazy(`white`, () => tex(cv(4, 4, (q) => ((q.fillStyle = `#fff`), q.fillRect(0, 0, 4, 4))), 1)),
    flat: () => lazy(`flat`, () => tex(cv(4, 4, (q) => ((q.fillStyle = `rgb(128,128,255)`), q.fillRect(0, 0, 4, 4))), 0)),
    // painted drywall: roller stipple, faint tape joints
    wall: () =>
      lazy(`wall`, () => {
        let a = field(64, 11),
          b = field(16, 5),
          c = field(128, 8);
        return paint(
          256,
          (u, v, o) => {
            let n = a(u * 64, v * 64) * 0.6 + c(u * 128, v * 128) * 0.4,
              m = b(u * 8, v * 8),
              k = 240 + m * 10 + (n - 0.5) * 8;
            ((o[0] = o[1] = o[2] = k), (o[3] = 90 + n * 90 + m * 20));
          },
          0.55,
        );
      }),
    // terrazzo-ish chips for vinyl tile, stone and quartz
    chip: () =>
      lazy(`chip`, () => {
        let a = field(64, 31),
          b = field(128, 77),
          c = field(16, 3);
        return paint(
          256,
          (u, v, o) => {
            let n = a(u * 64 + b(u * 16, v * 16) * 2, v * 64),
              m = b(u * 128, v * 128),
              k = 232 + (c(u * 8, v * 8) - 0.5) * 14 + (n > 0.78 ? 16 : n < 0.2 ? -34 : 0) + (m - 0.5) * 12;
            ((o[0] = k), (o[1] = k), (o[2] = k), (o[3] = 128 + (m - 0.5) * 20));
          },
          0.3,
        );
      }),
    conc: () =>
      lazy(`conc`, () => {
        let a = field(8, 41),
          b = field(32, 17),
          c = field(128, 9),
          d = field(64, 23);
        return paint(
          512,
          (u, v, o) => {
            let w = b(u * 8, v * 8) * 1.4,
              l = a(u * 4 + w, v * 4 + w) * 0.5 + b(u * 16 + w, v * 16) * 0.3 + d(u * 64, v * 64) * 0.2,
              f = c(u * 128, v * 128),
              pit = d(u * 64 + 9, v * 64) > 0.93 ? 1 : 0,
              k = 188 + (l - 0.5) * 92 + (f - 0.5) * 16 - pit * 26;
            ((o[0] = k + 2), (o[1] = k), (o[2] = k - 4), (o[3] = 128 + (f - 0.5) * 40 + (l - 0.5) * 30 - pit * 70));
          },
          0.8,
        );
      }),
    // wood, grain along u
    wood: () =>
      lazy(`wood`, () => {
        let a = field(8, 61),
          b = field(64, 19),
          c = field(128, 37);
        return paint(
          512,
          (u, v, o) => {
            let w = a(u * 4, v * 4) * 0.9 + a(u * 8, v * 8) * 0.25,
              ring = Math.sin((v * 8 + w * 2.2) * 6.2832),
              fine = c(u * 4, v * 128),
              pore = b(u * 8, v * 64),
              k = 0.86 + ring * 0.035 + (fine - 0.5) * 0.16 - Math.max(0, pore - 0.78) * 0.35;
            ((o[0] = 236 * k), (o[1] = 230 * k), (o[2] = 220 * k), (o[3] = 128 + (fine - 0.5) * 70 - (pore > 0.8 ? 50 : 0) + ring * 10));
          },
          0.7,
        );
      }),
    leather: () =>
      lazy(`leather`, () => {
        let P = [],
          R = rng(7);
        for (let i = 0; i < 196; i++) P.push([((i % 14) + R()) / 14, (Math.floor(i / 14) + R()) / 14]);
        let b = field(16, 3);
        return paint(
          256,
          (u, v, o) => {
            let d1 = 9,
              d2 = 9,
              X = Math.floor(u * 14),
              Y = Math.floor(v * 14);
            for (let j = -1; j < 2; j++)
              for (let i = -1; i < 2; i++) {
                let p = P[((Y + j + 14) % 14) * 14 + ((X + i + 14) % 14)],
                  dx = Math.abs(p[0] - u),
                  dy = Math.abs(p[1] - v);
                (dx > 0.5 && (dx = 1 - dx), dy > 0.5 && (dy = 1 - dy));
                let d = Math.hypot(dx, dy);
                d < d1 ? ((d2 = d1), (d1 = d)) : d < d2 && (d2 = d);
              }
            let e = clamp((d2 - d1) * 14 * 1.6, 0, 1),
              k = 205 + e * 38 + (b(u * 8, v * 8) - 0.5) * 24;
            ((o[0] = o[1] = o[2] = k), (o[3] = 60 + Math.sqrt(e) * 150));
          },
          0.8,
        );
      }),
    fabric: () =>
      lazy(`fabric`, () => {
        let c = field(128, 5),
          b = field(16, 6);
        return paint(
          256,
          (u, v, o) => {
            let a = Math.sin(u * 6.2832 * 64),
              d = Math.sin(v * 6.2832 * 64),
              k = ((u * 64) ^ (v * 64)) & 1 ? a * a : d * d,
              n = c(u * 128, v * 128),
              z = 212 + k * 22 + (n - 0.5) * 34 + (b(u * 8, v * 8) - 0.5) * 16;
            ((o[0] = o[1] = o[2] = z), (o[3] = 90 + k * 90 + n * 30));
          },
          0.8,
        );
      }),
    // mineral-fibre ceiling tile face
    acou: () =>
      lazy(`acou`, () => {
        let a = field(128, 51),
          b = field(64, 12),
          c = field(16, 9);
        return paint(
          256,
          (u, v, o) => {
            let n = a(u * 128, v * 128),
              p = b(u * 64, v * 64) > 0.8 && n > 0.45 ? 1 : 0,
              k = 238 + (c(u * 8, v * 8) - 0.5) * 8 + (n - 0.5) * 10 - p * 46;
            ((o[0] = k), (o[1] = k), (o[2] = k - 2), (o[3] = 150 + (n - 0.5) * 60 - p * 100));
          },
          0.8,
        );
      }),
    brush: () =>
      lazy(`brush`, () => {
        let a = field(128, 71),
          b = field(16, 2);
        return paint(
          256,
          (u, v, o) => {
            let n = a(u * 4, v * 128),
              k = 222 + (n - 0.5) * 34 + (b(u * 8, v * 8) - 0.5) * 18;
            ((o[0] = o[1] = o[2] = k), (o[3] = 128 + (n - 0.5) * 50));
          },
          0.35,
        );
      }),
  };

  /* ---------- the one lit material ---------- */
  const V_HEAD = `
attribute vec4 aGi; varying vec4 vGi;
#ifdef Z6RM
attribute vec2 aRm; varying vec2 vRm;
#endif
 varying vec2 vZu; varying vec3 vZp; varying vec3 vZc;
`,
    F_HEAD = `
varying vec4 vGi; varying vec2 vZu; varying vec3 vZp; varying vec3 vZc;
#ifdef Z6RM
varying vec2 vRm;
#endif
uniform mat4 modelViewMatrix;
uniform sampler2D tC, tN; uniform vec4 uCell, uGap, uVar, uPat; uniform vec3 uGrout, uAlt; uniform vec4 uTs;
uniform vec4 uLr[10]; uniform vec4 uLc[10]; uniform vec4 uRoom; uniform vec3 uA0, uA1, uA2, uSky; uniform float uDir; uniform samplerCube tPb; uniform vec4 uPb, uPx;
float zH(vec2 p){ p = fract(p * vec2(0.1031, 0.1130) + 0.071); p += dot(p, p.yx + 33.33) * 0.31; return fract((p.x + p.y) * p.x * 17.17 + p.y * 3.71); }
float zV(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(zH(i), zH(i + vec2(1, 0)), f.x), mix(zH(i + vec2(0, 1)), zH(i + vec2(1, 1)), f.x), f.y); }
vec3 zProbe(vec3 p, vec3 R, float r){
  vec3 lo = vec3(uPx.x - uPx.z, uRoom.z, uPx.y - uPx.w), hi = vec3(uPx.x + uPx.z, uRoom.w, uPx.y + uPx.w);
  vec3 q = clamp(p, lo + 0.002, hi - 0.002), t3 = ((step(0.0, R) * (hi - lo) + lo) - q) / (abs(R) + 1e-4) * (step(0.0, R) * 2.0 - 1.0);
  float t = min(t3.x, min(t3.y, t3.z)); vec3 d = q + R * t - vec3(uPx.x, uPb.w, uPx.y); float l = length(d);
  float lod = clamp(log2(max(r * r * t * 1.1 / l, 0.004) / 0.0062), 0.0, 6.0);
  vec4 c = textureLod(tPb, vec3(d.x * uPb.x + d.z * uPb.y, d.y, d.z * uPb.x - d.x * uPb.y), lod);
  return c.rgb + uSky * 1.5 * (1.0 - clamp(c.a, 0.0, 1.0)); }
vec3 zRoom(vec3 p, vec3 R, float r){
  vec3 c = mix(uA0, uA1, smoothstep(-0.55 - r * 0.4, 0.05 + r * 0.3, R.y));
  c = mix(c, uA2, smoothstep(0.2 - r * 0.3, 0.6 + r * 0.4, R.y));
  if (R.z > 0.02) { float t = (uRoom.y - p.z) / R.z; vec2 h = vec2(p.x + R.x * t, p.y + R.y * t); float b = 0.05 + r * r * t * 1.6;
    float m = smoothstep(-b, b, uRoom.x - 0.3 - abs(h.x)) * smoothstep(-b, b, h.y - 1.05) * smoothstep(-b, b, 3.05 - h.y);
    c += (uSky * 1.5 - c) * m * 0.8; }
  for (int i = 0; i < 10; i++) { if (uLc[i].a <= 0.0) break; float dy = uLc[i].a - p.y; if (R.y * dy <= 0.002) continue;
    float t = dy / R.y; vec2 h = p.xz + R.xz * t; float b = 0.03 + r * r * t * 1.5; vec2 d = abs(h - uLr[i].xy) - uLr[i].zw;
    vec2 e = 1.0 - smoothstep(vec2(-b), vec2(b), d);
    c += uLc[i].rgb * e.x * e.y * min(1.0, uLr[i].z / (uLr[i].z + b)) * min(1.0, uLr[i].w / (uLr[i].w + b)); }
  return c; }
`,
    F_MAP = `
vec2 zu = vZu, zdx = dFdx(zu), zdy = dFdy(zu); float zpx = length(zdx) + length(zdy);
float zg = 0.0, zid = 0.5; vec2 zo = vec2(0.0), zb = vec2(0.0);
if (uCell.x > 0.0) {
  vec2 q = zu / uCell.xy; float row = floor(q.y);
  q.x += uCell.z >= 0.0 ? uCell.z * mod(row, 2.0) : zH(vec2(row, 3.0)) * 7.0;
  vec2 id = vec2(floor(q.x), row), f = fract(q); zid = zH(id + 13.0);
  zo = vec2(zH(id + 41.0), zH(id.yx + 17.0));
  vec2 e = min(f, 1.0 - f) * uCell.xy; float keep = clamp(uCell.y / (zpx * 5.0) - 0.35, 0.0, 1.0);
  zg = (1.0 - smoothstep(uGap.x, uGap.x + zpx * 0.8 + 0.0006, min(e.x, e.y))) * keep;
  zb = sign(f - 0.5) * (1.0 - smoothstep(vec2(uGap.x), vec2(uGap.x + uGap.y + zpx), e)) * uGap.z * keep;
  float alt = uPat.x > 1.5 ? step(1.0 - uPat.y, zH(id + 77.0)) : uPat.x > 0.5 ? mod(id.x + id.y, 2.0) : 0.0;
  diffuseColor.rgb = mix(diffuseColor.rgb, uAlt, alt);
}
vec4 zt = textureGrad(tC, zu * uTs.x + zo, zdx * uTs.x, zdy * uTs.x);
vec3 zn = textureGrad(tN, zu * uTs.x + zo, zdx * uTs.x, zdy * uTs.x).xyz * 2.0 - 1.0;
diffuseColor.rgb *= zt.rgb; diffuseColor.a *= zt.a;
float zmac = 0.5;
if (uVar.y > 0.0) { zmac = zV(vZp.xz * 0.55 + vZp.yy * 0.7) * 0.55 + zV(vZp.xz * 1.9 + vZp.y * 1.7 + 5.0) * 0.45; diffuseColor.rgb *= 1.0 + (zmac - 0.5) * uVar.y * 2.0; }
diffuseColor.rgb *= 1.0 + (zid - 0.5) * uVar.x;
diffuseColor.rgb = mix(diffuseColor.rgb, uGrout, zg * uGap.w);
if (uVar.z > 0.0) { float gy = vZp.y - uRoom.z; float gr = exp(-max(gy, 0.0) * 5.0) * (0.35 + 0.65 * zV(vZp.xz * 3.1 + vZp.y)); diffuseColor.rgb *= 1.0 - gr * uVar.z; }
`,
    F_ROUGH = `
#ifdef Z6RM
float roughnessFactor = vRm.x;
#else
float roughnessFactor = roughness;
#endif
roughnessFactor += zg * uPat.w; roughnessFactor += (zmac - 0.5) * uVar.w + (zid - 0.5) * uVar.w * 0.25;
roughnessFactor = clamp(roughnessFactor, 0.06, 1.0);
`,
    F_NORM = `
{ vec3 p1 = dFdx(-vViewPosition), p2 = dFdy(-vViewPosition); vec3 Tn = p1 * zdy.y - p2 * zdx.y, Bn = p2 * zdx.x - p1 * zdy.x;
  float dt = zdx.x * zdy.y - zdx.y * zdy.x; if (abs(dt) > 1e-14) { Tn = normalize(Tn * sign(dt)); Bn = normalize(Bn * sign(dt));
  vec2 k = zn.xy * vec2(1.0, -1.0) * uTs.y * (1.0 - zg) + zb; normal = normalize(normal + (Tn * k.x + Bn * k.y)); } }
`,
    F_LIGHT = `
#include <lights_fragment_maps>
{ mat3 zm = mat3(modelViewMatrix); vec3 Nl = normalize(normal * zm), Ng = normalize(nonPerturbedNormal * zm); vec3 Vl = normalize(vZc - vZp);
  vec3 g = vGi.rgb + uSky * vGi.a; float up = Nl.y - Ng.y; g *= clamp(1.0 + up * 1.1 + dot(Nl - Ng, vec3(0.35, 0.0, 0.5)) * 0.8, 0.2, 2.2);
  irradiance = g * 3.14159; iblIrradiance = vec3(0.0); vec3 Rl = reflect(-Vl, Nl); float zr = material.roughness;
  float occ = clamp(dot(vGi.rgb + uSky * vGi.a, vec3(0.6)) / max(dot(uA1, vec3(0.6)), 0.02), 0.12, 1.15);
  vec3 Rm = normalize(mix(Rl, Nl, zr * zr)); vec2 pe = abs(vZp.xz - uPx.xy) - uPx.zw; float pk = uPb.z * (1.0 - smoothstep(0.5, 0.8, zr)) * (1.0 - step(0.16, max(pe.x, pe.y)));
  radiance = zRoom(vZp, Rm, zr) * occ; if (pk > 0.0) radiance = mix(radiance, zProbe(vZp, Rm, zr) * mix(occ, 1.0, clamp(1.0 - zr * 3.0, 0.0, 1.0)), pk);
  reflectedLight.directDiffuse *= uDir; reflectedLight.directSpecular *= uDir * 0.35; }
`;
  const tint = (c) => {
    let q = new Bn();
    let v = rgb(c);
    q.r = v[0]; q.g = v[1]; q.b = v[2];
    return q;
  };
  // p: {rough, metal, t:{c,n}, ts:[scale,normal], cell:[w,h,offset], gap:[grout half width, bevel, bevel strength, grout opacity], grout, alt, pat:[mode,prob], v:[per tile, macro, base grime, roughness]}
  Z.mat = (U, p = {}) => {
    let m = new H({ color: 0xffffff, roughness: p.rough ?? 0.6, metalness: p.metal ?? 0, vertexColors: !0, transparent: !!p.op, opacity: p.op ?? 1 });
    let t = p.t || {},
      g = p.gap || [0, 0, 0, 0],
      v = p.v || [0, 0, 0, 0],
      c = p.cell || [0, 0, 0],
      pt = p.pat || [0, 0];
    let u = {
      tC: { value: t.c || Z.T.white() }, tN: { value: t.n || Z.T.flat() },
      uCell: { value: new en4(c[0], c[1], c[2], 0) }, uGap: { value: new en4(...g) }, uVar: { value: new en4(...v) },
      uPat: { value: new en4(pt[0], pt[1], 0, p.gr ?? 0.3) }, uGrout: { value: tint(p.grout ?? 0x555048) }, uAlt: { value: tint(p.alt ?? 0) },
      uTs: { value: new en4(p.ts?.[0] ?? 1, p.ts?.[1] ?? 0, 0, 0) },
    };
    m.userData = { __rm: !0, z6i: !0 };
    p.op && (m.depthWrite = !1);
    p.rm && (m.defines.Z6RM = 1); m.customProgramCacheKey = () => (p.rm ? `z6i_room4r` : `z6i_room4`);
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u, U);
      s.vertexShader = V_HEAD + s.vertexShader.replace(`#include <begin_vertex>`, `#include <begin_vertex>

#ifdef Z6RM
vRm = aRm;
#endif
vGi = aGi; vZu = uv; vZp = position; vZc = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;`);
      let f = s.fragmentShader;
      for (let [a, b] of [
        [`#include <map_fragment>`, ``], [`#include <color_fragment>`, `#include <color_fragment>` + F_MAP], [`#include <roughnessmap_fragment>`, F_ROUGH], [`#include <metalnessmap_fragment>`, `#ifdef Z6RM
float metalnessFactor = vRm.y;
#else
float metalnessFactor = metalness;
#endif
`],
        [`#include <normal_fragment_maps>`, F_NORM], [`#include <lights_fragment_maps>`, F_LIGHT],
      ]) f = f.replace(a, b);
      s.fragmentShader = F_HEAD + f;
    };
    return m;
  };
  let en4 = class { constructor(x = 0, y = 0, z = 0, w = 0) { ((this.x = x), (this.y = y), (this.z = z), (this.w = w), (this.isVector4 = !0)); }
    toArray(a = [], o = 0) { return ((a[o] = this.x), (a[o + 1] = this.y), (a[o + 2] = this.z), (a[o + 3] = this.w), a); }
    clone() { return new en4(this.x, this.y, this.z, this.w); } equals(q) { return q.x === this.x && q.y === this.y && q.z === this.z && q.w === this.w; } };
  Z.V4 = en4;
})(z6i);
/* geometry batches */
(function (Z) {
  const { rgb, clamp, ss } = Z;
  const CB = (() => {
    // chamfered unit box: 24 vertices, bevels shade smoothly because they share the face normals
    let F = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]],
      V = [], I = [], at = {};
    for (let [n, a, b, s] of F) {
      let o = V.length;
      for (let [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        let c = [0, 0, 0];
        ((c[n] = s), (c[a] = i), (c[b] = j));
        at[n + `:` + c.join()] = V.length;
        V.push([c, n, s, i * s, j]);
      }
      s > 0 ? I.push(o, o + 1, o + 2, o, o + 2, o + 3) : I.push(o, o + 2, o + 1, o, o + 3, o + 2);
    }
    let N = I.length / 3,
      tri = (a, b, c) => {
        let p = (k) => V[k][0].map((q, i) => q * (i === V[k][1] ? 1 : 0.9)),
          [A, B, C] = [p(a), p(b), p(c)],
          u = B.map((q, i) => q - A[i]), v = C.map((q, i) => q - A[i]),
          n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        n[0] * A[0] + n[1] * A[1] + n[2] * A[2] > 0 ? I.push(a, b, c) : I.push(a, c, b);
      };
    for (let ax = 0; ax < 3; ax++) {
      let p = (ax + 1) % 3, q = (ax + 2) % 3;
      for (let s of [-1, 1]) for (let t of [-1, 1]) {
        let k = (n, e) => { let c = [0, 0, 0]; ((c[ax] = e), (c[p] = s), (c[q] = t)); return at[n + `:` + c.join()]; };
        let a = k(p, -1), b = k(p, 1), c = k(q, 1), d = k(q, -1);
        (tri(a, b, c), tri(a, c, d));
      }
    }
    for (let x of [-1, 1]) for (let y of [-1, 1]) for (let z of [-1, 1]) { let c = [x, y, z].join(); tri(at[`0:` + c], at[`1:` + c], at[`2:` + c]); }
    return { V, I, flat: N * 3 };
  })();
  const RM = { satin: [0.42, 0], gloss: [0.14, 0], chrome: [0.13, 1], mirror: [0.04, 1] };
  class Batch {
    constructor() { ((this.b = {}), (this.m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]), (this.occ = []), (this.shade = 1)); }
    // plain finishes share one batch and carry roughness / metalness per vertex
    bk(k) { let q = RM[k]; if (q) { let b = this.b.satin || (this.b.satin = { p: [], n: [], u: [], c: [], i: [], r: [] }); b.q = q; return b; } return this.b[k] || (this.b[k] = { p: [], n: [], u: [], c: [], i: [] }); }
    // run f inside a rotated / moved frame
    at(x, y, z, ry, f, rx = 0, rz = 0, s = 1) {
      let o = this.m, r = this.rot(ry, rx, rz);
      s !== 1 && (r = r.map((v) => v * s));
      this.m = this.mul(o, [...r, x, y, z]);
      f();
      this.m = o;
    }
    rot(ry, rx = 0, rz = 0) {
      let a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx), e = Math.cos(rz), f = Math.sin(rz);
      // Ry * Rx * Rz, column major
      return [a * e + b * d * f, c * f, -b * e + a * d * f, -a * f + b * d * e, c * e, b * f + a * d * e, b * c, -d, a * c];
    }
    mul(A, B) {
      let o = [];
      for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) o.push(A[r] * B[c * 3] + A[r + 3] * B[c * 3 + 1] + A[r + 6] * B[c * 3 + 2] + (c === 3 ? A[r + 9] : 0));
      return o;
    }
    v(k, x, y, z, nx, ny, nz, u, v, c) {
      let m = this.m, s = this.shade;
      (k.p.push(m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]),
        k.n.push(m[0] * nx + m[3] * ny + m[6] * nz, m[1] * nx + m[4] * ny + m[7] * nz, m[2] * nx + m[5] * ny + m[8] * nz),
        k.u.push(u, v), k.r && k.r.push(k.q[0], k.q[1]), k.c.push(c[0] * s, c[1] * s, c[2] * s));
      return k.p.length / 3 - 1;
    }
    // bevelled box; r 0 = sharp; uv in metres unless o.uv = [u0,v0,u1,v1] (every face)
    box(mt, col, x, y, z, w, h, d, r = 0.006, o = {}) {
      let k = this.bk(mt), c = rgb(col), S = [w / 2, h / 2, d / 2], b = Math.min(r, w * 0.45, h * 0.45, d * 0.45);
      this.at(x, y, z, o.ry || 0, () => {
        let base = k.p.length / 3;
        for (let [q, n, s, i, j] of CB.V) {
          let e = [q[0] * (S[0] - (n === 0 ? 0 : b)), q[1] * (S[1] - (n === 1 ? 0 : b)), q[2] * (S[2] - (n === 2 ? 0 : b))], N = [0, 0, 0];
          N[n] = s;
          let u = n === 0 ? -s * e[2] : e[0], v = n === 1 ? -s * e[2] : e[1];
          if (o.g) [u, v] = [v, u];
          if (o.uv) ((u = o.uv[0] + (o.uv[2] - o.uv[0]) * (n === 0 ? 0.5 - (s * q[2]) / 2 : 0.5 + ((n === 2 ? s : 1) * q[0]) / 2)), (v = o.uv[1] + (o.uv[3] - o.uv[1]) * (n === 1 ? 0.5 - (s * q[2]) / 2 : 0.5 + q[1] / 2)));
          else ((u += x * 0.37 + z * 0.61), (v += y * 0.41));
          this.v(k, e[0], e[1], e[2], N[0], N[1], N[2], u, v, c);
        }
        let L = b > 0 ? CB.I.length : CB.flat;
        for (let i = 0; i < L; i++) k.i.push(base + CB.I[i]);
      }, o.rx || 0, o.rz || 0);
      o.occ && this.occ.push([x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2]);
    }
    cyl(mt, col, x, y, z, r0, r1, h, s = 14, o = {}) {
      let e = Math.min(o.b ?? 0.004, r0 * 0.4 + 0.0005, r1 * 0.4 + 0.0005, h * 0.3);
      let P = o.open ? [[r1, -h / 2], [r0, h / 2]] : [[0, -h / 2], [r1 - e, -h / 2], [r1, -h / 2 + e], [r0, h / 2 - e], [r0 - e, h / 2], [0, h / 2]];
      this.lathe(mt, col, x, y, z, P, s, o);
    }
    // profile of [radius, height]; sharp corners are kept by doubling vertices
    lathe(mt, col, x, y, z, P, s = 16, o = {}) {
      let k = this.bk(mt), c = rgb(col), arc = o.arc ?? Math.PI * 2, a0 = o.a0 ?? 0, len = 0;
      this.at(x, y, z, o.ry || 0, () => {
        for (let j = 0; j + 1 < P.length; j++) {
          let [ra, ya] = P[j], [rb, yb] = P[j + 1], dr = rb - ra, dy = yb - ya, l = Math.hypot(dr, dy) || 1, nr = dy / l, ny = -dr / l;
          let sm = (q, w) => { // smooth with the neighbour when the turn is shallow
            let A = P[q], B = P[q + 1]; if (!A || !B) return [nr, ny];
            let r2 = B[0] - A[0], y2 = B[1] - A[1], m = Math.hypot(r2, y2) || 1, n2 = y2 / m, m2 = -r2 / m;
            if (n2 * nr + m2 * ny < (o.crease ?? 0.72)) return [nr, ny];
            let X = nr + n2, Y = ny + m2, M = Math.hypot(X, Y); return [X / M, Y / M];
          };
          let na = sm(j - 1), nb = sm(j + 1), base = k.p.length / 3, uv = o.uv;
          for (let i = 0; i <= s; i++) {
            let t = i / s, a = a0 + t * arc, S = Math.sin(a), C = Math.cos(a);
            let u = uv ? uv[0] + (uv[2] - uv[0]) * ((t * (o.wrap ?? 1)) % 1.0001) : t * arc * Math.max(ra, rb), va = uv ? uv[1] + (uv[3] - uv[1]) * (P.length === 2 ? 0 : (ya - P[0][1]) / (P[P.length - 1][1] - P[0][1])) : len, vb = uv ? uv[1] + (uv[3] - uv[1]) * (P.length === 2 ? 1 : (yb - P[0][1]) / (P[P.length - 1][1] - P[0][1])) : len + l;
            this.v(k, S * ra, ya, C * ra, S * na[0], na[1], C * na[0], u, va, c);
            this.v(k, S * rb, yb, C * rb, S * nb[0], nb[1], C * nb[0], u, vb, c);
          }
          for (let i = 0; i < s; i++) { let q = base + i * 2; (ra > 1e-5 && k.i.push(q, q + 2, q + 1), rb > 1e-5 && k.i.push(q + 2, q + 3, q + 1)); }
          len += l;
        }
      }, o.rx || 0, o.rz || 0);
    }
    sph(mt, col, x, y, z, r, s = 12, o = {}) {
      let P = [], n = Math.max(4, s >> 1), a0 = o.p0 ?? 0, a1 = o.p1 ?? Math.PI;
      for (let i = n; i >= 0; i--) { let a = a0 + ((a1 - a0) * i) / n; P.push([Math.max(0, Math.sin(a) * r), Math.cos(a) * r * (o.sy ?? 1)]); }
      this.lathe(mt, col, x, y, z, P, s, { crease: -1, ...o });
    }
    // flat card facing +z; tessellated when seg is given
    quad(mt, col, x, y, z, w, h, o = {}) {
      let k = this.bk(mt), c = rgb(col), n = o.sx || 1, m = o.sy || 1, uv = o.uv;
      this.at(x, y, z, o.ry || 0, () => {
        let base = k.p.length / 3;
        for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
          let s = i / n, t = j / m, X = (s - 0.5) * w, Y = (t - 0.5) * h;
          this.v(k, X, Y, 0, 0, 0, 1, uv ? uv[0] + (uv[2] - uv[0]) * s : X + (o.u0 || 0), uv ? uv[1] + (uv[3] - uv[1]) * t : Y + (o.v0 || 0), c);
        }
        for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { let q = base + j * (n + 1) + i; k.i.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); }
      }, o.rx || 0, o.rz || 0);
    }
    // soft upholstery block: rounded in every direction, slightly crowned
    pad(mt, col, x, y, z, w, h, d, r = 0.05, o = {}) {
      let k = this.bk(mt), c = rgb(col), n = o.n || 6, H = [w / 2, h / 2, d / 2], R = Math.min(r, H[0], H[1], H[2]), cr = o.crown ?? 0.012;
      this.at(x, y, z, o.ry || 0, () => {
        for (let [ax, a, b, s] of [[0, 1, 2, 1], [0, 2, 1, -1], [1, 2, 0, 1], [1, 0, 2, -1], [2, 0, 1, 1], [2, 1, 0, -1]]) {
          let base = k.p.length / 3;
          for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
            // samples crowd toward the rounded edges
            let f = (t) => { t = t * 2 - 1; return Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.8); }, p = [0, 0, 0], q = [0, 0, 0], N = [0, 0, 0];
            ((p[ax] = s * H[ax]), (p[a] = f(i / n) * H[a]), (p[b] = f(j / n) * H[b]));
            let l = 0;
            for (let t = 0; t < 3; t++) ((q[t] = clamp(p[t], -H[t] + R, H[t] - R)), (N[t] = p[t] - q[t]), (l += N[t] * N[t]));
            l = Math.sqrt(l) || 1;
            for (let t = 0; t < 3; t++) ((N[t] /= l), (p[t] = q[t] + N[t] * R));
            let cu = cr * (1 - (p[a] / H[a]) ** 2) * (1 - (p[b] / H[b]) ** 2);
            p[ax] += s * cu;
            this.v(k, p[0], p[1], p[2], N[0], N[1], N[2], p[a] * 1.0 + x, p[b] + z, c);
          }
          for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let q = base + j * (n + 1) + i; k.i.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); }
        }
      }, o.rx || 0, o.rz || 0);
      o.occ && this.occ.push([x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2]);
    }
    tube(mt, col, P, r, s = 8, o = {}) {
      let k = this.bk(mt), c = rgb(col), n = P.length, base = k.p.length / 3, len = 0, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
        nm = (a) => { let l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        U = null;
      for (let i = 0; i < n; i++) {
        let T = nm(sub(P[Math.min(n - 1, i + 1)], P[Math.max(0, i - 1)]));
        U = U ? nm(cr(cr(T, U), T)) : nm(cr(Math.abs(T[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], T));
        let W = cr(T, U);
        i && (len += Math.hypot(...sub(P[i], P[i - 1])));
        for (let j = 0; j <= s; j++) { let a = (j / s) * 6.28319, C = Math.cos(a), S = Math.sin(a), N = [U[0] * C + W[0] * S, U[1] * C + W[1] * S, U[2] * C + W[2] * S];
          this.v(k, P[i][0] + N[0] * r, P[i][1] + N[1] * r, P[i][2] + N[2] * r, ...N, a * r, len, c); }
      }
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < s; j++) { let q = base + i * (s + 1) + j; k.i.push(q, q + 1, q + s + 2, q, q + s + 2, q + s + 1); }
    }
    // existing three geometry
    geo(mt, col, g, x = 0, y = 0, z = 0, ry = 0, sc = [1, 1, 1], o = {}) {
      let k = this.bk(mt), c = rgb(col), vc = o.vc && g.attributes.color, p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, base = k.p.length / 3, fl = sc[0] * sc[1] * sc[2] < 0;
      this.at(x, y, z, ry, () => { for (let i = 0; i < p.count; i++) { let a = n.getX(i) / sc[0], b = n.getY(i) / sc[1], d = n.getZ(i) / sc[2], l = Math.hypot(a, b, d) || 1;
        this.v(k, p.getX(i) * sc[0], p.getY(i) * sc[1], p.getZ(i) * sc[2], a / l, b / l, d / l, u ? u.getX(i) * (o.us ?? 1) : 0, u ? u.getY(i) * (o.us ?? 1) : 0, vc ? [vc.getX(i) * c[0], vc.getY(i) * c[1], vc.getZ(i) * c[2]] : c); } }, o.rx || 0, o.rz || 0);
      let I = g.index, m = I ? I.count : p.count;
      for (let i = 0; i < m; i += 3) { let a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2; fl ? k.i.push(base + a, base + d, base + b) : k.i.push(base + a, base + b, base + d); }
    }
    block(x, y, z, w, h, d) { this.occ.push([x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2]); }
  }
  Z.Batch = Batch;

  /* ---------- baked light ----------
     L: {t:'a' area | 's' spot | 'p' point, x,y,z, hx,hz, c:[r,g,b], i, r: range, d:[dir], k:[cos outer, cos inner]} */
  const hit = (O, ax, ay, az, bx, by, bz) => {
    let dx = bx - ax, dy = by - ay, dz = bz - az;
    for (let q = 0; q < O.length; q++) {
      let o = O[q];
      if (ax > o[0] - 0.03 && ax < o[3] + 0.03 && ay > o[1] - 0.03 && ay < o[4] + 0.03 && az > o[2] - 0.03 && az < o[5] + 0.03) continue;
      let t0 = 0, t1 = 1, a, b, s;
      if (Math.abs(dx) > 1e-6) { ((s = 1 / dx), (a = (o[0] - ax) * s), (b = (o[3] - ax) * s)); a > b && ((s = a), (a = b), (b = s)); a > t0 && (t0 = a); b < t1 && (t1 = b); } else if (ax < o[0] || ax > o[3]) continue;
      if (t0 >= t1) continue;
      if (Math.abs(dy) > 1e-6) { ((s = 1 / dy), (a = (o[1] - ay) * s), (b = (o[4] - ay) * s)); a > b && ((s = a), (a = b), (b = s)); a > t0 && (t0 = a); b < t1 && (t1 = b); } else if (ay < o[1] || ay > o[4]) continue;
      if (t0 >= t1) continue;
      if (Math.abs(dz) > 1e-6) { ((s = 1 / dz), (a = (o[2] - az) * s), (b = (o[5] - az) * s)); a > b && ((s = a), (a = b), (b = s)); a > t0 && (t0 = a); b < t1 && (t1 = b); } else if (az < o[2] || az > o[5]) continue;
      if (t0 < t1 && t1 > 0.002) return !0;
    }
    return !1;
  };
  const direct = (R, O, px, py, pz, nx, ny, nz, soft, out) => {
    ((out[0] = out[1] = out[2] = 0), (px += nx * 0.012), (py += ny * 0.012), (pz += nz * 0.012));
    for (let l of R.lights) {
      let dx = l.x - px, dy = l.y - py, dz = l.z - pz, d2 = dx * dx + dy * dy + dz * dz;
      if (l.r && d2 > l.r * l.r) continue;
      let d = Math.sqrt(d2) || 1e-3, nl = (dx * nx + dy * ny + dz * nz) / d, e = 0, wrap = l.w ?? 0.06;
      ((nl = (nl + wrap) / (1 + wrap)), l.t === `a` ? (e = Math.max(0, dy / d) * 0.85 + 0.15 * (dy > 0 ? 1 : 0)) : l.t === `s` ? (e = ss(l.k[0], l.k[1], -(dx * l.d[0] + dy * l.d[1] + dz * l.d[2]) / d)) : (e = 1));
      if (nl <= 0 || e <= 0) continue;
      e = (e * nl * l.i) / (d2 + (l.s ?? 0.25));
      l.r && (e *= 1 - ss(l.r * 0.55, l.r, d));
      if (e < 0.004) continue;
      let v = 1;
      if (!l.ns) {
        if (soft && l.hx) { v = 0; for (let q = 0; q < 4; q++) hit(O, px, py, pz, l.x + (q & 1 ? 0.7 : -0.7) * l.hx, l.y - 0.03, l.z + (q & 2 ? 0.7 : -0.7) * l.hz) || (v += 0.25); }
        else hit(O, px, py, pz, l.x, l.y - 0.03, l.z) && (v = 0);
      }
      v && ((e *= v), (out[0] += e * l.c[0]), (out[1] += e * l.c[1]), (out[2] += e * l.c[2]));
    }
  };
  const aoAt = (R, O, px, py, pz, nx, ny, nz) => {
    let k = 1, c = (d, n) => { n > -0.3 && (k *= 1 - 0.42 * Math.exp(-Math.max(0, d) * 3.4) * (n < 0.6 ? 1 : 0)); };
    (c(px + R.hw, nx), c(R.hw - px, -nx), c(pz + R.hd, nz), c(R.hd - pz, -nz), c(py - R.y0, ny), c(R.yc - py, -ny));
    for (let o of O) {
      let ex = Math.max(o[0] - px, 0, px - o[3]), ey = Math.max(o[1] - py, 0, py - o[4]), ez = Math.max(o[2] - pz, 0, pz - o[5]), d = Math.sqrt(ex * ex + ey * ey + ez * ez);
      if (d > 0.9 || d < 1e-4) continue;
      let cx = (clamp(px, o[0], o[3]) - px) * nx + (clamp(py, o[1], o[4]) - py) * ny + (clamp(pz, o[2], o[5]) - pz) * nz;
      if (cx / d < -0.25) continue;
      k *= 1 - 0.55 * Math.exp(-d * 6.5) * clamp((cx / d + 0.25) * 1.6, 0, 1);
    }
    return Math.max(0.1, k);
  };
  // yields between chunks so the caller can slice the work
  Z.bake = function* (R, B) {
    let O = B.occ, D = {}, t = [0, 0, 0], big = /^(floor|wall|ceil|feat)/, n = 0,
      sum = { f: [0, 0, 0, 1e-6], w: [0, 0, 0, 1e-6], c: [0, 0, 0, 1e-6] };
    for (let m in B.b) {
      if (m === `em` || m === `glow`) continue;
      let k = B.b[m], N = k.p.length / 3, g = (D[m] = new Float32Array(N * 4)), sf = big.test(m);
      for (let i = 0; i < N; i++) {
        let a = i * 3;
        direct(R, O, k.p[a], k.p[a + 1], k.p[a + 2], k.n[a], k.n[a + 1], k.n[a + 2], sf, t);
        ((g[i * 4] = t[0]), (g[i * 4 + 1] = t[1]), (g[i * 4 + 2] = t[2]));
        if (sf) { let s = k.n[a + 1] > 0.5 ? sum.f : k.n[a + 1] < -0.5 ? sum.c : sum.w; for (let j = 0; j < 3; j++) s[j] += t[j] * k.c[a + j]; s[3]++; }
        (++n & 511) === 0 && (yield);
      }
    }
    // one-bounce radiosity between floor, walls and ceiling averages, then normalise exposure
    let av = (s) => [s[0] / s[3], s[1] / s[3], s[2] / s[3]], f = av(sum.f), w = av(sum.w), c = av(sum.c), al = R.alb || [0.3, 0.5, 0.5], F = [...f], W = [...w], C = [...c];
    for (let j = 0; j < 3; j++) for (let q = 0; q < 4; q++) {
      let a = f[j] + al[0] * (0.55 * W[j] + 0.45 * C[j]), b = w[j] + al[1] * (0.3 * F[j] + 0.4 * W[j] + 0.3 * C[j]), e = c[j] + al[2] * (0.6 * F[j] + 0.4 * W[j]);
      ((F[j] = a), (W[j] = b), (C[j] = e));
    }
    let lum = (q) => q[0] * 0.25 + q[1] * 0.6 + q[2] * 0.15, gy = (q, k) => { let l = lum(q); for (let j = 0; j < 3; j++) q[j] += (l - q[j]) * k; };
    (gy(F, 0.45), gy(W, 0.6), gy(C, 0.55));
    let k0 = (R.ev ?? 0.2) / (lum(F) * 0.35 + lum(W) * 0.65);
    k0 = clamp(k0, 0.05, 20);
    R.gain = k0;
    for (let m in D) {
      let k = B.b[m], g = D[m], N = g.length / 4;
      for (let i = 0; i < N; i++) {
        let a = i * 3, x = k.p[a], y = k.p[a + 1], z = k.p[a + 2], nx = k.n[a], ny = k.n[a + 1], nz = k.n[a + 2], o = aoAt(R, O, x, y, z, nx, ny, nz), h = clamp((y - R.y0) / (R.yc - R.y0), 0, 1);
        for (let j = 0; j < 3; j++) {
          let wl = W[j] * (0.75 + 0.5 * h), am = ny > 0 ? wl + (C[j] * 0.6 + wl * 0.4 - wl) * ny : wl + (F[j] * 0.8 + wl * 0.2 - wl) * -ny;
          let v = (g[i * 4 + j] + am * o * 1.15) * k0;
          g[i * 4 + j] = v > 0.62 ? 0.62 + (0.62 * (v - 0.62)) / (v + 0.45) : v;
        }
        // daylight through the shop front
        let day = 0;
        if (R.day) { let dz = R.hd - z, q = Math.max(0, Math.abs(x) - R.hw + 0.6), dy = 1.9 - y, dd = Math.hypot(dz, dy, q), nl = (nz * dz + ny * dy) / (dd || 1); day = (R.day * Math.max(0, nl * 0.75 + 0.25)) / (1 + dd * dd * 0.16) * o * (dz < 0.02 ? 0.15 : 1); }
        g[i * 4 + 3] = day;
        (++n & 1023) === 0 && (yield);
      }
    }
    R.amb = [F, W, C].map((q) => q.map((v) => v * k0));
    return D;
  };
  Z.mesh = (k, gi, mt) => {
    let g = new Lr();
    (g.setAttribute(`position`, new Tr(k.p, 3)), g.setAttribute(`normal`, new Tr(k.n, 3)), g.setAttribute(`uv`, new Tr(k.u, 2)), g.setAttribute(`color`, new Tr(k.c, 3)));
    gi && g.setAttribute(`aGi`, new Sr(gi, 4)); k.r && g.setAttribute(`aRm`, new Tr(k.r, 2));
    (g.setIndex(k.i), g.computeBoundingSphere());
    let o = new z(g, mt);
    ((o.receiveShadow = !!gi), (o.castShadow = !1), (o.raycast = () => {}), (o.matrixAutoUpdate = !1));
    return o;
  };
})(z6i);
/* printed matter: products, posters, neon */
(function (Z) {
  const { cv, tex, lazy, rng } = Z;
  const fit = (q, t, x, y, w, px, font = `Oswald, Impact, sans-serif`, wt = 800) => {
    q.font = `${wt} ${px}px ${font}`;
    let k = Math.min(1, w / (q.measureText(t).width || 1));
    (q.save(), q.translate(x, y), q.scale(k, 1), q.fillText(t, 0, 0), q.restore());
  };
  Z.fit = fit;
  const burst = (q, x, y, r, n, c) => { q.fillStyle = c; q.beginPath(); for (let i = 0; i < n * 2; i++) { let a = (i / n) * Math.PI, R = i & 1 ? r * 0.8 : r; q.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } q.fill(); };
  /* 8 x 8 packs. rows: 0 chip bags, 1 cans, 2 spirits labels, 3 boxes, 4 candy, 5 pharmacy, 6 shoe and ammo boxes, 7 record and magazine covers */
  Z.atlas = () => lazy(`atlas`, () => tex(cv(1024, 1024, (q) => {
    let R = rng(91), C = 128;
    q.textAlign = `center`; q.textBaseline = `middle`;
    let cell = (i, j, f) => { q.save(); q.translate(i * C, j * C); q.beginPath(); q.rect(0, 0, C, C); q.clip(); f(); q.restore(); };
    let grad = (a, b, h = C) => { let g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); q.fillStyle = g; q.fillRect(0, 0, C, C); };
    let small = (y, n, c = `rgba(255,255,255,.55)`) => { q.fillStyle = c; for (let i = 0; i < n; i++) q.fillRect(24 + R() * 10, y + i * 4, 50 + R() * 26, 1.6); };
    [[`CRUNCH-O`, `CHEDDAR`, `#e8871e`, `#a83a0c`, `#ffe08a`], [`PEACH HEAT`, `HOT CURLS`, `#c5161d`, `#5e0610`, `#ffb03a`], [`LEMON PEP`, `KETTLE`, `#e8c62a`, `#a8820a`, `#2a5a2a`], [`A-TOWN BBQ`, `RIDGES`, `#7a1f16`, `#2c0a08`, `#f2a23c`],
      [`SOUR ZEE`, `ONION`, `#2f8f4e`, `#0e4a28`, `#eaf7c8`], [`SALT CO.`, `CLASSIC`, `#2b62b8`, `#12305f`, `#ffffff`], [`PORKIES`, `RINDS`, `#d86a8a`, `#8a2444`, `#fff0d0`], [`VOLT DUST`, `TAKERS`, `#5a2a9a`, `#260c4e`, `#8df23a`]].forEach((p, i) => cell(i, 0, () => {
      grad(p[2], p[3]); burst(q, 64, 58, 46, 13, p[4]); q.fillStyle = p[3]; fit(q, p[0], 64, 50, 78, 30); fit(q, p[1], 64, 74, 60, 15);
      q.fillStyle = `#d9a23c`; for (let k = 0; k < 7; k++) { q.beginPath(); q.ellipse(28 + k * 12, 101 + (k % 3) * 6, 11, 6, R() * 3, 0, 7); q.fillStyle = [`#e8b65a`, `#d08f34`, `#f0c878`][k % 3]; q.fill(); }
      let s = q.createLinearGradient(0, 0, C, 0); s.addColorStop(0, `rgba(0,0,0,.45)`); s.addColorStop(0.2, `rgba(255,255,255,.22)`); s.addColorStop(0.36, `rgba(255,255,255,0)`); s.addColorStop(0.8, `rgba(0,0,0,.05)`); s.addColorStop(1, `rgba(0,0,0,.5)`); q.fillStyle = s; q.fillRect(0, 0, C, C);
      q.fillStyle = `rgba(230,230,235,.75)`; q.fillRect(0, 0, C, 8); q.fillRect(0, 120, C, 8); q.fillStyle = `rgba(0,0,0,.25)`; for (let k = 0; k < 32; k++) (q.fillRect(k * 4, 0, 1.4, 8), q.fillRect(k * 4, 120, 1.4, 8));
    }));
    [[`ZOLT`, `#101216`, `#7bf03a`], [`PEACH POP`, `#f39a52`, `#fff4dc`], [`COLA 6`, `#b5121b`, `#ffffff`], [`GRAPE ST.`, `#4c1d80`, `#e8c8ff`], [`BLU RUSH`, `#1450b4`, `#c8f0ff`], [`LAGER 85`, `#d8b24a`, `#3a2408`], [`LIME FIZZ`, `#3a9a3a`, `#f4ffd0`], [`ICE TEA`, `#c8691c`, `#fff2c8`]].forEach((p, i) => cell(i, 1, () => {
      grad(p[1], p[1]); q.fillStyle = p[2]; q.globalAlpha = 0.9; q.beginPath(); q.moveTo(0, 96); q.bezierCurveTo(40, 60, 80, 120, 128, 70); q.lineTo(128, 90); q.bezierCurveTo(80, 134, 40, 80, 0, 112); q.fill(); q.globalAlpha = 1;
      for (let x of [32, 96]) { q.save(); q.translate(x, 52); q.rotate(-0.1); q.fillStyle = p[2]; fit(q, p[0], 0, 0, 56, 30); q.restore(); }
      q.fillStyle = `#c8ccd0`; q.fillRect(0, 0, C, 9); q.fillRect(0, 119, C, 9);
    }));
    [[`OLD PEACH`, `BOURBON`, `#efe2c4`, `#4a1e0c`], [`SILVER ROW`, `VODKA`, `#e8eef2`, `#1c3a6a`], [`CASA 285`, `TEQUILA`, `#f2e2b0`, `#8a2a14`], [`KING ST.`, `COGNAC`, `#1a1410`, `#d8a83a`], [`DIRTY BIRD`, `DARK RUM`, `#2a0c0c`, `#e2c088`], [`MIDTOWN`, `DRY GIN`, `#d2e8dc`, `#14503a`], [`VELVET 9`, `RED BLEND`, `#f0ead8`, `#5a0c22`], [`BUBBLY`, `BRUT`, `#e0c878`, `#14281c`]].forEach((p, i) => cell(i, 2, () => {
      grad(p[2], p[2]); q.strokeStyle = p[3]; q.lineWidth = 2.5; q.strokeRect(8, 8, 112, 112); q.lineWidth = 1; q.strokeRect(13, 13, 102, 102); q.fillStyle = p[3]; fit(q, p[0], 64, 50, 92, 26, `Georgia, serif`, 700); fit(q, p[1], 64, 76, 80, 15);
      q.beginPath(); q.arc(64, 27, 9, 0, 7); q.fill(); q.fillRect(28, 90, 72, 1.5); fit(q, `40% VOL · 750 ML`, 64, 102, 80, 9);
    }));
    [[`OATY RINGS`, `#e2b23c`, `#8a1c14`], [`SUDZ`, `#1f6ac8`, `#ffffff`], [`MAC BOX`, `#1c3f9a`, `#ffc21c`], [`TISSUE`, `#cfe2ea`, `#3a6a8a`], [`GRITS`, `#f2ead4`, `#a83018`], [`NOODLE CUP`, `#d83a1c`, `#ffe9a0`], [`FROSTY O`, `#8a3ab0`, `#ffe04a`], [`COOKIE`, `#f0d8a8`, `#5a2c10`]].forEach((p, i) => cell(i, 3, () => {
      grad(p[1], p[1]); q.fillStyle = `rgba(255,255,255,.14)`; q.beginPath(); q.arc(64, 90, 52, 0, 7); q.fill(); q.fillStyle = p[2]; fit(q, p[0], 64, 36, 104, 34); burst(q, 98, 98, 20, 10, p[2]); q.fillStyle = p[1]; fit(q, `NEW`, 98, 99, 26, 13);
      for (let k = 0; k < 10; k++) { q.fillStyle = [`#fff`, p[2], `rgba(0,0,0,.35)`][k % 3]; q.beginPath(); q.arc(22 + R() * 52, 68 + R() * 40, 4 + R() * 6, 0, 7); q.fill(); }
    }));
    [[`CHEWZ`, `#d81c6a`], [`NUTTY BAR`, `#6a3414`], [`MINTZ`, `#1c9a8a`], [`GUMMIES`, `#e85a1c`], [`CARAMELO`, `#c8861c`], [`SOUR BELT`, `#6ab01c`], [`CHOC 5`, `#3a1c10`], [`BUBBLE`, `#f07ab4`]].forEach((p, i) => cell(i, 4, () => {
      grad(p[1], p[1]); q.fillStyle = `rgba(255,255,255,.9)`; q.fillRect(0, 40, C, 48); q.fillStyle = p[1]; fit(q, p[0], 64, 66, 110, 34); q.fillStyle = `rgba(0,0,0,.18)`; for (let k = 0; k < 16; k++) (q.fillRect(k * 8, 0, 3, 7), q.fillRect(k * 8, 121, 3, 7));
    }));
    [[`RELIEV`, `#d83a2c`], [`COLDEX`, `#1c62b0`], [`VITA-C`, `#f09a1c`], [`GAUZE`, `#2a9a8a`], [`ALLERGO`, `#7a4ab0`], [`ANTACID`, `#3aa05a`], [`BANDAGE`, `#c86a4a`], [`SALINE`, `#4a9ac8`]].forEach((p, i) => cell(i, 5, () => {
      grad(`#f6f7f6`, `#e6eaea`); q.fillStyle = p[1]; q.fillRect(0, 0, C, 34); q.fillRect(0, 112, C, 16); q.fillStyle = `#fff`; fit(q, p[0], 64, 19, 108, 25, `Arial, sans-serif`, 700); q.fillStyle = `#3a4448`; small(48, 4, `rgba(50,60,66,.55)`); q.fillStyle = p[1]; q.beginPath(); q.arc(98, 88, 15, 0, 7); q.fill(); q.fillStyle = `#fff`; q.fillRect(95, 79, 6, 18); q.fillRect(89, 85, 18, 6);
    }));
    [[`KIXX`, `#c8451c`, `#fff`], [`SOLE ATL`, `#16171a`, `#e8e4da`], [`RUNR`, `#e8e4dc`, `#1c1c20`], [`9 MM`, `#3a3d30`, `#e2c878`], [`5.56`, `#c8b48a`, `#2a2418`], [`12 GA`, `#8a1c14`, `#f2e6c8`], [`PLATE LV4`, `#22262a`, `#aab4bc`], [`STASH`, `#b89468`, `#4a3018`]].forEach((p, i) => cell(i, 6, () => {
      grad(p[1], p[1]); q.fillStyle = p[2]; fit(q, p[0], 64, 60, 100, 40); q.fillRect(14, 88, 100, 3); q.fillStyle = `rgba(255,255,255,.85)`; q.fillRect(82, 98, 36, 22); q.fillStyle = `#222`; for (let k = 0; k < 11; k++) q.fillRect(85 + k * 2.8, 101, 1 + R() * 1.2, 12);
    }));
    [[`SLOW HEAT`, `#c84a1c`], [`285 LOOP`, `#1c3a5a`], [`NITE SHIFT`, `#2a1440`], [`PORCH`, `#3a6a3a`], [`GOLD TAPE`, `#b8861c`], [`RED CLAY`, `#8a2c1c`], [`STREET MAG`, `#e8e2d4`], [`FRESH`, `#1a1a1c`]].forEach((p, i) => cell(i, 7, () => {
      grad(p[1], `#0c0c10`); q.fillStyle = `rgba(255,220,170,.85)`; q.beginPath(); q.arc(64 + (i % 3) * 8 - 8, 58, 26, 0, 7); q.fill(); q.fillStyle = `rgba(0,0,0,.6)`; for (let k = 0; k < 9; k++) q.fillRect(k * 15, 128 - 24 - R() * 34, 13, 70); q.fillStyle = `#fff`; fit(q, p[0], 64, 18, 112, 22);
    }));
  }), 1));
  Z.cell = (i, j, a = 0.004) => [i / 8 + a, 1 - (j + 1) / 8 + a, (i + 1) / 8 - a, 1 - j / 8 - a];
  /* framed art, 4 x 4 */
  Z.art = (kind) => lazy(`art` + kind, () => tex(cv(1024, 1024, (q) => {
    let C = 256, R = rng(kind.length * 977 + kind.charCodeAt(0));
    q.textAlign = `center`; q.textBaseline = `middle`;
    let cell = (n, f) => { q.save(); q.translate((n % 4) * C, Math.floor(n / 4) * C); q.beginPath(); q.rect(0, 0, C, C); q.clip(); f(); q.restore(); };
    let bg = (a, b) => { let g = q.createLinearGradient(0, 0, 40, C); g.addColorStop(0, a); g.addColorStop(1, b || a); q.fillStyle = g; q.fillRect(0, 0, C, C); };
    let age = () => { for (let i = 0; i < 40; i++) { q.fillStyle = `rgba(90,70,40,${R() * 0.05})`; q.beginPath(); q.arc(R() * C, R() * C, 6 + R() * 40, 0, 7); q.fill(); } };
    if (kind === `ink`) {
      let I = z6lInk, D = [I.rose, I.skull, I.dagger, I.crown, I.clock, I.cross].filter(Boolean);
      for (let n = 0; n < 16; n++) cell(n, () => {
        bg([`#e8dfc9`, `#e2ddd0`, `#d9d2c2`, `#ece8de`][n % 4]); age();
        let big = n % 5 === 4, k = big ? 1 : 4;
        for (let i = 0; i < k; i++) { let l = document.createElement(`canvas`); l.width = l.height = 256; let c = l.getContext(`2d`); ((c.lineJoin = c.lineCap = `round`), c.translate(128, 128), c.scale(1.2, 1.2), D[(i * 3 + n * 2 + (i >> 1)) % D.length](c)); let s = big ? 250 : 124; q.drawImage(l, big ? 3 : (i % 2) * 126 + 3, big ? 3 : Math.floor(i / 2) * 124 + 4, s, s); }
        q.strokeStyle = `rgba(40,30,20,.35)`; q.lineWidth = 2; q.strokeRect(6, 6, C - 12, C - 12);
        if (n % 3 === 1) { q.fillStyle = `rgba(170,34,30,.5)`; for (let i = 0; i < 4; i++) { q.beginPath(); q.arc(40 + R() * 180, 40 + R() * 180, 5 + R() * 6, 0, 7); q.fill(); } }
      });
    } else {
      let post = (n, a, b, t, s, f) => cell(n, () => { bg(a, b); f && f(); q.fillStyle = `#f4ecd8`; fit(q, t, 128, 218, 220, 36); fit(q, s, 128, 243, 210, 15); });
      let head = (sk, hr) => { q.fillStyle = sk; q.fillRect(108, 146, 40, 40); q.beginPath(); q.ellipse(128, 118, 38, 50, 0, 0, 7); q.fill(); q.beginPath(); q.ellipse(128, 200, 78, 32, 0, 0, 7); q.fillStyle = `rgba(12,12,16,.9)`; q.fill(); q.fillStyle = `#120c0a`; hr(); };
      post(0, `#8a2a22`, `#4a1410`, `HIGH TOP`, `CLEAN LINES`, () => head(`#6a4229`, () => { q.beginPath(); q.moveTo(84, 106); q.lineTo(80, 40); q.lineTo(176, 40); q.lineTo(172, 106); q.quadraticCurveTo(128, 78, 84, 106); q.fill(); }));
      post(1, `#b8862e`, `#6a4a14`, `AFRO`, `SHAPED & PICKED`, () => head(`#8a5a3a`, () => { q.beginPath(); q.arc(128, 82, 66, 0, 7); q.fill(); q.fillStyle = `#8a5a3a`; q.beginPath(); q.ellipse(128, 124, 36, 44, 0, 0, 7); q.fill(); }));
      post(2, `#22405e`, `#10202e`, `LOCS`, `RETWIST DAILY`, () => head(`#4a2c1c`, () => { for (let i = 0; i < 13; i++) { q.beginPath(); q.ellipse(76 + i * 8.6, 104 + Math.abs(i - 6) * 9, 5, 46 + (i % 3) * 7, (i - 6) * 0.03, 0, 7); q.fill(); } q.fillStyle = `#4a2c1c`; q.beginPath(); q.ellipse(128, 128, 28, 38, 0, 0, 7); q.fill(); }));
      post(3, `#1c5a4a`, `#0c2a22`, `TAPER`, `LOW · MID · HIGH`, () => head(`#7a4c30`, () => { q.beginPath(); q.ellipse(128, 84, 40, 26, 0, Math.PI, 0); q.fill(); q.globalAlpha = 0.5; q.fillRect(88, 84, 10, 30); q.fillRect(158, 84, 10, 30); q.globalAlpha = 1; }));
      // menu boards
      let menu = (n, t, L, c) => cell(n, () => { bg(`#17181b`, `#101114`); q.fillStyle = c; q.fillRect(0, 0, C, 44); q.fillStyle = `#fff`; fit(q, t, 128, 24, 230, 30); L.forEach(([a, b], i) => { q.textAlign = `left`; q.fillStyle = `#f0ead8`; q.font = `600 18px Oswald, sans-serif`; q.fillText(a, 16, 70 + i * 29); q.textAlign = `right`; q.fillStyle = c; q.fillText(b, 240, 70 + i * 29); q.textAlign = `center`; q.fillStyle = `rgba(255,255,255,.12)`; q.fillRect(16, 84 + i * 29, 224, 1); }); });
      menu(4, `WINGS`, [[`6 PC LEMON PEPPER`, `8.99`], [`10 PC HOT`, `12.99`], [`10 PC MILD`, `12.99`], [`20 PC MIX`, `23.99`], [`RANCH / BLEU`, `.75`], [`ALL FLATS`, `+1.50`]], `#d8a11c`);
      menu(5, `COMBOS`, [[`WING + FRIES`, `11.99`], [`CATFISH PLATE`, `13.99`], [`PHILLY`, `10.99`], [`FRIED RICE`, `9.49`], [`FAMILY 50`, `54.99`], [`SWEET TEA`, `2.49`]], `#c8321c`);
      menu(6, `CUTS`, [[`FADE`, `$30`], [`TAPER`, `$25`], [`LINE UP`, `$15`], [`RETWIST`, `$75`], [`BEARD`, `$20`], [`KIDS`, `$18`]], `#2a6ab0`);
      menu(7, `WALK-IN CARE`, [[`CHECK-UP`, `FREE`], [`IV DRIP`, `$60`], [`STITCHES`, `$90`], [`TRAUMA KIT`, `$45`], [`FLU SHOT`, `$20`], [`PAIN MEDS`, `$35`]], `#1c8a78`);
      cell(8, () => { bg(`#eef2ee`); q.fillStyle = `#1c7a6a`; fit(q, `THE HEART`, 128, 24, 200, 24, `Georgia, serif`, 700); q.fillStyle = `#b8322c`; q.beginPath(); q.moveTo(128, 220); q.bezierCurveTo(40, 150, 50, 60, 116, 80); q.bezierCurveTo(200, 50, 220, 150, 128, 220); q.fill(); q.strokeStyle = `#5a7ac8`; q.lineWidth = 12; q.beginPath(); q.moveTo(108, 92); q.bezierCurveTo(100, 50, 150, 40, 156, 74); q.stroke(); q.strokeStyle = `rgba(40,10,10,.5)`; q.lineWidth = 2; for (let i = 0; i < 7; i++) { q.beginPath(); q.moveTo(120, 100); q.quadraticCurveTo(90 + i * 14, 140, 100 + i * 9, 200); q.stroke(); q.strokeStyle = `#555`; q.lineWidth = 1; q.beginPath(); q.moveTo(170, 80 + i * 20); q.lineTo(226, 70 + i * 22); q.stroke(); } });
      cell(9, () => { bg(`#f2f4f2`); q.fillStyle = `#2a3a40`; [`E`, `F P`, `T O Z`, `L P E D`, `P E C F D`, `E D F C Z P`].forEach((t, i) => fit(q, t, 128, 40 + i * 36, 220, 46 - i * 7, `Arial, sans-serif`, 700)); });
      cell(10, () => { bg(`#efe6cf`); q.fillStyle = `#3a2a1c`; q.strokeStyle = `#3a2a1c`; fit(q, `ZONE 6`, 128, 26, 200, 26); for (let i = 0; i < 9; i++) { q.lineWidth = 1 + (i % 3) * 2; q.beginPath(); q.moveTo(20, 50 + i * 22); q.lineTo(236, 44 + i * 23); q.stroke(); q.beginPath(); q.moveTo(24 + i * 26, 46); q.lineTo(20 + i * 27, 240); q.stroke(); } q.fillStyle = `#b8321c`; for (let i = 0; i < 5; i++) { q.beginPath(); q.arc(50 + R() * 160, 70 + R() * 150, 5, 0, 7); q.fill(); } });
      cell(11, () => { bg(`#d8d0bc`); q.fillStyle = `#1c1c1c`; for (let k = 0; k < 6; k++) { q.beginPath(); q.arc(128, 128, 108 - k * 18, 0, 7); q.fillStyle = k & 1 ? `#efe8d8` : `#1c1c1c`; q.fill(); } q.fillStyle = `#c8281c`; q.beginPath(); q.arc(128, 128, 9, 0, 7); q.fill(); q.fillStyle = `#050505`; for (let i = 0; i < 12; i++) { q.beginPath(); q.arc(128 + (R() - 0.5) * 90, 128 + (R() - 0.5) * 90, 3, 0, 7); q.fill(); } });
      cell(12, () => { bg(`#e85a2a`, `#6a1c4a`); q.fillStyle = `#ffd88a`; q.beginPath(); q.arc(128, 120, 58, 0, 7); q.fill(); q.fillStyle = `#1c0c1c`; for (let i = 0; i < 16; i++) { let h = 30 + R() * 90; q.fillRect(i * 16, 200 - h, 15, h + 60); } q.fillStyle = `#fff4dc`; fit(q, `ATLANTA`, 128, 232, 200, 30); });
      cell(13, () => { bg(`#141418`); q.strokeStyle = `#c8a24a`; q.lineWidth = 3; for (let k = 0; k < 16; k++) { q.beginPath(); q.arc(128, 118, 20 + k * 5, 0, 7); q.globalAlpha = 0.2 + (k % 4) * 0.15; q.stroke(); } q.globalAlpha = 1; q.fillStyle = `#c8a24a`; q.beginPath(); q.arc(128, 118, 22, 0, 7); q.fill(); q.fillStyle = `#f0ead8`; fit(q, `PLATINUM TAPE`, 128, 232, 210, 22); });
      cell(14, () => { bg(`#ddd6c8`, `#c2b8a4`); [`#22384a`, `#a84a2c`, `#d8a23c`, `#3a5a44`].forEach((c, i) => { q.fillStyle = c; q.beginPath(); i & 1 ? q.arc(70 + i * 42, 100 + i * 24, 52 - i * 6, 0, 7) : q.rect(34 + i * 38, 48 + i * 40, 92, 74); q.fill(); }); });
      cell(15, () => { bg(`#f4f1ea`); q.fillStyle = `#c8281c`; q.fillRect(0, 0, C, 88); q.fillStyle = `#fff`; fit(q, `SALE`, 128, 48, 200, 74); q.fillStyle = `#1c1c1c`; fit(q, `2 FOR $50`, 128, 140, 210, 48); fit(q, `ALL TEES · THIS WEEK`, 128, 196, 200, 22); });
    }
  }), 1));
  Z.acell = (n, a = 0.003) => [(n % 4) / 4 + a, 1 - (Math.floor(n / 4) + 1) / 4 + a, ((n % 4) + 1) / 4 - a, 1 - Math.floor(n / 4) / 4 - a];
  // glass-tube lettering on nothing: used additively, with its halo
  Z.neon = (t, c, sub) => tex(cv(512, 160, (q, w, h) => {
    q.textAlign = `center`; q.textBaseline = `middle`;
    let k = 0, px = 92; q.font = `600 ${px}px Oswald, sans-serif`; k = Math.min(1, 440 / q.measureText(t).width);
    q.translate(w / 2, h / 2 - (sub ? 12 : 0)); q.scale(k, 1); q.lineJoin = `round`;
    for (let [b, l, a, s] of [[36, 5, 0.3, c], [10, 5, 0.55, c], [2, 4.5, 1, c], [0, 1.6, 0.6, `#ffffff`]]) { q.shadowColor = c; q.shadowBlur = b; q.globalAlpha = a; q.strokeStyle = s; q.lineWidth = l; q.strokeText(t, 0, 0); }
    if (sub) { q.scale(1 / k, 1); q.font = `600 24px Oswald, sans-serif`; q.shadowBlur = 10; q.globalAlpha = 1; q.fillStyle = c; q.fillText(sub, 0, 62); }
  }), 1, 0);
  // painted or raised wall lettering with transparency handled as decal
  Z.sign = (t, s, c, font = `Oswald, Impact, sans-serif`) => tex(cv(1024, 256, (q, w, h) => {
    q.textAlign = `center`; q.textBaseline = `middle`; q.fillStyle = c; fit(q, t, w / 2, s ? 104 : 128, 980, 168, font); if (s) fit(q, s, w / 2, 218, 900, 46, font, 500);
  }), 1, 0);
  Z.screen = (kind) => lazy(`scr` + kind, () => tex(cv(512, 256, (q, w, h) => {
    q.fillStyle = `#06080c`; q.fillRect(0, 0, w, h); q.textAlign = `left`; q.textBaseline = `middle`;
    if (kind === `pole`) { q.fillStyle = `#e8e4da`; q.fillRect(0, 0, w, h); for (let k = -4; k < 12; k++) { q.fillStyle = k & 1 ? `#b3281f` : `#1f4fa0`; q.beginPath(); q.moveTo(0, k * 32); q.lineTo(w, k * 32 - 64); q.lineTo(w, k * 32 - 48); q.lineTo(0, k * 32 + 16); q.fill(); } }
    else if (kind === `pos`) { q.fillStyle = `#e9edf0`; q.fillRect(6, 6, 500, 244); for (let i = 0; i < 15; i++) { q.fillStyle = [`#4a90d8`, `#5ab07a`, `#e0a04a`, `#d86a5a`, `#8a7ac8`][(i * 7) % 5]; q.fillRect(16 + (i % 5) * 62, 18 + Math.floor(i / 5) * 74, 56, 66); } q.fillStyle = `#fff`; q.fillRect(334, 14, 166, 230); q.fillStyle = `#333`; for (let i = 0; i < 8; i++) (q.fillRect(344, 28 + i * 20, 80, 6), q.fillRect(466, 28 + i * 20, 26, 6)); q.fillStyle = `#2a9a5a`; q.fillRect(344, 200, 148, 34); }
    else if (kind === `tv`) { let g = q.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `#1c3a2a`); g.addColorStop(0.42, `#2a5a3a`); g.addColorStop(0.43, `#2f8a42`); g.addColorStop(1, `#1f6a34`); q.fillStyle = g; q.fillRect(0, 0, w, h); q.strokeStyle = `rgba(255,255,255,.7)`; q.lineWidth = 3; for (let i = 0; i < 6; i++) { q.beginPath(); q.moveTo(90 + i * 66, 112); q.lineTo(20 + i * 96, h); q.stroke(); } for (let i = 0; i < 12; i++) { q.fillStyle = i & 1 ? `#c82a24` : `#e8e8ec`; let x = 60 + ((i * 97) % 400), y = 130 + ((i * 53) % 90); q.fillRect(x, y, 7, 15); q.beginPath(); q.arc(x + 3.5, y - 3, 4, 0, 7); q.fill(); } q.fillStyle = `rgba(8,10,20,.85)`; q.fillRect(20, 14, 170, 30); q.fillStyle = `#fff`; q.font = `700 18px Oswald, sans-serif`; q.fillText(`ATL 21  MIA 17  4TH`, 30, 30); }
    else if (kind === `cam`) { for (let i = 0; i < 4; i++) { q.save(); q.translate((i & 1) * 256, (i >> 1) * 128); let g = q.createLinearGradient(0, 0, 256, 128); g.addColorStop(0, `#2a342e`); g.addColorStop(1, `#5a665c`); q.fillStyle = g; q.fillRect(2, 2, 252, 124); q.fillStyle = `rgba(200,220,205,.35)`; for (let k = 0; k < 4; k++) q.fillRect(20 + k * 58, 40 + ((k * 31 + i * 17) % 40), 34, 50); q.fillStyle = `#dfe`; q.font = `12px monospace`; q.fillText(`CAM ${i + 1}  02:14:${10 + i}`, 10, 14); q.restore(); } }
    else { q.strokeStyle = `#3ade7a`; q.lineWidth = 4; for (let r = 0; r < 3; r++) { q.strokeStyle = [`#3ade7a`, `#4ab8f0`, `#f0c84a`][r]; q.beginPath(); for (let x = 0; x < 380; x += 3) { let t = (x % 95) / 95, y = r === 0 ? (t > 0.4 && t < 0.46 ? -34 : t >= 0.46 && t < 0.52 ? 16 : Math.sin(t * 6) * 3) : Math.sin(t * 6.28 + r) * 14; q.lineTo(12 + x, 46 + r * 78 + y); } q.stroke(); q.fillStyle = q.strokeStyle; q.font = `700 44px Arial`; q.fillText([`72`, `98`, `16`][r], 418, 46 + r * 78); } }
  }), 1, 0));
})(z6i);
/* room shell, fixtures and props */
(function (Z) {
  const { rgb, h2, rng, cell, acell } = Z, PI = Math.PI, G0 = 0.25;
  const FL = {
    vct: (a, b, p = 0.12, mode = 2) => ({ rough: 0.34, t: Z.T.chip(), ts: [2.6, 0.25], cell: [0.305, 0.305, 0], gap: [0.0006, 0.004, 0.05, 0.4], grout: 0x4a463e, alt: b, pat: [mode, p], v: [0.07, 0.07, 0.1, 0.3], col: a, gr: 0.3 }),
    tile: (a, b, s = 0.6, p = 0, mode = 0, gr = 0x8a867e) => ({ rough: 0.3, t: Z.T.chip(), ts: [1.3, 0.2], cell: [s, s, 0], gap: [0.0022, 0.004, 0.35, 0.9], grout: gr, alt: b, pat: [mode, p], v: [0.08, 0.06, 0.08, 0.22], col: a, gr: 0.45 }),
    plank: (a, w = 0.18, l = 1.22, r = 0.42) => ({ rough: r, t: Z.T.wood(), ts: [0.7, 0.22], cell: [l, w, -1], gap: [0.0006, 0.0025, 0.22, 0.5], grout: 0x2c1e12, v: [0.3, 0.06, 0.08, 0.2], col: a, gr: 0.3 }),
    conc: (a, r = 0.36) => ({ rough: r + 0.14, t: Z.T.conc(), ts: [0.42, 0.35], cell: [3.05, 3.05, 0], gap: [0.0026, 0.004, 0.5, 0.8], grout: 0x26241f, v: [0.05, 0.16, 0.06, 0.42], col: a, gr: 0.4 }),
  }, WL = {
    paint: (c) => ({ rough: 0.72, t: Z.T.wall(), ts: [1.7, 0.32], v: [0, 0.02, 0.08, 0.06], col: c }),
    tile: (c, w = 0.2, h = 0.1, gr = 0xb8b2a6, r = 0.16) => ({ rough: r, t: Z.T.white(), cell: [w, h, 0.5], gap: [0.0014, 0.005, 0.7, 1], grout: gr, v: [0.1, 0.05, 0.12, 0.08], col: c, gr: 0.6 }),
    brick: (c = 0x8a4a36, gr = 0x9a9184) => ({ rough: 0.86, t: Z.T.conc(), ts: [1.9, 1.4], cell: [0.215, 0.075, 0.5], gap: [0.0048, 0.006, 0.9, 1], grout: gr, v: [0.5, 0.18, 0.18, 0.1], col: c, gr: 0.08 }),
    conc: (c) => ({ rough: 0.8, t: Z.T.conc(), ts: [0.5, 0.9], cell: [2.4, 1.2, 0], gap: [0.003, 0.004, 0.6, 0.6], grout: 0x4a4844, v: [0.08, 0.12, 0.18, 0.1], col: c }),
    cinder: (c) => ({ rough: 0.78, t: Z.T.wall(), ts: [3.4, 1.1], cell: [0.4, 0.2, 0.5], gap: [0.003, 0.008, 0.6, 0.28], grout: 0x6a665c, v: [0.035, 0.05, 0.2, 0.06], col: c }),
    slat: (c, r = 0.5) => ({ rough: r, t: Z.T.white(), cell: [2.44, 0.1, 0], gap: [0.006, 0.004, 1, 0.85], grout: 0x1a1816, v: [0.02, 0.03, 0.05, 0.06], col: c }),
    bead: (c, r = 0.45) => ({ rough: r, t: Z.T.wall(), ts: [1.5, 0.2], cell: [0.09, 9, 0], gap: [0.002, 0.006, 0.9, 0.55], grout: 0x3a352c, v: [0.02, 0.03, 0.22, 0.05], col: c }),
    wood: (c, w = 0.14) => ({ rough: 0.55, t: Z.T.wood(), ts: [0.8, 0.7], cell: [1.8, w, -1], gap: [0.0016, 0.004, 0.7, 0.85], grout: 0x120b06, v: [0.42, 0.1, 0.12, 0.12], col: c }),
    damask: (c, b) => ({ rough: 0.8, t: Z.T.fabric(), ts: [2, 0.2], cell: [0.21, 0.21, 0.5], gap: [0, 0, 0, 0], alt: b, pat: [1, 0], v: [0, 0.05, 0.12, 0], col: c }),
  }, CL = {
    drop: () => ({ rough: 0.9, t: Z.T.acou(), ts: [1.64, 0.7], cell: [0.61, 0.61, 0], gap: [0.010, 0.006, 0.35, 1], grout: 0xc9c7be, v: [0.05, 0.03, 0, 0], col: 0xe6e4dc, gr: -0.4 }),
    dark: () => ({ rough: 0.9, t: Z.T.conc(), ts: [0.6, 0.6], v: [0, 0.1, 0, 0], col: 0x1b1c1f }),
    plaster: (c = 0xece6d8) => ({ rough: 0.85, t: Z.T.wall(), ts: [1.7, 0.6], v: [0, 0.05, 0, 0], col: c }),
    tin: (c = 0x2c2a28) => ({ rough: 0.62, metal: 0, t: Z.T.acou(), ts: [1.64, 0.5], cell: [0.61, 0.61, 0], gap: [0.009, 0.006, 0.35, 1], grout: 0x35322f, v: [0.05, 0.05, 0, 0.05], col: c }),
  };
  Object.assign(Z, { FL, WL, CL });
  const BASE = {
    paint: () => ({ rough: 0.74, t: Z.T.wall(), ts: [2.2, 0.35], v: [0, 0.03, 0, 0.06] }),
    satin: () => ({ rm: 1, rough: 0.42, v: [0, 0.03, 0, 0.06] }),
    gloss: () => ({ rough: 0.14, v: [0, 0, 0, 0.05] }),
    chrome: () => ({ rough: 0.13, metal: 1, v: [0, 0.02, 0, 0.08] }),
    steel: () => ({ rough: 0.36, metal: 0.95, t: Z.T.brush(), ts: [2.2, 0.35], v: [0, 0.04, 0, 0.12] }),
    wood: () => ({ rough: 0.48, t: Z.T.wood(), ts: [0.9, 0.45], v: [0, 0.06, 0, 0.14] }),
    leather: () => ({ rough: 0.44, t: Z.T.leather(), ts: [4.5, 0.55], v: [0, 0.05, 0, 0.14] }),
    fabric: () => ({ rough: 0.92, t: Z.T.fabric(), ts: [3.4, 0.5], v: [0, 0.07, 0, 0] }),
    stone: () => ({ rough: 0.2, t: Z.T.chip(), ts: [1.9, 0.1], v: [0, 0.07, 0, 0.1] }),
    atl: () => ({ rough: 0.42, t: { c: Z.atlas() } }),
    glass: () => ({ rough: 0.05, op: 0.09 }),
    mirror: () => ({ rough: 0.04, metal: 1 }),
  };
  /* material keys: floor wall wall2 feat ceil + BASE + art:<kind> scr:<kind> neon:<n> sign:<n> em sh */
  Z.material = (S, k) => {
    let b = (o) => { let m = new hi({ vertexColors: !0, ...o }); m.userData.z6i = !0; return m; };
    if (k === `em`) return b({});
    if (k === `sh`) return b({ map: lazySh(), transparent: !0, depthWrite: !1, polygonOffset: !0, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    if (k.startsWith(`scr:`)) return b({ map: S.tex[k] || Z.screen(k.slice(4)) });
    if (k.startsWith(`neon:`)) return b({ map: S.tex[k], transparent: !0, depthWrite: !1, blending: 2 });
    let p = S.st[k] || (k.startsWith(`art:`) ? { rough: 0.5, t: { c: Z.art(k.slice(4)) } } : k.startsWith(`sign:`) ? { rough: 0.6, op: 1, t: { c: S.tex[k] } } : (BASE[k] || BASE.paint)());
    let m = Z.mat(S.U, p);
    k.startsWith(`sign:`) && ((m.polygonOffset = !0), (m.polygonOffsetFactor = -1), (m.polygonOffsetUnits = -1));
    return m;
  };
  const lazySh = () => Z.lazy(`sh`, () => Z.tex(Z.cv(64, 64, (q) => { let g = q.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, `rgba(255,255,255,.8)`); g.addColorStop(0.45, `rgba(255,255,255,.42)`); g.addColorStop(1, `rgba(255,255,255,0)`); q.fillStyle = g; q.fillRect(0, 0, 64, 64); }), 0, 0));

  /* ---------- S: one room under construction ---------- */
  class Room {
    constructor(id, m, h, st, c) {
      ((this.id = id), (this.m = m), (this.h = h), (this.st = st), (this.hw = m / 2 - 0.47), (this.hd = h / 2 - 0.47), (this.y0 = G0), (this.c = c), (this.yc = c ? c - 0.03 : st.yc ?? 3.62), (this.tex = {}), (this.B = new Z.Batch()), (this.refl = []), (this.n = 0));
      this.R = { lights: [], hw: this.hw, hd: this.hd, y0: G0, yc: this.yc, day: st.day ?? 0.95, ev: st.ev ?? 0.25, alb: st.alb };
      let L = Array.from({ length: 10 }, () => new Z.V4()), C = Array.from({ length: 10 }, () => new Z.V4());
      this.U = { uLr: { value: L }, uLc: { value: C }, uRoom: { value: new Z.V4(this.hw, this.hd, G0, this.yc) }, uA0: { value: new L3() }, uA1: { value: new L3() }, uA2: { value: new L3() }, uSky: f0.uSkyRefl, uDir: { value: st.dir ?? 0.4 }, tPb: { value: null }, uPb: { value: new Z.V4(1, 0, 0, 1.55) }, uPx: { value: st.pbox ? new Z.V4((st.pbox[0] + st.pbox[2]) / 2, (st.pbox[1] + st.pbox[3]) / 2, (st.pbox[2] - st.pbox[0]) / 2, (st.pbox[3] - st.pbox[1]) / 2) : new Z.V4(0, 0.08, this.hw, this.hd + 0.08) } };
    }
    at(x, z, ry, f, y = 0) { this.B.at(x, G0 + y, z, ry, f); }
    blk(x, z, w, d, y1, y0 = 0, ry = 0) { (Math.abs(Math.sin(ry)) > 0.7 && ([w, d] = [d, w]), this.B.block(x, G0 + (y0 + y1) / 2, z, w, y1 - y0, d)); }
    sh(x, z, w, d, a = 0.6, ry = 0, y = 0.004) { this.B.quad(`sh`, 0x000000, x, G0 + y, z, w, d, { rx: -PI / 2, ry, uv: [0, 0, 1, 1] }); }
    light(o) { (this.R.lights.push({ i: 1, ...o, c: rgb(o.c ?? 0xffffff) }), o.refl && this.refl.push([o.x, o.z, o.hx, o.hz, o.y, ...rgb(o.c ?? 0xffffff).map((v) => v * (o.em ?? 0.9))])); }

    shell() {
      let { B, st, hw, hd, yc } = this, H = yc - G0, n = (v) => Math.max(1, Math.round(v / 0.3)), F = (k) => st[k].col;
      B.quad(`floor`, F(`floor`), 0, G0 + 0.004, 0, hw * 2, hd * 2, { rx: -PI / 2, sx: n(hw * 2), sy: n(hd * 2), u0: st.fu ?? 0, v0: st.fv ?? 0 });
      B.quad(`ceil`, F(`ceil`), 0, yc, 0, hw * 2, hd * 2, { rx: PI / 2, sx: n(hw * 2), sy: n(hd * 2), u0: 0.305, v0: 0.305 });
      let wn = st.wall2 ? st.wh ?? 1.05 : 0, tr = st.trim ?? 0xe8e2d4, bb = st.base ?? tr, W = (k, x, z, w, y0, y1, ry, u0 = 0) => w > 0.02 && y1 - y0 > 0.02 && B.quad(k, F(k), x, (y0 + y1) / 2, z, w, y1 - y0, { ry, sx: n(w), sy: n(y1 - y0), u0, v0: (y0 + y1) / 2 - G0 });
      for (let [x, z, w, ry, s] of [[0, -hd, hw * 2, 0, `b`], [-hw, 0, hd * 2, PI / 2, `l`], [hw, 0, hd * 2, -PI / 2, `r`]]) {
        let ft = st.featOn && st.featOn.includes(s), wk = ft ? `feat` : `wall`, wl = ft && st.featFull ? 0 : wn;
        wl && W(`wall2`, x, z, w, G0, G0 + wl, ry);
        W(wk, x, z, w, G0 + wl, yc, ry);
        B.at(x, 0, z, ry, () => {
          B.box(`satin`, bb, 0, G0 + 0.06, 0.009, w, 0.12, 0.018, 0.006); B.box(`satin`, bb, 0, G0 + 0.012, 0.022, w, 0.024, 0.016, 0.006);
          wl && (B.box(st.railMat || `satin`, st.rail ?? tr, 0, G0 + wl, 0.014, w, 0.07, 0.028, 0.008), B.box(st.railMat || `satin`, st.rail ?? tr, 0, G0 + wl + 0.042, 0.02, w, 0.018, 0.04, 0.006));
          if (st.crown !== 0) { let c = st.crown ?? tr; (B.box(`satin`, c, 0, yc - 0.025, 0.028, w, 0.05, 0.056, 0.01), B.box(`satin`, c, 0, yc - 0.07, 0.012, w, 0.05, 0.024, 0.008)); }
        });
      }
      // inside face of the shop front: sill wall, head, casings
      let zf = hd + 0.005, x0 = 1.62;
      for (let s of [-1, 1]) {
        let w = hw - x0, cx = s * (x0 + w / 2);
        W(st.wall2 ? `wall2` : `wall`, cx, zf, w, G0, 1.03, PI);
        B.at(cx, 0, zf, PI, () => {
          (B.box(`satin`, bb, 0, G0 + 0.06, 0.009, w, 0.12, 0.018, 0.006), B.box(st.railMat || `wood`, st.sill ?? tr, 0, 1.045, 0.05, w, 0.035, 0.16, 0.008), B.box(`satin`, tr, 0, 0.99, 0.012, w, 0.07, 0.022, 0.006));
        });
        (B.box(`satin`, tr, s * 1.665, (G0 + 3.05) / 2, zf - 0.015, 0.11, 3.05 - G0, 0.03, 0.008), B.box(`satin`, tr, s * (hw - 0.045), 2.08, zf - 0.015, 0.09, 2.1, 0.03, 0.008));
      }
      W(`wall`, 0, zf, hw * 2, 3.13, yc, PI);
      (B.box(`satin`, tr, 0, 3.09, zf - 0.018, hw * 2, 0.12, 0.036, 0.01), B.box(`satin`, tr, 0, 3.16, zf - 0.026, hw * 2, 0.03, 0.052, 0.008));
      st.crown !== 0 && B.box(`satin`, st.crown ?? tr, 0, yc - 0.025, hd - 0.028, hw * 2, 0.05, 0.056, 0.01);
      // threshold, mat, exit sign, vents, smoke head
      (B.box(`steel`, 0xb8bcc0, 0, G0 + 0.008, hd - 0.03, 3.1, 0.014, 0.1, 0.004), B.box(`fabric`, st.mat ?? 0x26272a, 0, G0 + 0.012, hd - 0.95, 1.9, 0.016, 1.2, 0.005));
      B.at(st.exitX ?? 2.35, 3.34, hd - 0.03, PI, () => { (B.box(`satin`, 0xf0f0ec, 0, 0, 0, 0.36, 0.2, 0.04, 0.006), B.box(`em`, 0x1fa85a, 0, 0, 0.022, 0.3, 0.14, 0.004, 0)); for (let [x, w] of [[-0.09, 0.012], [-0.03, 0.012], [0.035, 0.012], [0.09, 0.012]]) B.box(`em`, 0xe8fff0, x, 0, 0.026, w, 0.08, 0.002, 0); });
      this.switchBox(1.95, hd - 0.02, PI);
    }
    switchBox(x, z, ry) { this.B.at(x, G0 + 1.15, z, ry, () => { (this.B.box(`satin`, 0xe8e6de, 0, 0, 0, 0.08, 0.12, 0.012, 0.004), this.B.box(`satin`, 0xf6f5f0, 0, 0, 0.008, 0.026, 0.055, 0.01, 0.003)); }); }
    outlet(x, z, ry, y = 0.35) { this.B.at(x, G0 + y, z, ry, () => { (this.B.box(`satin`, 0xe8e6de, 0, 0, 0, 0.075, 0.115, 0.01, 0.004), this.B.box(`satin`, 0x9a968c, 0, 0.025, 0.005, 0.03, 0.026, 0.004, 0.001), this.B.box(`satin`, 0x9a968c, 0, -0.025, 0.005, 0.03, 0.026, 0.004, 0.001)); }); }

    /* ---- light fixtures ---- */
    troffer(x, z, w = 0.6, d = 1.2, c = 0xfff6e8, i = 1) {
      let B = this.B, y = this.yc;
      B.box(`satin`, 0xf0f0ec, x - w / 2 - 0.004, y - 0.006, z, 0.03, 0.02, d + 0.04, 0.004); B.box(`satin`, 0xf0f0ec, x + w / 2 + 0.004, y - 0.006, z, 0.03, 0.02, d + 0.04, 0.004);
      B.box(`satin`, 0xf0f0ec, x, y - 0.006, z - d / 2 - 0.004, w, 0.02, 0.03, 0.004); B.box(`satin`, 0xf0f0ec, x, y - 0.006, z + d / 2 + 0.004, w, 0.02, 0.03, 0.004);
      // lens: brighter over the tubes than between them
      for (let k = 0; k < 8; k++) { let t = (k + 0.5) / 8, b = 0.78 + 0.22 * Math.abs(Math.sin(t * PI * 2)); B.shade = b * 0.95; B.quad(`em`, c, x - w / 2 + t * w, y - 0.004, z, w / 8, d, { rx: PI / 2 }); }
      B.shade = 1;
      this.light({ t: `a`, x, y, z, hx: w / 2, hz: d / 2, c, i: 1.5 * i * (w * d) / 0.72, s: 0.5, refl: 1, em: 0.95 });
    }
    spotHead(x, y, z, tx, ty, tz, col = 0x17181a, c = 0xfff0dc, i = 1, wide = 0.42, r = 0.045) {
      let B = this.B, dx = tx - x, dy = ty - y, dz = tz - z, l = Math.hypot(dx, dy, dz), d = [dx / l, dy / l, dz / l], ry = Math.atan2(d[0], d[2]), rx = Math.acos(Math.max(-1, Math.min(1, d[1])));
      B.at(x, y - 0.1, z, ry, () => { (B.cyl(`satin`, col, 0, 0, 0, r, r, 0.15, 12), B.cyl(`em`, c, 0, 0.0755, 0, r * 0.78, r * 0.78, 0.002, 12), B.cyl(`chrome`, 0x8a8c90, 0, 0.073, 0, r * 0.97, r * 0.97, 0.008, 12)); }, rx);
      B.cyl(`satin`, col, x, y - 0.035, z, 0.008, 0.008, 0.09, 6);
      this.light({ t: `s`, x: x + d[0] * 0.08, y: y - 0.1 + d[1] * 0.08, z: z + d[2] * 0.08, d, k: [Math.cos(wide * 1.9), Math.cos(wide * 0.3)], c, i: 2.3 * i, s: 0.6, w: 0.1 });
    }
    track(x0, z0, x1, z1, y, n, aim, o = {}) {
      let B = this.B, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, l = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
      B.box(`satin`, o.col ?? 0x17181a, cx, y, cz, 0.035, 0.03, l, 0.004, { ry });
      for (let t of [0.08, 0.92]) B.cyl(`satin`, 0x222326, x0 + (x1 - x0) * t, (y + this.yc) / 2, z0 + (z1 - z0) * t, 0.005, 0.005, this.yc - y, 5);
      for (let i = 0; i < n; i++) { let t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, a = aim(x, z, i); a && this.spotHead(x, y, z, ...a, o.col, o.c, o.i, o.wide); }
    }
    pendant(x, z, y, o = {}) {
      let B = this.B, c = o.c ?? 0xffdca8, col = o.col ?? 0x1c1d1f, r = o.r ?? 0.17, k = o.kind || `dome`;
      (B.cyl(`satin`, 0x18181a, x, (y + this.yc) / 2 + 0.1, z, 0.004, 0.004, this.yc - y - 0.2, 5), B.cyl(`satin`, col, x, this.yc - 0.015, z, 0.055, 0.055, 0.03, 14));
      if (k === `globe`) { (B.sph(`em`, c, x, y, z, r, 16), B.cyl(`chrome`, 0xc8a050, x, y + r, z, r * 0.35, r * 0.4, 0.05, 14)); this.light({ t: `p`, x, y: y - r - 0.06, z, c, i: 0.75 * (o.i ?? 1), s: 0.35, w: 0.25, ns: !0 }); }
      else { let P = k === `cone` ? [[0.03, 0.2], [0.035, 0.12], [r, -0.06]] : [[0.03, 0.2], [0.04, 0.15], [r * 0.55, 0.11], [r * 0.88, 0.03], [r, -0.07]];
        (B.lathe(o.mat || `satin`, col, x, y, z, P.slice().reverse(), 20), B.lathe(`em`, o.inC ?? 0xe8b878, x, y, z, P.map(([a, b]) => [Math.max(0, a - 0.006), b - 0.006]), 20), B.sph(`em`, c, x, y - 0.01, z, 0.04, 10));
        this.light({ t: `a`, x, y: y - 0.05, z, hx: r, hz: r, c, i: 1.35 * (o.i ?? 1), s: 0.35, refl: 1, em: 0.8 }); }
    }
    ledLine(x0, z0, x1, z1, y, c, i = 1) { let B = this.B, l = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      (B.box(`satin`, 0x202226, cx, y + 0.03, cz, 0.07, 0.06, l, 0.006, { ry }), B.box(`em`, c, cx, y - 0.003, cz, 0.052, 0.008, l - 0.02, 0, { ry }));
      for (let t of [0.12, 0.88]) B.cyl(`satin`, 0x2a2b2e, x0 + (x1 - x0) * t, (y + this.yc) / 2 + 0.03, z0 + (z1 - z0) * t, 0.003, 0.003, this.yc - y - 0.05, 4);
      let n = Math.max(1, Math.round(l / 1.4)), hx = Math.abs(x1 - x0) / 2 / n + 0.03, hz = Math.abs(z1 - z0) / 2 / n + 0.03;
      for (let k = 0; k < n; k++) { let t = (k + 0.5) / n; this.R.lights.push({ t: `a`, x: x0 + (x1 - x0) * t, y, z: z0 + (z1 - z0) * t, hx, hz, c: rgb(c), i: (1.1 * i * l) / n / 1.2, s: 0.4 }); }
      this.refl.push([cx, cz, Math.abs(x1 - x0) / 2 + 0.03, Math.abs(z1 - z0) / 2 + 0.03, y, ...rgb(c).map((v) => v * 0.95)]); }
    // open black ceiling: joists, spiral duct with registers, sprinkler run, conduit
    openCeil(duct = 0x8a8e92, joist = 0x141517) {
      let { B, hw, hd, yc } = this, n = Math.round((hd * 2) / 1.5);
      for (let i = 0; i < n; i++) { let z = -hd + ((i + 0.5) * hd * 2) / n; (B.box(`satin`, joist, 0, yc - 0.02, z, hw * 2, 0.02, 0.12, 0.003), B.box(`satin`, joist, 0, yc - 0.2, z, hw * 2, 0.02, 0.12, 0.003), B.box(`satin`, joist, 0, yc - 0.11, z, hw * 2, 0.16, 0.012, 0)); }
      let dx = hw * 0.42, y = yc - 0.46; B.cyl(`steel`, duct, dx, y, 0, 0.17, 0.17, hd * 2 - 0.1, 24, { rx: PI / 2 });
      for (let i = 0; i < hd * 2 / 0.6 - 1; i++) B.cyl(`steel`, duct, dx, y, -hd + 0.5 + i * 0.6, 0.176, 0.176, 0.012, 24, { rx: PI / 2 });
      for (let k of [-0.55, 0, 0.55]) (B.box(`steel`, 0x9a9ea2, dx - 0.16, y - 0.07, k * hd * 1.2, 0.03, 0.12, 0.5, 0.004, { rz: 0.45 }), B.box(`satin`, 0x0c0c0d, dx - 0.176, y - 0.078, k * hd * 1.2, 0.01, 0.08, 0.44, 0, { rz: 0.45 }));
      B.cyl(`satin`, 0x7a1c18, -hw * 0.3, yc - 0.26, 0, 0.02, 0.02, hd * 2 - 0.1, 8, { rx: PI / 2 });
      for (let k of [-0.6, 0, 0.6]) (B.cyl(`satin`, 0x7a1c18, -hw * 0.3, yc - 0.31, k * hd, 0.01, 0.01, 0.08, 6), B.cyl(`chrome`, 0xb8b8b8, -hw * 0.3, yc - 0.355, k * hd, 0.02, 0.012, 0.014, 8));
      (B.cyl(`steel`, 0x7a7e82, hw * 0.1, yc - 0.23, 0, 0.011, 0.011, hd * 2 - 0.1, 6, { rx: PI / 2 }), B.cyl(`steel`, 0x7a7e82, hw * 0.1 + 0.05, yc - 0.23, 0, 0.011, 0.011, hd * 2 - 0.1, 6, { rx: PI / 2 }));
    }
    vent(x, z) { let B = this.B, y = this.yc - 0.008; for (let k = 0; k < 4; k++) { let s = 0.56 - k * 0.13; for (let e of [-1, 1]) (B.box(`satin`, 0xe6e6e0, x + (e * s) / 2, y - k * 0.003, z, 0.035, 0.008, s, 0.002, { rz: e * 0.4 }), B.box(`satin`, 0xe6e6e0, x, y - k * 0.003, z + (e * s) / 2, s, 0.008, 0.035, 0.002, { rx: -e * 0.4 })); } B.box(`satin`, 0x2a2a2a, x, this.yc - 0.002, z, 0.55, 0.003, 0.55, 0); }
    camDome(x, z) { let B = this.B; (B.cyl(`satin`, 0xe8e8e4, x, this.yc - 0.015, z, 0.075, 0.075, 0.03, 16), B.sph(`gloss`, 0x0a0a0c, x, this.yc - 0.03, z, 0.055, 14, { p0: PI / 2 })); }

    /* ---- wall pieces: x,z on the wall, ry facing the room, y from floor ---- */
    frame(kind, n, x, y, z, ry, w, h, col = 0x17171a, mt = `satin`, matte = 0) {
      let B = this.B; B.at(x, G0 + y, z, ry, () => {
        let f = 0.028; for (let s of [-1, 1]) (B.box(mt, col, 0, (s * (h + f)) / 2, 0.012, w + f * 2, f, 0.026, 0.004), B.box(mt, col, (s * (w + f)) / 2, 0, 0.012, f, h, 0.026, 0.004));
        matte && B.quad(`paint`, 0xf0ece2, 0, 0, 0.006, w, h);
        B.quad(`art:` + kind, this.st.artc ?? 0xe6e4de, 0, 0, 0.008, w - matte * 2, h - matte * 2, { uv: acell(n) }); }); }
    neon(t, c, x, y, z, ry, w, sub) {
      let k = `neon:` + this.n++; this.tex[k] = Z.neon(t, `#` + c.toString(16).padStart(6, `0`), sub);
      let B = this.B; B.at(x, G0 + y, z, ry, () => { (B.box(`satin`, 0x101114, 0, 0, 0.004, w * 1.02, w * (sub ? 0.36 : 0.27), 0.008, 0.003), B.quad(k, 0xb8b8b8, 0, 0, 0.05, w, w * 0.3125, { uv: [0, 0, 1, 1] }), B.quad(k, 0x3a3a3a, 0, 0, 0.0125, w * 1.03, w * 0.322, { uv: [0, 0, 1, 1] })); for (let s of [-1, 1]) (B.cyl(`chrome`, 0x9a9a9a, s * w * 0.33, 0.03, 0.025, 0.004, 0.004, 0.05, 5, { rx: PI / 2 })); B.box(`satin`, 0x141416, w * 0.42, -w * 0.13, 0.02, 0.12, 0.06, 0.04, 0.006); });
      let nx = Math.sin(ry), nz = Math.cos(ry); for (let s of [-0.3, 0, 0.3]) this.light({ t: `p`, x: x + nx * 0.22 + nz * s * w, y: G0 + y, z: z + nz * 0.22 - nx * s * w, c, i: 0.1, r: 3.2, s: 0.1, w: 0.3, ns: !0 }); }
    lettering(t, s, col, x, y, z, ry, w, font) { let k = `sign:` + this.n++; this.tex[k] = Z.sign(t, s, `#ffffff`, font); this.B.at(x, G0 + y, z, ry, () => { (this.B.quad(k, 0x000000, 0.012, -0.012, 0.003, w, w / 4, { uv: [0, 0, 1, 1] }), this.B.quad(k, col, 0, 0, 0.006, w, w / 4, { uv: [0, 0, 1, 1], sx: 4 })); }); }
    // framed looking glass
    mirror(x, y, z, ry, w, h, col = 0x1a1a1c, mt = `satin`, f = 0.05, bulbs = 0) {
      let B = this.B; B.at(x, G0 + y, z, ry, () => {
        for (let s of [-1, 1]) (B.box(mt, col, 0, (s * (h + f)) / 2, 0.02, w + f * 2, f, 0.04, 0.008), B.box(mt, col, (s * (w + f)) / 2, 0, 0.02, f, h, 0.04, 0.008));
        B.quad(`mirror`, 0xd8dee0, 0, 0, 0.014, w, h, { sx: 3, sy: 3 }); B.box(`mirror`, 0xb8c0c4, 0, 0, 0.012, w - 0.004, h - 0.004, 0.002, 0);
        if (bulbs) for (let s of [-1, 1]) for (let i = 0; i < bulbs; i++) { let by = (i / (bulbs - 1) - 0.5) * (h - 0.06); (B.cyl(`chrome`, 0xd8c090, (s * (w + f)) / 2, by, 0.045, 0.02, 0.022, 0.014, 12, { rx: PI / 2 }), B.sph(`em`, 0xffdfae, (s * (w + f)) / 2, by, 0.074, 0.03, 10)); }
      });
      if (bulbs) { let nx = Math.sin(ry), nz = Math.cos(ry); for (let s of [-1, 1]) this.light({ t: `p`, x: x + nx * 0.16 + (nz * s * w) / 2, y: G0 + y, z: z + nz * 0.16 - (nx * s * w) / 2, c: 0xffd9a0, i: 0.3, r: 4.5, s: 0.18, w: 0.3, ns: !0 }); } }
    clock(x, y, z, ry, r = 0.16, col = 0x141416) { let B = this.B; B.at(x, G0 + y, z, ry, () => { (B.cyl(`satin`, col, 0, 0, 0.018, r, r, 0.036, 28, { rx: PI / 2 }), B.cyl(`paint`, 0xf4f1e8, 0, 0, 0.037, r * 0.88, r * 0.88, 0.003, 28, { rx: PI / 2 })); for (let i = 0; i < 12; i++) { let a = (i / 12) * PI * 2; B.box(`satin`, 0x141416, Math.sin(a) * r * 0.74, Math.cos(a) * r * 0.74, 0.04, 0.006, r * 0.14, 0.002, 0, { rz: -a }); } (B.box(`satin`, 0x141416, r * 0.16, r * 0.12, 0.042, 0.01, r * 0.44, 0.002, 0, { rz: -0.9 }), B.box(`satin`, 0x141416, -r * 0.1, r * 0.28, 0.043, 0.007, r * 0.66, 0.002, 0, { rz: 0.35 })); }); }
    tv(kind, x, y, z, ry, w = 1.2, tilt = 0) { let B = this.B, h = w * 0.56; B.at(x, G0 + y, z, ry, () => { (B.box(`satin`, 0x0c0c0e, 0, 0, 0.03, w + 0.03, h + 0.03, 0.045, 0.008), B.quad(`scr:` + kind, 0xc8c8c8, 0, 0, 0.0535, w, h, { uv: [0, 0, 1, 1] }), B.box(`satin`, 0x222326, 0, 0, -0.01, 0.3, 0.3, 0.05, 0.005)); }, tilt); this.light({ t: `p`, x: x + Math.sin(ry) * 0.5, y: G0 + y, z: z + Math.cos(ry) * 0.5, c: kind === `tv` ? 0x8ae0a0 : 0xa8c8ff, i: 0.1, r: 3.5, w: 0.2, ns: !0 }); }
  }
  let L3 = class { constructor(x = 0, y = 0, z = 0) { ((this.x = x), (this.y = y), (this.z = z)); } };
  Z.Room = Room;
})(z6i);
/* props */
(function (Z) {
  const { cell, acell, h2, rgb } = Z, PI = Math.PI, G0 = 0.25, P = Z.Room.prototype;
  Object.assign(P, {
    /* everything below: (x,z) on the floor, ry = facing; local +z is the front */
    can(x, y, z, id, r = 0.033, h = 0.122, ry = 0) { let B = this.B; B.at(x, y, z, ry, () => { (B.lathe(`atl`, 0xffffff, 0, h / 2, 0, [[r, -h / 2], [r, h / 2]], 5, { a0: -PI / 2, arc: PI, uv: cell(id % 8, 1) }), B.quad(`steel`, 0xc8ccd0, 0, h + 0.001, 0, r * 1.7, r * 1.7, { rx: -PI / 2 })); }); },
    bottle(x, y, z, o) { let { r = 0.036, h = 0.29, c = 0x5a2a10, id = 0, k = 0, cap = 0x1a1a1a } = o, B = this.B; B.at(x, y, z, o.ry || 0, () => {
      let a = { a0: -PI / 2, arc: PI, crease: 0.3 }, sh = k === 1 ? 0.52 : k === 2 ? 0.7 : 0.62;
      (B.lathe(`gloss`, c, 0, 0, 0, [[r, 0.002], [r, h * sh], [r * 0.38, h * (sh + 0.16)], [r * 0.34, h * 0.9]], 6, a), B.lathe(`satin`, cap, 0, 0, 0, [[r * 0.4, h * 0.88], [r * 0.4, h], [0, h]], 6, a),
        B.lathe(`atl`, 0xffffff, 0, h * sh * 0.5, 0, [[r + 0.0012, -h * sh * 0.32], [r + 0.0012, h * sh * 0.32]], 5, { a0: -1.15, arc: 2.3, uv: cell(id % 8, 2) })); }); },
    pet(x, y, z, id, c) { let B = this.B; B.at(x, y, z, 0, () => { let a = { a0: -PI / 2, arc: PI, crease: 0.2 }; (B.lathe(`gloss`, c, 0, 0, 0, [[0.03, 0], [0.034, 0.02], [0.034, 0.15], [0.014, 0.2], [0.013, 0.215]], 5, a), B.lathe(`atl`, 0xffffff, 0, 0.1, 0, [[0.0352, -0.032], [0.0352, 0.032]], 5, { a0: -PI / 2, arc: PI, uv: cell(id % 8, 1) }), B.cyl(`satin`, [0xffffff, 0xc81c1c, 0x1c5ab8][id % 3], 0, 0.222, 0, 0.015, 0.015, 0.018, 6)); }); },
    bag(x, y, z, id, s = 1, ry = 0, rx = -0.12) { let B = this.B; B.pad(`atl`, 0xffffff, 0, -99, 0, 0.01, 0.01, 0.01, 0, { n: 1 }); // reserve
      let k = B.bk(`atl`), uv = cell(id % 8, 0), n = 4, w = 0.17 * s, h = 0.23 * s; B.at(x, y + h / 2, z, ry, () => { let base = k.p.length / 3; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { let a = i / n, b = j / n, X = a * 2 - 1, Y = b * 2 - 1, D = 0.036 * s * (1 - X * X) * Math.pow(1 - Y * Y, 0.7), nx = 0.7 * X * (1 - Y * Y), ny = 0.6 * Y * (1 - X * X), l = Math.hypot(nx, ny, 1); B.v(k, (X * w * (1 - 0.05 * (1 - Y * Y))) / 2, (Y * h) / 2, D, nx / l, ny / l, 1 / l, uv[0] + (uv[2] - uv[0]) * a, uv[1] + (uv[3] - uv[1]) * b, [1, 1, 1]); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let q = base + j * (n + 1) + i; k.i.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); } }, rx); },
    pack(x, y, z, w, h, d, i, j, ry = 0) { this.B.box(`atl`, 0xffffff, x, y + h / 2, z, w, h, d, 0.0025, { uv: cell(i % 8, j), ry }); },
    // facings of mixed stock along a shelf; local x from -w/2 .. w/2
    stock(kind, w, y, z, seed, H = 0.34) {
      let x = -w / 2, n = 0;
      while (x < w / 2 - 0.05) {
        let r = h2(seed, n++ * 1.7), id = Math.floor(r * 8), k = 1 + Math.floor(h2(seed + 3, n) * 3), lean = (q) => (h2(seed + q, n) - 0.5) * 0.1;
        for (let i = 0; i < k && x < w / 2 - 0.05; i++) {
          if (h2(seed + 9, n * 7 + i) < 0.05) { x += 0.08; continue; }
          if (kind === `cans`) { let s = h2(seed, n + 5) > 0.72 ? 1.25 : 1; (this.can(x + 0.036, y, z, id, 0.032, 0.115 * s), this.can(x + 0.036, y + 0.115 * s, z - 0.004, id, 0.032, 0.115 * s), (x += 0.071)); }
          else if (kind === `pet`) { (this.pet(x + 0.038, y, z, id, [0xc8501c, 0x2a1008, 0x3a8a2a, 0x2a62c0, 0xe0a020, 0x8a1c50, 0xb8d8e8, 0x5a2a8a][id]), (x += 0.077)); }
          else if (kind === `beer`) { (this.bottle(x + 0.034, y, z, { r: 0.031, h: 0.23, c: [0x3a1c08, 0x1c4a1c, 0x4a2a08][id % 3], id: (id * 3) % 8, k: 2, cap: [0xc8a24a, 0xb01c1c, 0xd8d8d8][id % 3] }), (x += 0.067)); }
          else if (kind === `wine`) { (this.bottle(x + 0.042, y, z, { r: 0.037, h: 0.3, c: [0x0c1a0c, 0x1a0808, 0x4a5a20, 0x0a0a0c][id % 4], id, k: 2, cap: [0x5a0c22, 0xc8a24a, 0x16181a][id % 3] }), (x += 0.083)); }
          else if (kind === `spirits`) { let q = id % 5, W = [0.042, 0.05, 0.038, 0.046, 0.055][q]; (this.bottle(x + W, y, z, { r: W * 0.92, h: [0.29, 0.25, 0.32, 0.27, 0.23][q], c: [0x7a3208, 0x9fb4bc, 0x1c0c06, 0xa8641c, 0x3a5a48, 0x6a1c0c, 0xb0bcc0, 0x8a4a10][id], id, k: q === 1 || q === 4 ? 1 : 0, cap: [0x141414, 0xc8a24a, 0x8a1414, 0xb8b8b8][id % 4] }), (x += W * 2 + 0.008)); }
          else if (kind === `chips`) { (this.bag(x + 0.088, y, z, id, Math.min(1, H / 0.25), lean(1)), (x += 0.178)); }
          else if (kind === `box`) { let W = 0.13 + (id % 3) * 0.03, h = Math.min(H, 0.2 + (id % 4) * 0.025); (this.pack(x + W / 2, y, z - 0.02, W, h, 0.06, id, 3, lean(1) * 0.4), (x += W + 0.008)); }
          else if (kind === `candy`) { (this.pack(x + 0.05, y, z, 0.095, 0.045, 0.12, id, 4), this.pack(x + 0.05, y + 0.046, z - 0.01, 0.095, 0.045, 0.12, id, 4), (x += 0.103)); }
          else if (kind === `med`) { if (id % 3 === 0) { (this.B.cyl(`satin`, [0xd8742a, 0xf0f0ee, 0x3a7ac0][k % 3], x + 0.028, y + 0.045, z, 0.026, 0.026, 0.09, 10), this.B.cyl(`satin`, 0xf6f6f4, x + 0.028, y + 0.1, z, 0.027, 0.027, 0.02, 10), this.B.lathe(`atl`, 0xffffff, x + 0.028, y + 0.045, z, [[0.0265, -0.03], [0.0265, 0.03]], 5, { a0: -1.3, arc: 2.6, uv: cell(id, 5) }), (x += 0.06)); } else { (this.pack(x + 0.055, y, z, 0.105, 0.07 + (id % 3) * 0.025, 0.06, id, 5), (x += 0.112)); } }
          else if (kind === `ammo`) { let s = 1 + (n % 3); for (let q = 0; q < s; q++) this.pack(x + 0.065, y + q * 0.062, z, 0.125, 0.06, 0.1, 3 + (id % 4), 6, lean(q) * 0.3); x += 0.135; }
          else if (kind === `shoe`) { (this.pack(x + 0.17, y, z, 0.33, 0.12, 0.2, id % 3, 6), this.pack(x + 0.17, y + 0.122, z, 0.33, 0.12, 0.2, (id + i) % 3, 6, lean(2) * 0.3), (x += 0.345)); }
          else if (kind === `bottles`) { let W = 0.026 + (id % 3) * 0.005, c = [0x2f6fb0, 0xb02a2a, 0x3a9a5a, 0xd8c48a, 0xe8e6e0, 0x161618, 0x8a4ab0, 0xe07a2a][id], h = 0.12 + (id % 4) * 0.025; (this.B.cyl(`gloss`, c, x + W, y + h / 2, z, W * 0.94, W, h, 12, { b: 0.006 }), this.B.cyl(`satin`, id & 1 ? 0x101012 : 0xf0f0ec, x + W, y + h + 0.014, z, W * 0.45, W * 0.5, 0.03, 10), this.B.lathe(`atl`, 0xffffff, x + W, y + h * 0.48, z, [[W + 0.0008, -h * 0.26], [W + 0.0008, h * 0.26]], 5, { a0: -1.2, arc: 2.4, uv: cell(id, 5) }), (x += W * 2 + 0.012)); }
          else x += 0.2;
        }
      }
    },
    tag(w, y, z, seed, c = 0xf4f0e4) { let B = this.B; B.box(`satin`, c, 0, y, z, w, 0.028, 0.004, 0); for (let x = -w / 2 + 0.08, i = 0; x < w / 2 - 0.04; x += 0.17 + h2(seed, i++) * 0.1) (B.quad(`paint`, h2(seed, i + 4) > 0.75 ? 0xf0c81c : 0xffffff, x, y, z + 0.0035, 0.05, 0.024), B.quad(`paint`, 0x26282a, x - 0.006, y, z + 0.0042, 0.026, 0.008)); },
    pos(x, y, z, ry, c = 0x1a1b1e) { let B = this.B; B.at(x, y, z, ry, () => {
      (B.box(`satin`, 0x26272a, 0, 0.045, -0.02, 0.38, 0.09, 0.36, 0.008), B.box(`satin`, 0x0e0e10, 0, 0.045, 0.161, 0.36, 0.06, 0.004, 0.001), B.box(`chrome`, 0x9a9a9a, 0, 0.045, 0.165, 0.03, 0.02, 0.006, 0.002));
      (B.box(`satin`, c, 0, 0.12, -0.03, 0.2, 0.05, 0.16, 0.014), B.box(`satin`, c, 0, 0.18, -0.05, 0.07, 0.12, 0.04, 0.01));
      B.at(0, 0.265, -0.02, 0, () => { (B.box(`satin`, c, 0, 0, 0, 0.35, 0.225, 0.022, 0.008), B.quad(`scr:pos`, 0xb8bcc0, 0, 0.004, 0.0118, 0.325, 0.195, { uv: [0, 0, 1, 1] })); }, -0.42);
      B.at(0, 0.24, -0.085, PI, () => (B.box(`satin`, c, 0, 0, 0, 0.2, 0.09, 0.02, 0.006), B.quad(`em`, 0x3a8a78, 0, 0, 0.0108, 0.17, 0.05)), -0.1);
      B.at(-0.3, 0, 0.03, 0.2, () => { (B.box(`satin`, 0x2c2d30, 0, 0.065, 0, 0.14, 0.13, 0.18, 0.012), B.box(`paint`, 0xfaf8f0, 0, 0.145, 0.035, 0.075, 0.06, 0.002, 0, { rx: -0.35 })); });
      B.at(0.29, 0.02, 0.06, -0.25, () => { (B.box(`satin`, 0x17181a, 0, 0.03, 0, 0.085, 0.035, 0.17, 0.008), B.quad(`em`, 0x8ab0c8, 0, 0.049, -0.045, 0.062, 0.045, { rx: -PI / 2 })); for (let i = 0; i < 12; i++) B.box(`satin`, 0xd8d8d4, -0.02 + (i % 3) * 0.02, 0.05, 0.005 + Math.floor(i / 3) * 0.018, 0.014, 0.004, 0.011, 0.001); }, 0.22);
    }); },
    // service counter: customers on +z
    counter(x, z, len, o = {}) {
      let B = this.B, d = 0.92, h = 1.08, f = o.front || `panel`, col = o.col ?? 0x3a2a20, mt = o.mt || `wood`, top = o.top ?? 0x26262a, tm = o.tm || `stone`, L = len + 0.62;
      this.blk(x, z, L, d, h); this.sh(x, z, L + 0.7, d + 0.7);
      B.at(x, G0, z, 0, () => {
        (B.box(`satin`, 0x141416, 0, 0.05, 0, L - 0.08, 0.1, d - 0.1, 0.004), B.box(mt, col, 0, h / 2 + 0.05, 0, L, h - 0.1, d, 0.008));
        (B.box(tm, top, 0, h + 0.022, 0.01, L + 0.08, 0.044, d + 0.12, 0.012), B.box(`steel`, o.edge ?? 0xb8a070, 0, h - 0.012, d / 2 + 0.006, L + 0.01, 0.018, 0.014, 0.003));
        let n = Math.round(L / 0.62), w = L / n;
        if (f === `panel`) for (let i = 0; i < n; i++) { let X = -L / 2 + (i + 0.5) * w; for (let s of [-1, 1]) (B.box(mt, col, X + (s * (w - 0.075)) / 2, 0.56, d / 2 + 0.011, 0.075, 0.84, 0.022, 0.005, { g: 1 }), B.box(mt, col, X, 0.56 + s * 0.385, d / 2 + 0.011, w - 0.15, 0.07, 0.022, 0.005)); B.box(mt, o.in ?? col, X, 0.56, d / 2 + 0.006, w - 0.22, 0.62, 0.012, 0.01, { g: 1 }); }
        else if (f === `slat`) for (let i = 0, k = Math.round(L / 0.062); i < k; i++) B.box(mt, col, -L / 2 + ((i + 0.5) * L) / k, 0.57, d / 2 + 0.014, 0.038, 0.9, 0.028, 0.008, { g: 1 });
        else if (f === `tile`) { for (let j = 0; j < 9; j++) for (let i = 0, k = Math.round(L / 0.2); i <= k; i++) { let q = L / k, a = Math.max(-L / 2, -L / 2 + (i - (j & 1 ? 0.5 : 0)) * q), b = Math.min(L / 2, -L / 2 + (i + (j & 1 ? 0.5 : 1)) * q); B.shade = 0.9 + h2(i, j) * 0.2; b - a > 0.02 && B.box(`gloss`, o.tile ?? 0xece6da, (a + b) / 2, 0.17 + j * 0.099, d / 2 + 0.005, b - a - 0.005, 0.094, 0.012, 0.004); } B.shade = 1; }
        else if (f === `metal`) for (let i = 0; i < n; i++) (B.box(`steel`, o.plate ?? 0x5a5e62, -L / 2 + (i + 0.5) * w, 0.57, d / 2 + 0.008, w - 0.012, 0.88, 0.016, 0.003), [-1, 1].forEach((s) => [-1, 1].forEach((t) => B.sph(`steel`, 0x9a9ea2, -L / 2 + (i + 0.5) * w + s * (w / 2 - 0.045), 0.57 + t * 0.4, d / 2 + 0.017, 0.009, 6))));
        // staff side: shelves and clutter
        for (let i = 0; i < n; i++) { let X = -L / 2 + (i + 0.5) * w; (B.box(`satin`, 0x0e0e10, X, 0.58, -d / 2 - 0.004, w - 0.06, 0.82, 0.01, 0), B.box(mt, col, X, 0.6, -d / 2 - 0.006, w - 0.06, 0.02, 0.012, 0), B.box(`paint`, [0xb89468, 0x2a4a6a, 0xd8d0c0][i % 3], X - 0.05, 0.72, -d / 2 - 0.006, w * 0.5, 0.2, 0.014, 0.003)); }
        // kick light
        o.kick && B.box(`em`, o.kick, 0, 0.1, d / 2 - 0.03, L - 0.12, 0.008, 0.012, 0);
      });
      o.pos !== 0 && this.pos(x + (o.pos ?? -len * 0.25), G0 + h + 0.044, z, PI);
      o.pos !== 0 && this.sh(x + (o.pos ?? -len * 0.25), z, 0.8, 0.6, 0.5, 0, h + 0.047);
      return G0 + h + 0.045;
    },
    // glass-top display case sitting in the front of a counter run
    caseTop(x, y, z, w, f) { let B = this.B; B.at(x, y, z, 0, () => { (B.box(`satin`, 0x0f1012, 0, 0.012, 0, w, 0.024, 0.5, 0.003), B.box(`fabric`, 0x26262b, 0, 0.028, 0, w - 0.03, 0.01, 0.46, 0.002)); f && f(B); for (let s of [-1, 1]) (B.box(`glass`, 0xcfe4e4, (s * w) / 2, 0.15, 0, 0.006, 0.27, 0.5, 0), [-1, 1].forEach((t) => B.box(`steel`, 0xa8a8a8, (s * w) / 2, 0.15, t * 0.25, 0.012, 0.28, 0.012, 0.002))); (B.box(`glass`, 0xcfe4e4, 0, 0.15, 0.25, w, 0.27, 0.006, 0), B.box(`glass`, 0xcfe4e4, 0, 0.288, 0, w, 0.008, 0.5, 0)); [-1, 1].forEach((t) => B.box(`steel`, 0xa8a8a8, 0, 0.288, t * 0.25, w, 0.012, 0.012, 0.002)); }); },
    // upright glass-door cooler
    cooler(x, z, ry, w, o = {}) {
      let B = this.B, d = o.d ?? 0.74, h = 2.12, n = o.doors ?? 3, q = w / n, fr = o.col ?? 0x1c1d20, lc = o.c ?? 0xeef6ff, seed = Math.abs(x * 7 + z * 3) + 1;
      this.blk(x, z, w, d, h, 0, ry); this.sh(x + Math.sin(ry) * 0.1, z + Math.cos(ry) * 0.1, ...(Math.abs(Math.sin(ry)) > 0.7 ? [d + 0.6, w + 0.4] : [w + 0.4, d + 0.6]));
      this.at(x, z, ry, () => {
        for (let s of [-1, 1]) B.box(`satin`, fr, (s * (w - 0.04)) / 2, h / 2, 0, 0.04, h, d, 0.006);
        (B.box(`satin`, fr, 0, h - 0.13, 0, w - 0.08, 0.26, d, 0.006), B.box(`satin`, 0x101113, 0, 0.08, 0, w - 0.08, 0.16, d - 0.03, 0.004), B.box(`satin`, 0xe4e8ea, 0, 1, -d / 2 + 0.02, w - 0.08, 1.75, 0.03, 0));
        for (let i = 0; i < 9; i++) B.box(`satin`, 0x2c2d30, 0, 0.03 + i * 0.013, d / 2 - 0.013, w - 0.14, 0.005, 0.01, 0);
        // header sign
        (B.box(`em`, o.hc ?? 0x9ac4d8, 0, h - 0.13, d / 2 + 0.002, w - 0.1, 0.18, 0.006, 0));
        let k = `sign:` + this.n++; this.tex[k] = Z.sign(o.t || `ICE COLD`, ``, `#ffffff`); B.quad(k, o.tc ?? 0x0c2a4a, 0, h - 0.13, d / 2 + 0.008, 0.62, 0.155, { uv: [0, 0, 1, 1] });
        for (let j = 0; j < 5; j++) { let y = 0.2 + j * 0.335; (B.box(`steel`, 0xd0d4d6, 0, y - 0.008, -0.02, w - 0.09, 0.012, d - 0.16, 0), B.at(0, 0, 0, 0, () => this.tag(w - 0.1, y - 0.012, d / 2 - 0.095, seed + j)), this.stock((o.kinds || [`pet`, `pet`, `cans`, `cans`, `pet`])[j], w - 0.12, y, d / 2 - 0.145, seed + j * 5)); }
        for (let i = 0; i < n; i++) { let X = -w / 2 + (i + 0.5) * q, y = 1.02, H = 1.68, W = q - 0.03; for (let s of [-1, 1]) (B.box(`satin`, fr, X + (s * (W - 0.035)) / 2, y, d / 2 + 0.014, 0.035, H, 0.03, 0.005), B.box(`satin`, fr, X, y + (s * (H - 0.035)) / 2, d / 2 + 0.014, W, 0.035, 0.03, 0.005));
          (B.quad(`glass`, 0xd8ecf0, X, y, d / 2 + 0.018, W - 0.06, H - 0.06), B.cyl(`chrome`, 0xc8ccd0, X + (i & 1 ? -1 : 1) * (W / 2 - 0.05), y + 0.05, d / 2 + 0.06, 0.009, 0.009, 0.42, 8), B.box(`em`, lc, X - W / 2 + 0.012, y, d / 2 - 0.035, 0.012, H - 0.1, 0.012, 0)); }
      });
      let nx = Math.sin(ry), nz = Math.cos(ry), ang = [Math.cos(ry), -Math.sin(ry)];
      for (let i = 0; i < n; i++) for (let y of [0.55, 1.35]) { let X = -w / 2 + (i + 0.5) * q; this.light({ t: `p`, x: x + ang[0] * X + nx * (d / 2 - 0.04), y: G0 + y, z: z + ang[1] * X + nz * (d / 2 - 0.04), c: lc, i: 0.12 * (o.i ?? 1), r: 1.6, s: 0.05, w: 0.35, ns: !0 }); this.light({ t: `p`, x: x + ang[0] * X + nx * (d / 2 + 0.25), y: G0 + y, z: z + ang[1] * X + nz * (d / 2 + 0.25), c: lc, i: 0.09 * (o.i ?? 1), r: 2.6, s: 0.12, w: 0.2, ns: !0 }); }
    },
    // double sided gondola running along z
    gondola(x, z, len, o = {}) {
      let B = this.B, w = 1.0, H = 1.52, K = o.kinds || [[`box`, `box`, `chips`, `chips`], [`candy`, `box`, `chips`, `box`]]; this.blk(x, z, w * 0.5, len, H); this.blk(x, z, w, len, 0.4); this.sh(x, z, w + 0.7, len + 0.8);
      this.at(x, z, 0, () => {
        (B.box(`satin`, 0x2a2b2e, 0, 0.06, 0, w, 0.12, len, 0.006), B.box(`satin`, o.back ?? 0xe6e0d2, 0, H / 2 + 0.08, 0, 0.05, H - 0.1, len, 0.004), B.box(`satin`, 0xcfc9ba, 0, H + 0.015, 0, 0.09, 0.03, len + 0.02, 0.006));
        for (let e = 0; e < 2; e++) B.at(0, 0, 0, e ? PI / 2 : -PI / 2, () => { for (let j = 0; j < 4; j++) { let y = [0.14, 0.5, 0.86, 1.2][j], D = [0.46, 0.4, 0.34, 0.28][j]; (B.box(`satin`, 0xe2dccc, 0, y, D / 2 + 0.02, len - 0.02, 0.022, D, 0.004), this.tag(len - 0.02, y + 0.002, D + 0.022, x + j + e * 9, 0xd8542a), this.stock(K[e][j], len - 0.1, y + 0.012, D - 0.06, Math.abs(x) * 3 + j * 7 + e * 31, 0.28)); } });
        // end caps
        for (let s of [-1, 1]) B.at(0, 0, (s * len) / 2, s > 0 ? 0 : PI, () => { B.box(`satin`, o.back ?? 0xe6e0d2, 0, H / 2 + 0.05, 0.02, 0.86, H, 0.03, 0.004); for (let j = 0; j < 4; j++) { let y = [0.14, 0.5, 0.86, 1.2][j]; (B.box(`satin`, 0xe2dccc, 0, y, 0.17, 0.84, 0.02, 0.28, 0.004), this.tag(0.84, y, 0.312, j + s, 0xd8542a), this.stock([`pet`, `cans`, `chips`, `candy`][(j + (s > 0 ? 0 : 2)) % 4], 0.8, y + 0.011, 0.24, x + j * 3 + s, 0.28)); } B.box(`paint`, 0xf0c81c, 0, H + 0.16, 0.02, 0.8, 0.22, 0.012, 0.004); let k = `sign:` + this.n++; this.tex[k] = Z.sign(s > 0 ? `2 FOR $4` : `SNACK RUN`, ``, `#ffffff`); B.quad(k, 0x9a1c14, 0, H + 0.16, 0.028, 0.72, 0.18, { uv: [0, 0, 1, 1] }); });
      });
    },
    // wall shelving; local +z is the room
    shelves(x, z, ry, w, ys, d, kinds, o = {}) {
      let B = this.B; this.at(x, z, ry, () => {
        o.back !== void 0 && B.box(o.bm || `satin`, o.back, 0, (ys[0] + ys[ys.length - 1]) / 2 + 0.2, 0.01, w, ys[ys.length - 1] - ys[0] + 0.62, 0.02, 0.003);
        ys.forEach((y, j) => { B.box(o.mt || `wood`, o.col ?? 0x3a2618, 0, y - 0.018, d / 2, w, 0.036, d, 0.005); o.led && (B.box(`em`, o.led, 0, y - 0.039, d - 0.02, w - 0.04, 0.006, 0.012, 0)); kinds[j % kinds.length] && this.stock(kinds[j % kinds.length], w - 0.08, y, d - 0.08, x * 3 + z + j * 11, 0.3); });
        if (o.sides) for (let s of [-1, 1]) B.box(o.mt || `wood`, o.col ?? 0x3a2618, s * (w / 2 + 0.015), (ys[0] + ys[ys.length - 1]) / 2 + 0.2, d / 2, 0.035, ys[ys.length - 1] - ys[0] + 0.62, d + 0.01, 0.005, { g: 1 });
      });
      if (o.led) { let nx = Math.sin(ry), nz = Math.cos(ry), n = Math.max(1, Math.round(w / 0.9)); for (let y of ys) for (let i = 0; i < n; i++) { let X = -w / 2 + ((i + 0.5) * w) / n; this.light({ t: `p`, x: x + Math.cos(ry) * X + nx * (d - 0.02), y: G0 + y - 0.06, z: z - Math.sin(ry) * X + nz * (d - 0.02), c: o.led, i: o.li ?? 0.09, r: 1.5, s: 0.05, w: 0.4, ns: !0 }); } }
    },
    stool(x, z, h, c, mt = `leather`, base = 0xc4c8cc) { let B = this.B; this.sh(x, z, 0.62, 0.62); this.at(x, z, 0, () => { (B.lathe(`chrome`, base, 0, 0, 0, [[0.21, 0], [0.21, 0.012], [0.17, 0.028], [0.04, 0.045], [0.026, 0.07], [0.026, h - 0.08]], 20), B.cyl(`chrome`, base, 0, h - 0.07, 0, 0.09, 0.05, 0.03, 16)); B.lathe(mt, c, 0, h - 0.055, 0, [[0.165, 0], [0.185, 0.02], [0.185, 0.05], [0.16, 0.075], [0.08, 0.084], [0, 0.086]], 22, { crease: 0.2 }); B.lathe(`chrome`, base, 0, h - 0.045, 0, [[0.187, 0], [0.19, 0.008], [0.187, 0.016]], 22); h > 0.6 && B.tube(`chrome`, base, Array.from({ length: 21 }, (_, i) => [Math.cos((i / 20) * 2 * PI) * 0.17, 0.26, Math.sin((i / 20) * 2 * PI) * 0.17]), 0.009, 6); }); },
    // waiting bench / banquette (long axis local x)
    bench(x, z, ry, len, c, o = {}) { let B = this.B, n = Math.max(2, Math.round(len / 0.62)), w = len / n; this.blk(x, z, len, 0.62, 0.5, 0, ry); let v = Math.abs(Math.sin(ry)) > 0.7; this.sh(x, z, v ? 1.1 : len + 0.5, v ? len + 0.5 : 1.1); this.at(x, z, ry, () => { (B.box(`chrome`, 0xb8bcc0, 0, 0.3, 0.02, len - 0.1, 0.035, 0.05, 0.006)); for (let s of [-1, 1]) (B.box(`chrome`, 0xb8bcc0, s * (len / 2 - 0.25), 0.15, 0.02, 0.05, 0.3, 0.05, 0.006), B.box(`chrome`, 0xb8bcc0, s * (len / 2 - 0.25), 0.012, 0.02, 0.07, 0.02, 0.56, 0.006)); for (let i = 0; i < n; i++) { let X = -len / 2 + (i + 0.5) * w; (B.pad(`leather`, c, X, 0.39, 0.03, w - 0.012, 0.13, 0.56, 0.045), B.pad(`leather`, c, X, 0.68, -0.24, w - 0.012, 0.44, 0.11, 0.045, { rx: -0.12 })); } if (o.arms) for (let s of [-1, 1]) B.box(`chrome`, 0xb8bcc0, s * (len / 2 + 0.03), 0.45, 0, 0.03, 0.34, 0.5, 0.006); }); },
    plant(x, z, s = 1, pot = 0xe8e2d4) { let B = this.B; this.sh(x, z, 0.75 * s, 0.75 * s); this.at(x, z, 0, () => { (B.lathe(`paint`, pot, 0, 0, 0, [[0.12, 0], [0.17, 0.3], [0.18, 0.32], [0.165, 0.32], [0.155, 0.27], [0, 0.27]].map((q) => [q[0] * s, q[1] * s]), 20)); let n = 17; for (let i = 0; i < n; i++) { let a = i * 2.4, t = i / n, l = (0.85 - t * 0.25) * s, lean = 0.18 + t * 0.75, P = [], k = B.bk(`satin`), c = rgb([0x2f5a2c, 0x3d6e34, 0x274c28][i % 3]), base = k.p.length / 3; for (let j = 0; j <= 6; j++) { let q = j / 6, r = Math.sin(q * lean) * l * (0.7 + q * 0.3), y = 0.28 * s + Math.cos(q * lean * 1.25) * l * q * 0.95, w = Math.sin(Math.min(1, q * 1.08) * PI * 0.92 + 0.12) * 0.045 * s; for (let e of [-1, 1]) B.v(k, Math.cos(a) * r - Math.sin(a) * w * e, y - Math.abs(e) * 0.004, Math.sin(a) * r + Math.cos(a) * w * e, -Math.cos(a) * lean * q * 0.6 - Math.sin(a) * e * 0.25, 0.85, -Math.sin(a) * lean * q * 0.6 + Math.cos(a) * e * 0.25, 0, 0, c); } for (let j = 0; j < 6; j++) { let q = base + j * 2; k.i.push(q, q + 1, q + 3, q, q + 3, q + 2, q, q + 3, q + 1, q, q + 2, q + 3); } } }); },
    bin(x, z, c = 0x2a2b2e) { let B = this.B; this.sh(x, z, 0.6, 0.6); this.at(x, z, 0, () => { (B.lathe(`satin`, c, 0, 0, 0, [[0.15, 0], [0.18, 0.5]], 18), B.lathe(`satin`, 0x121214, 0, 0.5, 0, [[0.19, 0], [0.19, 0.03], [0.17, 0.05], [0.1, 0.05]], 18), B.cyl(`satin`, 0x060606, 0, 0.51, 0, 0.1, 0.1, 0.01, 14)); }); },
    boxes(x, z, ry, n = 3, seed = 1) { let B = this.B; this.sh(x, z, 0.9, 0.8); this.at(x, z, ry, () => { let y = 0; for (let i = 0; i < n; i++) { let w = 0.5 - i * 0.05, h = 0.3 - (i % 2) * 0.05; (B.box(`paint`, [0xb08a5c, 0xa47c4e, 0xbc9668][i % 3], (h2(seed, i) - 0.5) * 0.08, y + h / 2, 0, w, h, 0.4, 0.004, { ry: (h2(seed, i + 3) - 0.5) * 0.3 }), B.box(`satin`, 0xc8b078, (h2(seed, i) - 0.5) * 0.08, y + h / 2 + 0.001, 0, 0.05, h + 0.002, 0.402, 0.002, { ry: (h2(seed, i + 3) - 0.5) * 0.3 })); y += h; } }); },

    /* ---- barber ---- */
    barberChair(x, z, ry, c, o = {}) {
      let B = this.B, m = o.metal ?? 0xd0d4d8, t = o.trim ?? c; this.sh(x, z, 1.2, 1.1); this.blk(x, z, 0.62, 0.62, 0.5, 0.34);
      this.at(x, z, ry, () => { // sitter faces +z
        (B.lathe(`chrome`, m, 0, 0, 0, [[0.36, 0], [0.365, 0.012], [0.34, 0.035], [0.2, 0.052], [0.1, 0.075], [0.075, 0.1], [0.075, 0.26], [0.095, 0.27], [0.095, 0.3]], 36), B.box(`satin`, 0x141416, 0, 0.315, 0, 0.42, 0.035, 0.42, 0.01));
        (B.pad(`leather`, c, 0, 0.4, 0.01, 0.52, 0.14, 0.54, 0.05), B.tube(`gloss`, t, [[-0.262, 0.4, -0.24], [-0.262, 0.4, 0.26], [0, 0.4, 0.29], [0.262, 0.4, 0.26], [0.262, 0.4, -0.24]], 0.007, 6));
        B.at(0, 0.44, -0.25, 0, () => { (B.box(`satin`, 0x17181a, 0, 0.35, -0.045, 0.46, 0.62, 0.035, 0.012), B.pad(`leather`, c, 0, 0.17, 0.02, 0.5, 0.26, 0.12, 0.05), B.pad(`leather`, c, 0, 0.44, 0.02, 0.5, 0.26, 0.12, 0.05)); for (let s of [-1, 1]) for (let y of [0.17, 0.44]) B.sph(`chrome`, m, s * 0.13, y, 0.09, 0.009, 8); for (let s of [-1, 1]) B.cyl(`chrome`, m, s * 0.07, 0.64, -0.005, 0.007, 0.007, 0.16, 8); (B.pad(`leather`, c, 0, 0.75, 0.01, 0.29, 0.14, 0.1, 0.045)); }, -0.16);
        for (let s of [-1, 1]) { (B.tube(`chrome`, m, [[s * 0.3, 0.36, -0.16], [s * 0.315, 0.52, -0.2], [s * 0.315, 0.6, -0.16], [s * 0.315, 0.605, 0.12], [s * 0.315, 0.56, 0.2], [s * 0.3, 0.38, 0.17]], 0.014, 8), B.pad(`leather`, 0x141416, s * 0.315, 0.64, -0.01, 0.075, 0.05, 0.36, 0.022), B.cyl(`chrome`, m, s * 0.315, 0.52, 0.02, 0.05, 0.05, 0.008, 18, { rz: PI / 2 })); }
        // footrest
        for (let s of [-1, 1]) B.tube(`chrome`, m, [[s * 0.15, 0.3, 0.2], [s * 0.16, 0.24, 0.42], [s * 0.17, 0.1, 0.62]], 0.012, 7);
        (B.box(`steel`, 0xa8acb0, 0, 0.12, 0.62, 0.42, 0.02, 0.2, 0.006, { rx: 0.42 })); for (let i = 0; i < 5; i++) B.box(`satin`, 0x101012, 0, 0.133 - i * 0.0155, 0.555 + i * 0.034, 0.36, 0.008, 0.012, 0.002, { rx: 0.42 });
        B.tube(`chrome`, m, [[0.08, 0.2, 0], [0.3, 0.24, -0.08], [0.46, 0.34, -0.12]], 0.01, 7); B.sph(`gloss`, 0x141416, 0.47, 0.35, -0.12, 0.024, 10);
      });
    },
    clipper(x, y, z, ry, c = 0x17181a, stand = 0) { let B = this.B; B.at(x, y, z, ry, () => { (B.box(`satin`, c, 0, 0.022, 0, 0.044, 0.036, 0.13, 0.013), B.box(`chrome`, 0xc8a050, 0, 0.026, 0.02, 0.046, 0.014, 0.05, 0.004), B.box(`chrome`, 0xd8dcde, 0, 0.022, 0.078, 0.042, 0.018, 0.03, 0.003), B.box(`steel`, 0x9a9ea2, 0, 0.022, 0.096, 0.044, 0.008, 0.01, 0.001)); }, stand ? -1.2 : 0); },
    // barber station against a wall; ry faces the room
    station(x, z, ry, st, i = 0) {
      let B = this.B, w = 1.86, C = st.cab ?? 0x2a1c14, T = st.top ?? 0xe6e0d4; let v = Math.abs(Math.sin(ry)) > 0.7; this.blk(x + Math.sin(ry) * 0.21, z + Math.cos(ry) * 0.21, w, 0.42, 0.86, 0, ry); this.sh(x + Math.sin(ry) * 0.25, z + Math.cos(ry) * 0.25, v ? 1 : w + 0.4, v ? w + 0.4 : 1);
      this.at(x, z, ry, () => {
        (B.box(`satin`, 0x101012, 0, 0.05, 0.19, w - 0.08, 0.1, 0.34, 0.003), B.box(st.cm || `wood`, C, 0, 0.46, 0.2, w, 0.72, 0.4, 0.006), B.box(`stone`, T, 0, 0.845, 0.215, w + 0.03, 0.04, 0.45, 0.009), B.box(`stone`, T, 0, 0.91, 0.012, w + 0.03, 0.1, 0.02, 0.004));
        for (let s of [-1, 1]) { (B.box(st.cm || `wood`, C, s * 0.62, 0.36, 0.405, 0.57, 0.46, 0.018, 0.006, { g: 1 }), B.cyl(`chrome`, st.hw ?? 0xc8a050, s * 0.4, 0.42, 0.425, 0.006, 0.006, 0.13, 8)); }
        for (let s of [-1, 0, 1]) (B.box(st.cm || `wood`, C, s * 0.62, 0.71, 0.405, 0.57, 0.17, 0.018, 0.006), B.cyl(`chrome`, st.hw ?? 0xc8a050, s * 0.62, 0.71, 0.425, 0.006, 0.006, 0.13, 8, { rz: PI / 2 }));
        (B.box(`satin`, 0x0c0c0d, 0, 0.36, 0.402, 0.6, 0.46, 0.01, 0)); for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) B.cyl(`fabric`, [0xf0ece2, 0xe4dccb, st.towel ?? 0x9a2420][(j + k) % 3], -0.19 + k * 0.19, 0.21 + j * 0.13, 0.36, 0.055, 0.055, 0.11, 12, { rx: PI / 2 });
        let y = 0.866;
        B.at(-0.6, 0, 0.13, 0, () => this.stock(`bottles`, 0.56, y, 0, i * 7 + 2)); B.at(-0.6, 0, 0.21, 0, () => this.stock(`bottles`, 0.34, y, 0, i * 7 + 5));
        // blue disinfectant jar with combs
        (B.cyl(`gloss`, 0x1c86b8, 0.02, y + 0.06, 0.17, 0.042, 0.042, 0.12, 16), B.cyl(`glass`, 0xc8ecff, 0.02, y + 0.1, 0.17, 0.047, 0.047, 0.2, 16), B.cyl(`chrome`, 0xd0d4d8, 0.02, y + 0.205, 0.17, 0.05, 0.05, 0.02, 16)); for (let k = 0; k < 4; k++) B.box(`satin`, [0x101012, 0x7a3a1a, 0x101012, 0xe8e0d0][k], 0.004 + k * 0.011, y + 0.15, 0.165 + (k % 2) * 0.012, 0.005, 0.2, 0.02, 0.001, { rz: (k - 1.5) * 0.05 });
        // clipper dock, towel, brush, talc, powder
        (B.box(`satin`, 0x17181a, 0.34, y + 0.014, 0.2, 0.34, 0.028, 0.16, 0.008)); for (let k = 0; k < 3; k++) this.clipper(0.24 + k * 0.105, y + 0.03, 0.2, 0.1 * (k - 1), [0x17181a, 0xb8141c, 0xd8d8d4][(k + i) % 3]);
        (B.box(`fabric`, 0xf2eee4, 0.68, y + 0.016, 0.24, 0.24, 0.032, 0.17, 0.01, { ry: 0.12 }), B.box(`fabric`, st.towel ?? 0x9a2420, 0.68, y + 0.045, 0.24, 0.23, 0.026, 0.16, 0.01, { ry: 0.05 }), B.cyl(`wood`, 0x6a3a1c, 0.84, y + 0.05, 0.1, 0.016, 0.02, 0.1, 10), B.cyl(`fabric`, 0xeadfc8, 0.84, y + 0.13, 0.1, 0.034, 0.022, 0.07, 12));
        this.outlet(0.5, 0.02, 0, 1.0 );
      });
    },
    pole(x, y, z) { let B = this.B, k = `scr:pole`; this.tex.pole = 1; (B.lathe(k, 0xc8c8c8, x, y, z, [[0.115, -0.36], [0.115, 0.36]], 20, { uv: [0, 0, 1, 1] }), B.cyl(`glass`, 0xe8f4f8, x, y, z, 0.13, 0.13, 0.72, 20)); for (let s of [-1, 1]) (B.lathe(`chrome`, 0xd0d4d8, x, y + s * 0.4, z, s > 0 ? [[0.15, -0.04], [0.15, 0.03], [0.1, 0.07], [0.04, 0.1], [0.03, 0.14], [0, 0.15]] : [[0, -0.1], [0.05, -0.09], [0.1, -0.05], [0.15, -0.02], [0.15, 0.04]], 22)); },

    /* ---- tattoo ---- */
    tatChair(x, z, ry, c, bed) {
      let B = this.B; this.sh(x, z, 1.15, bed ? 2.3 : 1.7); this.blk(x, z, 0.62, 0.7, 0.5, 0.33);
      this.at(x, z, ry, () => {
        (B.lathe(`satin`, 0x141416, 0, 0, 0, [[0.34, 0], [0.34, 0.02], [0.3, 0.045], [0.09, 0.06], [0.08, 0.12]], 28), B.cyl(`chrome`, 0xc8ccd0, 0, 0.21, 0, 0.055, 0.055, 0.2, 18), B.box(`satin`, 0x1a1b1e, 0, 0.32, 0, 0.42, 0.045, 0.46, 0.012));
        B.pad(`leather`, c, 0, 0.4, 0, 0.6, 0.13, 0.58, 0.05);
        B.at(0, 0.42, -0.3, 0, () => { (B.box(`satin`, 0x141416, 0, 0.34, -0.05, 0.5, 0.66, 0.03, 0.01), B.pad(`leather`, c, 0, 0.35, 0.01, 0.58, 0.72, 0.12, 0.05, { n: 7 }), B.pad(`leather`, c, 0, 0.82, 0.02, 0.32, 0.17, 0.1, 0.045)); for (let s of [-1, 1]) B.cyl(`chrome`, 0xc8ccd0, s * 0.08, 0.72, -0.01, 0.007, 0.007, 0.14, 8); }, -0.2);
        B.at(0, 0.36, 0.28, 0, () => { (B.pad(`leather`, c, 0, 0, 0.24, 0.54, 0.1, 0.46, 0.045), B.box(`satin`, 0x141416, 0, -0.06, 0.22, 0.4, 0.02, 0.4, 0.006)); }, 0.42);
        for (let s of [-1, 1]) (B.tube(`chrome`, 0xc8ccd0, [[s * 0.3, 0.34, -0.06], [s * 0.4, 0.46, -0.04], [s * 0.42, 0.6, 0.02]], 0.014, 8), B.pad(`leather`, c, s * 0.42, 0.67, 0.07, 0.15, 0.07, 0.52, 0.032));
        // protective film roll
        B.box(`gloss`, 0xe4e6e6, 0, 0.472, 0.04, 0.44, 0.004, 0.34, 0.001);
      });
    },
    tatCart(x, z, ry, acc) { let B = this.B; this.sh(x, z, 0.85, 0.75); this.at(x, z, ry, () => {
      for (let y of [0.12, 0.46, 0.8]) (B.box(`steel`, 0xc0c4c8, 0, y, 0, 0.54, 0.02, 0.38, 0.005), [-1, 1].forEach((s) => B.box(`steel`, 0xc0c4c8, 0, y + 0.022, s * 0.186, 0.54, 0.035, 0.007, 0.002)));
      for (let a of [-1, 1]) for (let b of [-1, 1]) (B.cyl(`chrome`, 0xc8ccd0, a * 0.25, 0.45, b * 0.17, 0.011, 0.011, 0.76, 8), B.cyl(`satin`, 0x0c0c0e, a * 0.25, 0.035, b * 0.17, 0.034, 0.034, 0.022, 12, { rz: PI / 2 }));
      let y = 0.812, inks = [0x0a0a0c, 0x8a1418, 0x14408a, 0x1a6a34, 0xc8901c, 0xe8e6e0, 0x5a2a8a, 0xd84a7a];
      B.box(`fabric`, 0xb8d0dc, 0.01, y, 0.02, 0.44, 0.005, 0.28, 0.001);
      for (let i = 0; i < 8; i++) (B.cyl(`gloss`, inks[i], -0.21 + i * 0.044, y + 0.05, -0.11, 0.016, 0.017, 0.09, 10), B.cyl(`satin`, 0x101012, -0.21 + i * 0.044, y + 0.105, -0.11, 0.006, 0.011, 0.025, 8));
      for (let i = 0; i < 5; i++) (B.cyl(`satin`, 0xf0f0ec, -0.17 + i * 0.03, y + 0.012, 0.0, 0.011, 0.009, 0.018, 10), B.cyl(`gloss`, inks[i], -0.17 + i * 0.03, y + 0.0212, 0.0, 0.0085, 0.0085, 0.001, 10));
      // machine, power supply, gloves, green soap
      (B.cyl(`steel`, 0x2a2b2e, 0.06, y + 0.02, 0.1, 0.014, 0.011, 0.12, 12, { rz: PI / 2, ry: 0.4 }), B.cyl(`chrome`, acc, -0.02, y + 0.02, 0.135, 0.009, 0.006, 0.05, 10, { rz: PI / 2, ry: 0.4 }), B.box(`satin`, 0x141518, 0.17, y + 0.05, -0.02, 0.13, 0.09, 0.11, 0.008), B.quad(`em`, 0xc82a1c, 0.17, y + 0.066, 0.0358, 0.07, 0.03));
      (B.box(`atl`, 0xffffff, -0.14, 0.52, 0.02, 0.22, 0.09, 0.13, 0.003, { uv: cell(3, 5) }), B.box(`paint`, 0x1c1c20, 0.11, 0.51, 0.02, 0.2, 0.075, 0.12, 0.003), B.cyl(`gloss`, 0x2a9a4a, 0.2, 0.2, 0, 0.035, 0.035, 0.14, 12), B.cyl(`satin`, 0xf0f0ec, 0.2, 0.29, 0, 0.012, 0.014, 0.04, 8), B.box(`fabric`, 0xf0ece4, -0.1, 0.17, 0, 0.24, 0.07, 0.2, 0.02)); }); },
    armLamp(x, z, tx, ty, tz) { let B = this.B, a = Math.atan2(tx - x, tz - z); this.sh(x, z, 0.5, 0.5); this.at(x, z, a, () => { (B.lathe(`satin`, 0x141416, 0, 0, 0, [[0.17, 0], [0.17, 0.02], [0.03, 0.035], [0.014, 0.06]], 22), B.cyl(`satin`, 0x1c1d20, 0, 0.75, 0, 0.012, 0.012, 1.42, 10)); let L = Math.hypot(tx - x, tz - z) * 0.72; (B.tube(`satin`, 0x1c1d20, [[0, 1.44, 0], [0, 1.72, 0.1], [0, 1.78, L * 0.5], [0, 1.66, L]], 0.01, 7), B.cyl(`satin`, 0x1c1d20, 0, 1.64, L, 0.06, 0.13, 0.07, 22), B.cyl(`em`, 0xf4f6ff, 0, 1.604, L, 0.115, 0.115, 0.003, 22), B.lathe(`satin`, 0x2a2b2e, 0, 1.6, L, [[0.115, 0], [0.13, 0], [0.13, 0.012]], 22)); }); let L = Math.hypot(tx - x, tz - z), k = 0.72; this.light({ t: `s`, x: x + (tx - x) * k, y: G0 + 1.58, z: z + (tz - z) * k, d: [0, -1, 0], k: [0.35, 0.85], c: 0xf4f6ff, i: 0.75, s: 0.35 }); },
    rollStool(x, z, c = 0x141416) { let B = this.B; this.sh(x, z, 0.55, 0.55); this.at(x, z, 0.4, () => { for (let i = 0; i < 5; i++) { let a = (i / 5) * 2 * PI; (B.box(`chrome`, 0xb8bcc0, Math.sin(a) * 0.12, 0.07, Math.cos(a) * 0.12, 0.028, 0.02, 0.24, 0.006, { ry: a }), B.cyl(`satin`, 0x0c0c0e, Math.sin(a) * 0.235, 0.028, Math.cos(a) * 0.235, 0.027, 0.027, 0.03, 10, { rz: PI / 2, ry: a })); } (B.cyl(`chrome`, 0xc4c8cc, 0, 0.25, 0, 0.018, 0.024, 0.36, 12)); B.lathe(`leather`, c, 0, 0.43, 0, [[0.16, 0], [0.18, 0.02], [0.18, 0.05], [0.15, 0.075], [0, 0.082]], 22, { crease: 0.2 }); }); },

    /* ---- clothing ---- */
    cloth() { return this.gc || (this.gc = Z.tx.gar || (Z.tx.gar = (() => { let g = (k, s) => z6sBare(z6cGeo(k, 0, s)); return { hd: [g(`hoodieTorso`, 4), g(`hoodieArm`, 4)], tt: [g(`teeTorso`, 4), g(`teeArm`, 4)], hdF: [g(`hoodieTorso`, 8), g(`hoodieArm`, 8)], ttF: [g(`teeTorso`, 8), g(`teeArm`, 8)], leg: g(`jeans`, 4) }; })())); },
    // shirt on a hanger: a folded sheet of cloth with soft drape, x is its width; y = hook height
    hang(x, y, z, ry, c, tee, sl, sd) {
      let B = this.B, k = B.bk(`fabric`), C = rgb(c), S2_ = rgb(sl ?? c), len = 0.66 + h2(sd, 3) * 0.1, ph = h2(sd, 5) * 6;
      B.at(x, y, z, ry, () => {
        let rows = [[0.012, 0, 0], [0, 0.055, 0.02], [0.02, 0.09, 0.024], [0.055, 0.16, 0.026], [0.1, 0.215, 0.028], [0.25, 0.2, 0.03], [0.55, 0.205, 0.034], [0.93, 0.215, 0.04], [1, 0.212, 0.038]], n = 14, base = k.p.length / 3;
        rows.forEach(([t, w, d], j) => { for (let i = 0; i <= n; i++) { let a = (i / n) * 2 * PI, sx = Math.cos(a), sz = Math.sin(a), f = Math.sin(sx * 9 + ph + t * 2.5) * 0.011 * t, X = Math.sign(sx) * Math.abs(sx) ** 0.75 * w, Z_ = Math.sign(sz) * Math.abs(sz) ** 0.6 * d + f; let dn = Math.cos(sx * 9 + ph + t * 2.5) * 0.45 * t; B.v(k, X, -t * len, Z_, sx * 0.55 - dn * Math.sign(sz || 1) * 0.5, j < 4 ? 0.6 : 0.02, sz, X * 1.3, -t * len, C); } });
        for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { let q = base + j * (n + 1) + i; k.i.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); }
        let L = tee ? 0.2 : 0.56, m = 7; for (let e of [-1, 1]) { let b = k.p.length / 3, R4 = tee ? 3 : 5; for (let j = 0; j <= R4; j++) { let t = j / R4, cx = e * (0.185 + t * (tee ? 0.07 : 0.055)), cy = -0.05 - t * L, w = tee ? 0.062 - t * 0.004 : 0.062 - t * 0.026 + (j === R4 ? -0.004 : 0), d = 0.026 + Math.sin(t * 9 + ph) * 0.004; for (let i = 0; i <= m; i++) { let a = (i / m) * 2 * PI; B.v(k, cx + Math.cos(a) * w, cy + e * Math.cos(a) * -0.012, Math.sin(a) * d + 0.006 * Math.sin(ph + t * 4), Math.cos(a) * 0.8, 0.12, Math.sin(a), Math.cos(a) * w, cy, S2_); } } for (let j = 0; j < R4; j++) for (let i = 0; i < m; i++) { let q = b + j * (m + 1) + i; k.i.push(q, q + 1, q + m + 2, q, q + m + 2, q + m + 1); } }
        B.tube(`chrome`, 0xb8b8b8, [[-0.18, -0.05, 0], [0, 0.03, 0], [0.18, -0.05, 0]], 0.005, 4);
        if (!tee) B.pad(`fabric`, sl ?? c, 0, -0.03, -0.034, 0.17, 0.12, 0.05, 0.024, { n: 2 });
      });
    },
    // garment centred on y
    garment(x, y, z, ry, c, tee, sq, o = {}) { let B = this.B, G = this.cloth(), q = sq < 0.4 ? (tee ? G.ttF : G.hdF) : tee ? G.tt : G.hd, mt = o.mt || `fabric`; B.at(x, y, z, ry, () => { B.geo(mt, c, q[0], 0, 0, 0, 0, [1, 1, sq]); for (let e of [-1, 1]) B.geo(mt, o.sl ?? c, q[1], e * 0.2, 0.506, 0, 0, [e * 0.9, 1, sq < 0.4 ? 0.6 : 1], { rz: e * 0.06 }); if (o.print !== void 0) B.quad(`atl`, 0xffffff, 0, 0.36, 0.125 * sq + 0.045, 0.2, 0.2, { uv: cell(o.print % 8, 7) }); }); },
    rack(x, z, len, seed, cols, m = 0xc4c8cc) { let B = this.B; this.sh(x, z, 1, len + 0.7); this.blk(x, z, 0.4, len, 1.4, 0.55); this.at(x, z, 0, () => { for (let e of [-1, 1]) (B.cyl(`chrome`, m, 0, 0.8, (e * len) / 2, 0.016, 0.016, 1.55, 12), B.box(`chrome`, m, 0, 0.035, (e * len) / 2, 0.52, 0.022, 0.04, 0.006), [-1, 1].forEach((s) => B.cyl(`satin`, 0x0e0e10, s * 0.23, 0.014, (e * len) / 2, 0.018, 0.018, 0.026, 10))); (B.cyl(`chrome`, m, 0, 1.575, 0, 0.014, 0.014, len, 12, { rx: PI / 2 }), B.cyl(`chrome`, m, 0, 0.14, 0, 0.01, 0.01, len, 8, { rx: PI / 2 }));
      let n = Math.floor(len / 0.112); for (let k = 0; k < n; k++) { let Q = -len / 2 + 0.09 + k * 0.112, r = h2(seed, k), g = Math.floor(k / 4 + seed), c = cols[(g * 3 + (h2(seed, g) > 0.5 ? 1 : 0)) % cols.length], a = (r - 0.5) * 0.14;
        (this.hang(0, 1.5, Q, a, c, g % 3 === 0, g % 5 === 2 ? cols[(g + 2) % cols.length] : void 0, k + seed * 31), B.tube(`chrome`, 0xb8b8b8, [[0, 1.5, Q], [0, 1.555, Q], [0.014, 1.585, Q], [0, 1.6, Q], [-0.012, 1.588, Q]], 0.0028, 4)); } }); },
    mannequin(x, z, ry, c, p, tee, o = {}) { let B = this.B, G = this.cloth(), sk = o.sk ?? 0xd8d2c6; this.sh(x, z, 1, 1); this.blk(x, z, 0.4, 0.35, 1.7); this.at(x, z, ry, () => { (B.cyl(`satin`, 0x17181a, 0, 0.05, 0, 0.36, 0.4, 0.1, 32), B.cyl(`chrome`, 0xc8ccd0, 0, 0.102, 0, 0.2, 0.2, 0.006, 24)); this.garment(0, 0.94, 0, 0, c, tee, 1, { sl: o.sl, print: o.print }); for (let e of [-1, 1]) (B.geo(`fabric`, p, G.leg, e * 0.1, 0.92, 0, 0, [e, 1, 1]), tee && zp.armBare && B.geo(`satin`, sk, zp.armBare, e * 0.21, 1.446, 0, 0, [e, 1, 1])); (B.sph(`satin`, sk, 0, 1.71, 0, 0.098, 18, { sy: 1.24 }), B.cyl(`satin`, sk, 0, 1.56, 0, 0.05, 0.058, 0.14, 14)); }); },
    folded(x, y, z, w, n, seed, cols, ry = 0) { let B = this.B; B.at(x, y, z, ry, () => { for (let k = 0; k < n; k++) { let X = -w / 2 + ((k + 0.5) * w) / n, m = 3 + Math.floor(h2(seed, k) * 4); for (let e = 0; e < m; e++) { let c = cols[(k * 2 + Math.floor(e / 2) + seed) % cols.length]; (B.pad(`fabric`, c, X, 0.022 + e * 0.04, (h2(k, e) - 0.5) * 0.012, 0.29, 0.042, 0.25, 0.018, { n: 3, ry: (h2(e, k) - 0.5) * 0.07, crown: 0.004 })); } B.quad(`paint`, 0xf4f0e4, X, 0.03 + m * 0.04, 0.06, 0.05, 0.03, { rx: -PI / 2 }); } }); },
    shoe(x, y, z, ry, i) { let L = [[0xb8b6b0, 0xe8e6e0], [0xe0dcd2, 0x17181b], [0xd8d4cc, 0xa81820], [0x17181b, 0xe8e4dc], [0xe8c860, 0x1c3a7a], [0xc8c4ba, 0x7a5a38], [0x101114, 0x3a3d42], [0xf0ece2, 0x2a5a40], [0xe07a2a, 0x1a1b1e], [0xd0ccc4, 0xd8a0a8], [0x1c2c50, 0xd8d4c8]], c = L[i % L.length], k = `shoe` + (i % L.length), parts = Z.tx[k]; if (!parts) { let s = z6acc.sneakerNpc(c[0], c[1]); s.updateMatrixWorld(!0); parts = Z.tx[k] = []; s.traverse((o) => { if (!o.isMesh || Array.isArray(o.material)) return; let g = o.geometry.clone().applyMatrix4(o.matrixWorld); g.attributes.normal && parts.push([g, o.material.color ? o.material.color.getHex() : 0xffffff, !!g.attributes.color]); }); } this.B.at(x, y, z, ry, () => parts.forEach(([g, col, vc]) => this.B.geo(`satin`, col, g, 0, 0, 0, 0, [1, 1, 1], { vc }))); },
  });
  P.sofa = function (x, z, ry, w, c, o = {}) { // seat depth faces +z
    let B = this.B, mt = o.mt || `leather`, n = o.n ?? Math.max(1, Math.round(w / 0.85)), iw = w - 0.4, q = iw / n, v = Math.abs(Math.sin(ry)) > 0.7; this.blk(x, z, w, 0.95, 0.42, 0, ry); this.sh(x, z, v ? 1.5 : w + 0.5, v ? w + 0.5 : 1.5);
    this.at(x, z, ry, () => { (B.pad(mt, c, 0, 0.23, 0, w - 0.06, 0.26, 0.86, 0.05), B.pad(mt, c, 0, 0.54, -0.37, w - 0.1, 0.58, 0.2, 0.08)); for (let s of [-1, 1]) (B.pad(mt, c, s * (w / 2 - 0.11), 0.36, 0.01, 0.22, 0.52, 0.92, 0.08), [-1, 1].forEach((t) => B.cyl(`wood`, 0x2a1a10, s * (w / 2 - 0.12), 0.05, t * 0.34, 0.025, 0.018, 0.1, 10))); for (let i = 0; i < n; i++) { let X = -iw / 2 + (i + 0.5) * q; (B.pad(mt, c, X, 0.43, 0.08, q - 0.012, 0.17, 0.7, 0.06, { crown: 0.022 }), B.pad(mt, c, X, 0.7, -0.2, q - 0.02, 0.42, 0.17, 0.075, { rx: -0.2, crown: 0.03 })); } (o.pil || []).forEach((p, i) => B.pad(`fabric`, p, (i & 1 ? 1 : -1) * (iw / 2 - 0.2 - i * 0.05), 0.68, -0.06, 0.4, 0.38, 0.13, 0.06, { rx: -0.35, rz: (i & 1 ? -1 : 1) * 0.16, crown: 0.03 })); }); };
  P.lowTable = function (x, z, ry, w, d, c = 0x4a2e1c, o = {}) { let B = this.B, H = o.h ?? 0.4425; let v = Math.abs(Math.sin(ry)) > 0.7; this.sh(x, z, v ? d + 0.5 : w + 0.5, v ? w + 0.5 : d + 0.5); this.blk(x, z, w, d, H, H - 0.06, ry); this.at(x, z, ry, () => { (B.box(o.mt || `wood`, c, 0, H - 0.0225, 0, w, 0.045, d, 0.012), B.box(`wood`, c, 0, 0.15, 0, w - 0.12, 0.025, d - 0.12, 0.006)); for (let a of [-1, 1]) for (let b of [-1, 1]) B.box(`satin`, o.leg ?? 0x17171a, a * (w / 2 - 0.05), (H - 0.04) / 2, b * (d / 2 - 0.05), 0.04, H - 0.04, 0.04, 0.006); }); };
  P.poolTable = function (x, z, ry, felt = 0x14604a, w = 0x4a2814, L = 2.44, W = 1.32) { let B = this.B; let v = Math.abs(Math.sin(ry)) > 0.7; this.blk(x, z, L, W, 0.85, 0.5, ry); this.sh(x, z, v ? W + 0.9 : L + 0.9, v ? L + 0.9 : W + 0.9); this.at(x, z, ry, () => {
    (B.box(`fabric`, felt, 0, 0.775, 0, L - 0.2, 0.03, W - 0.2, 0.002), B.box(`wood`, w, 0, 0.64, 0, L - 0.16, 0.24, W - 0.16, 0.01));
    for (let s of [-1, 1]) { (B.box(`wood`, w, 0, 0.8, s * (W / 2 - 0.06), L, 0.06, 0.13, 0.018), B.box(`wood`, w, s * (L / 2 - 0.06), 0.8, 0, 0.13, 0.06, W, 0.018)); for (let e of [-1, 1]) B.box(`fabric`, felt, e * (L / 4 - 0.02), 0.805, s * (W / 2 - 0.145), L / 2 - 0.26, 0.04, 0.045, 0.014); B.box(`fabric`, felt, s * (L / 2 - 0.145), 0.805, 0, 0.045, 0.04, W - 0.42, 0.014); for (let i = 0; i < 7; i++) i !== 3 && B.cyl(`gloss`, 0xf0ead8, -L / 2 + 0.3 + (i * (L - 0.6)) / 6, 0.8305, s * (W / 2 - 0.05), 0.008, 0.008, 0.002, 8); }
    for (let a of [-1, 0, 1]) for (let b of [-1, 1]) (B.cyl(`gloss`, 0x050506, a * (L / 2 - 0.1), 0.826, b * (W / 2 - (a ? 0.1 : 0.075)), 0.058, 0.058, 0.012, 18), B.lathe(`chrome`, 0xb8a070, a * (L / 2 - 0.1), 0.828, b * (W / 2 - (a ? 0.1 : 0.075)), [[0.058, 0], [0.074, 0], [0.074, 0.01], [0.058, 0.01]], 18), B.cyl(`leather`, 0x141010, a * (L / 2 - 0.1), 0.62, b * (W / 2 - (a ? 0.1 : 0.075)), 0.06, 0.05, 0.16, 14));
    for (let a of [-1, 1]) for (let b of [-1, 1]) B.lathe(`wood`, w, a * (L / 2 - 0.28), 0, b * (W / 2 - 0.24), [[0.06, 0], [0.065, 0.03], [0.045, 0.06], [0.07, 0.2], [0.085, 0.36], [0.06, 0.44], [0.09, 0.5], [0.09, 0.56]], 18, { crease: 0.4 });
    let bc = [0xd8a81c, 0x1c3a9a, 0xb81c1c, 0x4a1c7a, 0xd8641c, 0x1c6a3a, 0x7a1c1c, 0x0c0c0e], R = 0.0286; for (let r = 0, n = 0; r < 4; r++) for (let i = 0; i <= r; i++, n++) B.sph(`gloss`, bc[n % 8], 0.5 + r * R * 1.75, 0.79 + R, (i - r / 2) * R * 2.02, R, 12); (B.sph(`gloss`, 0xf4efe2, -0.62, 0.79 + R, 0.08, R, 14), B.sph(`gloss`, 0xd8a81c, -0.2, 0.79 + R, -0.3, R, 14), B.sph(`gloss`, 0x1c6a3a, 0.1, 0.79 + R, 0.32, R, 14));
    B.at(-0.62, 0.86, 0.1, 0.5, () => { (B.cyl(`wood`, 0xd8b078, 0, 0, -0.42, 0.006, 0.011, 0.75, 8, { rx: PI / 2 }), B.cyl(`gloss`, 0x17171a, 0, -0.006, -1.0, 0.0115, 0.0145, 0.42, 10, { rx: PI / 2 })); }, -0.04); B.box(`paint`, 0x1c62b0, 0.9, 0.843, -0.61, 0.022, 0.02, 0.022, 0.002);
  }); };
})(z6i);
/* fit-outs, one palette per shop */
(function (Z) {
  const { FL, WL, CL, cell, acell, h2 } = Z, PI = Math.PI, G0 = 0.25, F = {};
  const grid = (S, xs, zs, w = 0.6, d = 1.2, c, i) => { for (let x of xs) for (let z of zs) S.troffer(x, z, w, d, c, i); };

  F.mart = (S) => {
    let { B, hw, hd } = S, we = -S.h / 2 + 2.5;
    grid(S, [-5.1, 0, 5.1], [-4.6, 0.2, 4.6], 0.6, 1.2, 0xfff8ec);
    (S.vent(-2.6, 2.4), S.vent(2.6, -2.4), S.camDome(-3, 5.6), S.camDome(3, -3.6));
    for (let e = 0; e < 3; e++) S.cooler(-hw + 0.38, -2.4 + e * 2.3, PI / 2, 2.27, { t: [`ICE COLD`, `DRINKS`, `BEER & ICE`][e], hc: 0x1c6a78, tc: 0xf4ffff, kinds: e === 2 ? [`beer`, `beer`, `cans`, `beer`, `cans`] : void 0 });
    for (let s of [-1, 1]) S.gondola(s * 3.4, 1.1, 4.9, { kinds: s < 0 ? [[`box`, `box`, `chips`, `chips`], [`candy`, `box`, `chips`, `box`]] : [[`chips`, `chips`, `candy`, `chips`], [`med`, `box`, `box`, `med`]] });
    let top = S.counter(0, we, 5.8, { front: `tile`, tile: 0x2f7f86, col: 0xd8d0be, mt: `satin`, top: 0xd8d2c4 });
    // acrylic guard on posts, impulse racks, lottery
    for (let x of [-2.9, -0.97, 0.97, 2.9]) B.box(`steel`, 0xb0b4b8, x, top + 0.45, we + 0.34, 0.03, 0.9, 0.03, 0.004);
    for (let x of [-1.93, 1.93]) B.box(`glass`, 0xe0f0f0, x, top + 0.47, we + 0.34, 1.86, 0.84, 0.008, 0);
    B.box(`steel`, 0xb0b4b8, 0, top + 0.91, we + 0.34, 5.86, 0.03, 0.03, 0.004);
    for (let i = 0; i < 3; i++) B.at(0.9 + i * 0.62, top, we + 0.1, 0, () => { for (let j = 0; j < 3; j++) (B.box(`satin`, 0x26272a, 0, 0.02 + j * 0.1, -j * 0.1, 0.56, 0.012, 0.13, 0.002), S.stock(`candy`, 0.54, 0.027 + j * 0.1, -j * 0.1, i * 5 + j)); });
    // back bar
    S.shelves(0, -hd, 0, 6.4, [0.95, 1.35, 1.75, 2.15], 0.3, [`med`, `spirits`, `spirits`, `box`], { col: 0xd8d0be, mt: `satin`, back: 0x2f7f86, sides: 1, led: 0xfff0d8 });
    B.box(`satin`, 0xd8d0be, 0, G0 + 0.45, -hd + 0.24, 6.4, 0.86, 0.46, 0.006); for (let i = 0; i < 8; i++) (B.box(`satin`, 0xe8e2d2, -2.8 + i * 0.8, G0 + 0.45, -hd + 0.475, 0.76, 0.78, 0.016, 0.005), B.cyl(`chrome`, 0xb0b4b8, -2.8 + i * 0.8 + (i & 1 ? -0.3 : 0.3), G0 + 0.6, -hd + 0.495, 0.006, 0.006, 0.14, 8));
    S.lettering(`EASTSIDE MART`, `24 HOURS · COLD DRINKS · SNACKS`, 0xf4ecd8, 0, 2.93, -hd + 0.01, 0, 2.6);
    (S.tv(`cam`, -4.6, 2.35, -hd + 0.05, 0, 0.9), S.clock(4.6, 2.5, -hd, 0), S.frame(`gen`, 15, 4.6, 1.75, -hd, 0, 0.6, 0.6), S.frame(`gen`, 12, 5.6, 1.75, -hd, 0, 0.6, 0.6));
    // right wall: slat panel with hanging snacks, atm, coffee
    B.box(`feat`, S.st.feat.col, hw - 0.02, G0 + 1.55, 1.6, 0.04, 1.7, 4.9, 0.004);
    S.shelves(hw - 0.04, 1.6, -PI / 2, 4.8, [0.9, 1.3, 1.7, 2.1], 0.24, [`chips`, `chips`, `chips`, `candy`], { mt: `steel`, col: 0xb8bcc0 });
    S.blk(hw - 0.3, 1.6, 0.5, 4.8, 0.72); B.box(`satin`, 0xd8d0be, hw - 0.26, G0 + 0.36, 1.6, 0.5, 0.72, 4.8, 0.006); for (let i = 0; i < 6; i++) B.box(`satin`, 0x2f7f86, hw - 0.515, G0 + 0.37, -0.4 + i * 0.8, 0.014, 0.6, 0.74, 0.005);
    S.at(hw - 0.3, -2.3, -PI / 2, () => { S.sh(0, 0, 0, 0); (B.box(`satin`, 0x1c3a5a, 0, 0.72, 0, 0.56, 1.44, 0.5, 0.02), B.box(`satin`, 0x101318, 0, 1.12, 0.252, 0.46, 0.42, 0.02, 0.006), B.quad(`scr:pos`, 0x9ab8c8, 0, 1.17, 0.264, 0.3, 0.2, { uv: [0, 0, 1, 1] }), B.box(`steel`, 0x9a9ea2, 0, 0.88, 0.28, 0.24, 0.03, 0.09, 0.006, { rx: 0.3 }), B.box(`em`, 0x3aa0d8, 0, 1.54, 0.02, 0.56, 0.18, 0.4, 0.01)); let k = `sign:atm`; S.tex[k] = Z.sign(`ATM`, ``, `#ffffff`); B.quad(k, 0x0c1c2c, 0, 1.54, 0.225, 0.5, 0.125, { uv: [0, 0, 1, 1] }); });
    S.sh(hw - 0.35, -2.3, 1, 1.1);
    (S.bin(hw - 0.35, 5.2), S.boxes(-hw + 0.45, 4.6, PI / 2, 3, 4), S.boxes(-5.6, -hd + 0.4, 0, 2, 8), S.frame(`gen`, 15, hw, 1.8, 5.4, -PI / 2, 0.7, 0.7), S.plant(5.9, -hd + 0.5, 1.1, 0x2f7f86));
    S.neon(`OPEN 24H`, 0xff5a3a, -4.6, 2.35, hd - 0.02, PI, 1.7);
  };

  F.wings = (S) => {
    let { B, hw, hd } = S, we = -S.h / 2 + 2.5;
    for (let x of [-2.1, 0, 2.1]) S.pendant(x, we + 0.35, 2.55, { col: 0xb8241c, r: 0.2, c: 0xffd29a, i: 1.2 });
    for (let z of [-0.7, 2.3]) S.pendant(-5.35, z, 2.3, { col: 0xb8241c, r: 0.22, c: 0xffcf96, i: 1.2 });
    grid(S, [-1.6, 1.8], [2.2], 0.6, 1.2, 0xffeed4, 0.9); grid(S, [-3.4, 3.4], [-hd + 0.9], 1.2, 0.6, 0xfff4e4, 0.9);
    let top = S.counter(0, we, 5.8, { front: `tile`, tile: 0xb8241c, col: 0x1a1a1c, mt: `satin`, top: 0xe8e2d4, pos: 1.7 });
    // sauce caddy, warmer case
    S.caseTop(-1.3, top, we - 0.02, 1.9, () => { for (let i = 0; i < 4; i++) B.at(-0.68 + i * 0.45, 0.034, 0, 0, () => { (B.box(`steel`, 0xc0c4c8, 0, 0.035, 0, 0.4, 0.07, 0.4, 0.008), B.box(`satin`, 0x2a1408, 0, 0.067, 0, 0.37, 0.004, 0.37, 0)); for (let k = 0; k < 14; k++) B.sph(`gloss`, [0xb85a14, 0xd88a24, 0x9a2a0c, 0xc8781c][i], (h2(i, k) - 0.5) * 0.3, 0.085 + h2(k, i) * 0.03, (h2(k, i + 5) - 0.5) * 0.3, 0.035, 8, { sy: 0.75, rz: k }); }); });
    S.light({ t: `p`, x: -1.3, y: top + 0.24, z: we, c: 0xffa850, i: 0.25, r: 2, s: 0.08, w: 0.4, ns: !0 }); B.box(`em`, 0xffb060, -1.3, top + 0.275, we, 1.7, 0.012, 0.03, 0);
    // kitchen line: hood, fryers, flat top, prep
    B.at(0, G0, -hd, 0, () => {
      (B.box(`steel`, 0xb4b8bc, 0, 2.3, 0.45, 5.6, 0.5, 0.9, 0.012), B.box(`steel`, 0x9a9ea2, 0, 2.04, 0.45, 5.62, 0.04, 0.94, 0.006), B.box(`steel`, 0xc0c4c8, 0, 1.35, 0.014, 5.6, 1.35, 0.02, 0.003));
      for (let i = 0; i < 6; i++) B.box(`satin`, 0x4a4c50, -2.3 + i * 0.92, 2.03, 0.3, 0.8, 0.02, 0.45, 0, { rx: 0.5 });
      for (let i = 0; i < 5; i++) { let X = -2.2 + i * 1.1; (B.box(`steel`, 0xc4c8cc, X, 0.5, 0.34, 1.06, 0.84, 0.66, 0.012), B.box(`steel`, 0xa8acb0, X, 0.48, 0.675, 0.9, 0.62, 0.014, 0.006), B.cyl(`chrome`, 0xd0d4d8, X, 0.72, 0.7, 0.009, 0.009, 0.6, 8, { rz: PI / 2 })); if (i < 3) (B.box(`gloss`, 0x3a2408, X, 0.925, 0.36, 0.8, 0.008, 0.4, 0), [-0.2, 0.2].forEach((e) => { (B.box(`steel`, 0x8a8c90, X + e, 0.96, 0.33, 0.28, 0.1, 0.28, 0.004), B.tube(`satin`, 0x141416, [[X + e, 1.0, 0.47], [X + e, 1.06, 0.58], [X + e, 1.07, 0.78]], 0.011, 7)); })); else B.box(`steel`, 0x3a3a3c, X, 0.93, 0.36, 1, 0.03, 0.56, 0.006); for (let k = 0; k < 3; k++) B.cyl(`satin`, 0x141416, X - 0.3 + k * 0.3, 0.86, 0.68, 0.022, 0.026, 0.03, 12, { rx: PI / 2 }); }
      for (let i = 0; i < 6; i++) B.box(`paint`, 0xf4f0e0, -1.6 + i * 0.36, 1.92 - (i % 3) * 0.02, 0.9, 0.09, 0.17, 0.003, 0, { rx: 0.04 });
    });
    S.blk(0, -hd + 0.34, 5.6, 0.66, 0.9);
    for (let i = 0; i < 4; i++) { let k = [4, 5, 4, 5][i]; B.at(-2.13 + i * 1.42, G0 + 2.82, -hd + 0.06, 0, () => { (B.box(`satin`, 0x0e0e10, 0, 0, 0, 1.38, 0.98, 0.05, 0.008), B.quad(`art:gen`, 0xffffff, 0, 0, 0.028, 1.32, 0.92, { uv: acell(k) })); }); }
    for (let x of [-1.4, 1.4]) S.light({ t: `p`, x, y: G0 + 2.8, z: -hd + 0.7, c: 0xfff0d8, i: 0.35, r: 3, s: 0.2, w: 0.3, ns: !0 });
    // diner booths on the left
    for (let z of [-0.7, 2.3]) { S.sh(-5.35, z, 2.4, 2.9); S.blk(-5.35, z, 1.7, 0.8, 0.8, 0.74); S.at(-5.35, z, 0, () => {
      (B.lathe(`chrome`, 0xc8ccd0, 0, 0, 0, [[0.3, 0], [0.3, 0.015], [0.08, 0.05], [0.04, 0.1], [0.04, 0.68], [0.12, 0.72]], 24), B.box(`stone`, 0xe8e2d6, 0, 0.745, 0, 1.6, 0.036, 0.78, 0.012), B.box(`chrome`, 0xc8ccd0, 0, 0.745, 0, 1.612, 0.026, 0.792, 0.01));
      for (let s of [-1, 1]) B.at(0, 0, s * 0.86, s > 0 ? PI : 0, () => { (B.box(`satin`, 0x17171a, 0, 0.13, -0.02, 1.66, 0.26, 0.42, 0.008), B.pad(`leather`, 0xa81c18, 0, 0.38, 0.02, 1.68, 0.18, 0.5, 0.06), B.box(`satin`, 0x17171a, 0, 0.62, -0.27, 1.7, 1.0, 0.05, 0.012), B.box(`chrome`, 0xc8ccd0, 0, 1.13, -0.27, 1.71, 0.02, 0.06, 0.006)); for (let i = 0; i < 7; i++) B.pad(`leather`, i % 2 ? 0xe8e0d0 : 0xa81c18, -0.72 + i * 0.24, 0.8, -0.2, 0.236, 0.62, 0.11, 0.04, { n: 4, rx: -0.08 }); });
      (B.box(`steel`, 0xb0b4b8, 0.62, 0.81, 0.24, 0.13, 0.1, 0.1, 0.006), B.box(`paint`, 0xf8f6f0, 0.62, 0.87, 0.24, 0.1, 0.05, 0.07, 0.004), B.cyl(`gloss`, 0xb81c14, 0.62, 0.84, 0.06, 0.024, 0.03, 0.15, 12), B.cyl(`gloss`, 0xe0a81c, 0.62, 0.84, -0.01, 0.024, 0.03, 0.15, 12), B.cyl(`glass`, 0xffffff, 0.62, 0.8, -0.08, 0.022, 0.022, 0.07, 10), B.box(`satin`, 0xb8241c, -0.25, 0.774, 0.1, 0.4, 0.016, 0.28, 0.006), B.box(`paint`, 0xf4ead0, -0.25, 0.784, 0.1, 0.34, 0.004, 0.24, 0));
      for (let k = 0; k < 6; k++) B.sph(`gloss`, 0xb8641c, -0.32 + h2(k, 1) * 0.18, 0.8, 0.04 + h2(k, 2) * 0.14, 0.03, 8, { sy: 0.7 }); }); }
    for (let i = 0; i < 4; i++) S.frame(`gen`, [12, 13, 10, 14][i], -hw, 1.95, -1.6 + i * 1.35, PI / 2, 0.72, 0.72, 0xb8241c);
    // two chairs on the right
    for (let z of [-0.7, 2.2]) { S.mirror(hw, 1.95, z, -PI / 2, 1.2, 1.5, 0x17171a, `satin`, 0.06, 5); S.at(hw, z, -PI / 2, () => { (B.box(`wood`, 0x3a2014, 0, 0.84, 0.17, 1.6, 0.05, 0.34, 0.01), B.box(`wood`, 0x3a2014, 0, 0.7, 0.15, 1.5, 0.22, 0.3, 0.006)); B.at(-0.4, 0, 0.12, 0, () => S.stock(`bottles`, 0.6, 0.866, 0, z + 9)); S.clipper(0.35, 0.87, 0.16, 0.3, 0xb8141c); S.clipper(0.5, 0.87, 0.16, 0.1); }); S.sh(hw - 0.2, z, 0.7, 1.9); S.barberChair(4.91, z, -PI / 2, 0xa81c18); }
    (S.pole(2.25, 2.15, S.h / 2 + 0.24), S.neon(`HOT WINGS`, 0xffb02a, 0, 2.75, hd - 0.02, PI, 2.2), S.neon(`FRESH CUTZ`, 0xff4a5a, hw - 0.01, 2.95, 0.75, -PI / 2, 1.9), S.tv(`tv`, -4.7, 2.5, -hd + 0.06, 0, 1.3), S.bin(3.6, we + 0.2), S.camDome(0, 0.6));
  };

  F.liquor = (S) => {
    let { B, hw, hd } = S, we = -S.h / 2 + 2.5;
    // back bar: arched walnut bays with lit glass shelves
    B.box(`wood`, 0x3a1e10, 0, G0 + 0.46, -hd + 0.27, 7.4, 0.92, 0.52, 0.008); B.box(`stone`, 0x1c1a1a, 0, G0 + 0.94, -hd + 0.28, 7.46, 0.04, 0.56, 0.008);
    for (let i = 0; i < 9; i++) B.box(`wood`, 0x4a2814, -3.28 + i * 0.82, G0 + 0.47, -hd + 0.535, 0.76, 0.78, 0.016, 0.008, { g: 1 });
    for (let i = 0; i < 4; i++) (B.box(`wood`, 0x3a1e10, -3.68 + i * 2.453, G0 + 1.95, -hd + 0.2, 0.09, 2, 0.4, 0.01, { g: 1 }));
    (B.box(`wood`, 0x3a1e10, 0, G0 + 2.92, -hd + 0.23, 7.5, 0.14, 0.48, 0.015), B.box(`wood`, 0x4a2814, 0, G0 + 3.02, -hd + 0.26, 7.6, 0.05, 0.56, 0.012), B.box(`mirror`, 0x9aa0a0, 0, G0 + 1.95, -hd + 0.02, 7.3, 1.95, 0.01, 0));
    for (let i = 0; i < 3; i++) S.shelves(-2.453 + i * 2.453, -hd + 0.02, 0, 2.34, [0.97, 1.42, 1.87, 2.32], 0.34, [`spirits`, `spirits`, `wine`, `spirits`], { col: 0x6a4020, led: 0xffb25a, li: 0.12 });
    let top = S.counter(0, we, 5.8, { front: `panel`, col: 0x3a1c10, in: 0x4a2414, top: 0x1c1a1c, kick: 0xffa040, edge: 0xc89a4a });
    S.caseTop(1.1, top, we + 0.02, 2.2, () => { for (let i = 0; i < 6; i++) B.at(-0.85 + i * 0.34, 0.034, 0, 0, () => { (B.box(`wood`, 0x7a4220, 0, 0.035, 0, 0.28, 0.07, 0.34, 0.006), B.box(`paint`, 0xe8c890, 0, 0.066, 0, 0.25, 0.006, 0.3, 0)); for (let k = 0; k < 7; k++) (B.cyl(`fabric`, 0x4a2810, -0.105 + k * 0.035, 0.08, 0, 0.0145, 0.0145, 0.24, 8, { rx: PI / 2 }), B.cyl(`gloss`, 0xc89a2a, -0.105 + k * 0.035, 0.08, 0.05, 0.0152, 0.0152, 0.02, 8, { rx: PI / 2 })); }); });
    for (let e = 0; e < 3; e++) S.cooler(hw - 0.38, -2.2 + e * 2.3, -PI / 2, 2.27, { t: [`WINE`, `CHAMPAGNE`, `COLD BEER`][e], hc: 0x3a1024, tc: 0xf0c878, c: 0xffe8c8, col: 0x141012, kinds: e < 2 ? [`wine`, `wine`, `wine`, `wine`, `wine`] : [`beer`, `beer`, `cans`, `beer`, `beer`] });
    // barrels
    for (let z of [-0.5, 2.8]) { S.sh(-4.6, z, 1.5, 1.5); S.blk(-4.6, z, 0.75, 0.75, 0.95); S.at(-4.6, z, 0, () => { let P = [[0, 0.02], [0.33, 0.02], [0.35, 0], [0.4, 0.22], [0.43, 0.48], [0.4, 0.74], [0.35, 0.96], [0.33, 0.94], [0, 0.94]]; B.lathe(`wood`, 0x7a4a24, 0, 0, 0, P, 28); for (let [y, r] of [[0.08, 0.371], [0.24, 0.409], [0.72, 0.409], [0.88, 0.371]]) B.lathe(`steel`, 0x4a4a4e, 0, y, 0, [[r, -0.022], [r + 0.003, 0], [r, 0.022]], 28); (B.box(`wood`, 0x5a3218, 0, 0.965, 0, 0.62, 0.03, 0.62, 0.01)); B.at(-0.08, 0, -0.05, 0.3, () => S.stock(`spirits`, 0.46, 0.982, 0, z * 3 + 40)); for (let k = 0; k < 3; k++) B.cyl(`glass`, 0xffffff, -0.12 + k * 0.12, 1.03, 0.2, 0.036, 0.03, 0.09, 14); }); S.pendant(-4.6, z, 2.35, { col: 0x8a5a24, mat: `chrome`, r: 0.2, c: 0xffc884, i: 1.1 }); }
    // wine library on the left wall
    for (let i = 0; i < 4; i++) { let z = -2.8 + i * 1.9; S.shelves(-hw + 0.02, z, PI / 2, 1.62, [0.5, 0.9, 1.3, 1.7, 2.1], 0.3, [`wine`, `spirits`, `wine`, `wine`, `spirits`], { col: 0x4a2814, back: 0x2a140a, bm: `wood`, sides: 1, led: 0xffb868, li: 0.07 }); S.at(-hw + 0.2, z, PI / 2, () => B.box(`wood`, 0x4a2814, 0, 0.22, 0, 1.66, 0.44, 0.38, 0.008)); }
    // cut-case stacks
    for (let [x, z, n] of [[-2.2, 1.2, 3], [2.4, 1.8, 3]]) { S.sh(x, z, 1.9, 1.5); S.blk(x, z, 1.2, 0.8, 0.8); S.at(x, z, 0.12 * Math.sign(x), () => { for (let j = 0; j < n; j++) for (let i = 0; i < 3; i++) (B.box(`paint`, [0xb08a5c, 0x7a1c1c, 0x2a3a2a][(i + j) % 3], -0.38 + i * 0.38 + (h2(i, j) - 0.5) * 0.02, 0.13 + j * 0.262, 0, 0.36, 0.255, 0.5, 0.004), B.quad(`atl`, 0xffffff, -0.38 + i * 0.38, 0.13 + j * 0.262, 0.262, 0.2, 0.2, { uv: cell((i * 3 + j) % 8, 2) })); B.at(0, 0, 0.1, 0, () => S.stock(`spirits`, 1.05, 0.79, 0, x * 7 + 50)); B.at(0, 0, -0.12, 0, () => S.stock(`wine`, 1.05, 0.79, 0, x * 7 + 55)); }); }
    S.track(-1, 5.8, 1, 5.8, 3.4, 0, () => 0);
    for (let x of [-5.6, -2.7, 0, 2.7, 5.4]) for (let z of [5.2, -3.4]) S.spotHead(x, S.yc + 0.06, z, x, 0.3, z - 0.2, 0x1a1414, 0xffd8a8, 1, 0.55, 0.05);
    for (let [x, z] of [[-2.2, 1.6], [2.4, 2.2], [0, 1.5], [0, 3.6], [5.2, 1]]) S.spotHead(x, S.yc + 0.06, z, x, 0.3, z - 0.3, 0x1a1414, 0xffd8a8, 1.3, 0.55, 0.05);
    (S.neon(`SPIRITS`, 0xffa63a, -5.6, 2.45, -hd + 0.01, 0, 1.9), S.neon(`COLD BEER`, 0xff3a6a, 5.6, 2.45, -hd + 0.01, 0, 1.9), S.camDome(3, 0), S.plant(-hw + 0.5, hd - 0.5, 1.2, 0x2a1810));
  };

  F.armory = (S) => {
    let { B, hw, hd } = S, we = -S.h / 2 + 2.5;
    S.openCeil(0x55595c, 0x1a1b1d);
    // gun wall backing: steel slat in an oak frame, washed from above
    (B.box(`feat`, S.st.feat.col, -0.6, G0 + 2.05, -hd + 0.06, 7.2, 2.3, 0.12, 0.004), B.box(`wood`, 0x5a3a20, -0.6, G0 + 3.24, -hd + 0.09, 7.44, 0.12, 0.2, 0.01), B.box(`wood`, 0x5a3a20, -0.6, G0 + 0.86, -hd + 0.09, 7.44, 0.1, 0.2, 0.01)); for (let s of [-1, 1]) B.box(`wood`, 0x5a3a20, -0.6 + s * 3.66, G0 + 2.05, -hd + 0.09, 0.12, 2.3, 0.2, 0.01, { g: 1 });
    B.box(`satin`, 0x2a2c28, -0.6, G0 + 0.4, -hd + 0.24, 7.3, 0.8, 0.44, 0.006); for (let i = 0; i < 9; i++) (B.box(`steel`, 0x4a4e4a, -3.84 + i * 0.81, G0 + 0.4, -hd + 0.465, 0.77, 0.7, 0.014, 0.005), B.box(`chrome`, 0x9a9ea2, -3.84 + i * 0.81, G0 + 0.62, -hd + 0.48, 0.14, 0.016, 0.014, 0.004));
    B.at(-0.6, 0, -hd + 0.26, 0, () => S.stock(`ammo`, 7.0, G0 + 0.81, 0, 77));
    S.track(-4, -hd + 1.35, 2.8, -hd + 1.35, 3.55, 6, (x) => [x, 1.9, -hd + 0.1], { c: 0xfff2dc, i: 1.2, wide: 0.5 });
    let top = S.counter(0, we, 5.8, { front: `metal`, plate: 0x3c4238, col: 0x24281f, mt: `satin`, top: 0x4a3420, tm: `wood`, edge: 0x6a6e66, pos: -2.3 });
    S.caseTop(0.7, top, we + 0.02, 3.4, () => { for (let i = 0; i < 8; i++) B.at(-1.45 + i * 0.41, 0.034, 0.03, 0.25, () => { if (i % 3 === 2) { for (let k = 0; k < 3; k++) B.box(`satin`, 0x1a1b1d, -0.08 + k * 0.08, 0.02, 0, 0.045, 0.025, 0.2, 0.006, { ry: 0.1 * k }); } else (B.box(`steel`, i & 1 ? 0x8a8c90 : 0x1c1d20, 0, 0.026, 0, 0.21, 0.03, 0.032, 0.005), B.box(`satin`, i % 4 === 0 ? 0x5a4a30 : 0x141416, 0.068, 0.02, 0.05, 0.05, 0.028, 0.11, 0.008, { ry: -0.25 }), B.box(`satin`, 0x141416, 0.01, 0.02, 0.028, 0.06, 0.012, 0.03, 0.003)); B.quad(`paint`, 0xf4f0e4, 0, 0.006, 0.15, 0.09, 0.05, { rx: -PI / 2 }); }); });
    S.light({ t: `p`, x: 0.7, y: top + 0.26, z: we + 0.1, c: 0xfff4e0, i: 0.18, r: 1.5, s: 0.08, w: 0.4, ns: !0 });
    // stacked crates, stencilled
    for (let e = 0; e < 3; e++) { let z = -1.6 + e * 1.85, x = -S.m / 2 + 1.25; S.sh(x, z, 1.7, 2); S.blk(x, z, 1.1, 1.4, 0.7); let cr = (y, w, h, d, ry, c) => B.at(x, G0 + y, z, ry, () => { (B.box(`wood`, c, 0, h / 2, 0, w, h, d, 0.006), [-1, 1].forEach((s) => { (B.box(`wood`, 0x3a4028, 0, h / 2, s * (d / 2 - 0.1), w + 0.03, h + 0.012, 0.09, 0.006), B.box(`satin`, 0x1a1a18, w / 2 + 0.02, h * 0.62, s * 0.26, 0.02, 0.05, 0.1, 0.005)); }), B.quad(`atl`, 0xffffff, w / 2 + 0.004, h * 0.5, 0, 0.26, 0.26, { ry: PI / 2, uv: cell(3 + e, 6) })); }); (cr(0, 1.1, 0.68, 1.4, 0, 0x4a5230), e !== 1 && cr(0.69, 0.92, 0.6, 1.16, 0.14, 0x556038)); }
    // left wall: target boards and vests rail, right: safe
    (S.frame(`gen`, 11, -hw, 2.1, -1.6, PI / 2, 0.9, 0.9, 0x5a3a20, `wood`), S.frame(`gen`, 10, -hw, 2.15, 0.35, PI / 2, 1.3, 1.0, 0x5a3a20, `wood`), S.frame(`gen`, 11, -hw, 2.1, 2.2, PI / 2, 0.9, 0.9, 0x5a3a20, `wood`));
    S.lettering(`ZONE 6 ARMORY`, `LICENSED TO KNOW A GUY`, 0xd8d0b8, hw - 0.01, 2.75, 3.3, -PI / 2, 2.6);
    S.shelves(hw, 3.3, -PI / 2, 2.6, [0.5, 0.95, 1.4, 1.85], 0.4, [`ammo`, `ammo`, `ammo`, `box`], { mt: `steel`, col: 0x5a5e58, sides: 1 });
    for (let [x, z] of [[-4.6, 0.3], [-1.2, 1.4], [2, 1.4], [-1.2, 3.6], [2, 3.6]]) S.pendant(x, z, 3.0, { kind: `cone`, col: 0x2f3a2c, r: 0.26, c: 0xffeccc, i: 1.35 });
    (S.neon(`OPEN`, 0xff4a2a, -4.2, 2.35, hd - 0.02, PI, 1.3), S.clock(-5.4, 2.6, -hd, 0), S.camDome(0, -1.4), S.bin(-hw + 0.4, hd - 0.4, 0x3a4030));
  };

  F.clinic = (S) => {
    let { B, hw, hd } = S, we = -S.h / 2 + 2.5;
    grid(S, [-3.9, 0, 3.9], [-2.6, 2.2], 1.2, 0.6, 0xf4faff); (S.vent(-1.9, 0), S.vent(2, 0), S.camDome(0, 0));
    let top = S.counter(0, we, 5.8, { front: `panel`, col: 0xf0f2ee, mt: `satin`, in: 0x8ec4b4, top: 0xf4f4f0, edge: 0x6ab09c, kick: 0x9ae8d0 });
    for (let i = 0; i < 2; i++) B.at(1.2 + i * 0.4, top, we + 0.25, 0.1, () => (B.box(`satin`, 0xd8f0ea, 0, 0.09, 0, 0.24, 0.17, 0.01, 0.003, { rx: -0.25 }), B.quad(`paint`, [0xf4f0e8, 0x9ad0c4][i], 0, 0.1, 0.008, 0.2, 0.13, { rx: -0.25 })));
    (B.cyl(`gloss`, 0xd8f0f4, 2.3, top + 0.08, we + 0.2, 0.032, 0.036, 0.15, 14), B.cyl(`satin`, 0xf6f6f4, 2.3, top + 0.18, we + 0.2, 0.012, 0.016, 0.05, 10));
    // back wall: lit cross, records, sink run
    B.at(0, G0 + 2.45, -hd, 0, () => { (B.box(`satin`, 0xf4f6f4, 0, 0, 0.03, 1.5, 1.5, 0.05, 0.02)); for (let [w, h] of [[1.0, 0.34], [0.34, 1.0]]) (B.box(`em`, 0x1fa888, 0, 0, 0.075, w, h, 0.05, 0.012)); });
    for (let s of [-1, 1]) S.light({ t: `p`, x: s * 0.4, y: G0 + 2.45, z: -hd + 0.5, c: 0x4ae0c0, i: 0.2, r: 3, s: 0.15, w: 0.4, ns: !0 });
    for (let s of [-1, 1]) { S.shelves(s * 2.9, -hd, 0, 2.6, [1.5, 1.85, 2.2], 0.28, [`med`, `med`, `med`], { mt: `satin`, col: 0xf4f6f4, sides: 1, back: 0xdce8e4, led: 0xf0fbff, li: 0.06 }); B.box(`glass`, 0xe0f4f4, s * 2.9, G0 + 2.05, -hd + 0.32, 2.6, 1.1, 0.008, 0); B.at(s * 2.9, G0, -hd, 0, () => { (B.box(`satin`, 0xf0f2ee, 0, 0.45, 0.24, 2.66, 0.88, 0.46, 0.006), B.box(`stone`, 0xe4e8e4, 0, 0.91, 0.25, 2.7, 0.04, 0.5, 0.008)); for (let i = 0; i < 4; i++) (B.box(`satin`, 0xf8faf8, -0.98 + i * 0.655, 0.45, 0.475, 0.63, 0.78, 0.016, 0.006), B.cyl(`chrome`, 0xc0c4c8, -0.98 + i * 0.655, 0.76, 0.5, 0.006, 0.006, 0.16, 8, { rz: PI / 2 })); }); }
    B.at(2.9, G0 + 0.93, -hd + 0.27, 0, () => { (B.box(`steel`, 0xc4c8cc, 0, 0.002, 0, 0.5, 0.012, 0.36, 0.004), B.box(`satin`, 0x6a6e70, 0, 0.009, 0, 0.42, 0.004, 0.28, 0), B.tube(`chrome`, 0xd0d4d8, [[0, 0, -0.14], [0, 0.26, -0.14], [0, 0.31, -0.09], [0, 0.3, -0.02], [0, 0.24, 0]], 0.012, 8)); });
    // dispensary cabinet
    let cx = -S.m / 2 + 0.95; S.blk(cx, 0.4, 0.78, 4.8, 2.1); S.sh(cx, 0.4, 1.4, 5.3);
    S.at(cx, 0.4, PI / 2, () => { (B.box(`satin`, 0xf4f6f4, 0, 0.36, 0, 4.8, 0.72, 0.78, 0.008), B.box(`satin`, 0xf4f6f4, 0, 2.08, 0, 4.8, 0.08, 0.78, 0.008), B.box(`satin`, 0xe4ece8, 0, 1.4, -0.36, 4.8, 1.4, 0.04, 0)); for (let i = 0; i < 6; i++) (B.box(`satin`, 0xf8faf8, -2 + i * 0.8, 0.38, 0.395, 0.77, 0.62, 0.016, 0.008), B.cyl(`chrome`, 0xc0c4c8, -2 + i * 0.8, 0.6, 0.42, 0.006, 0.006, 0.2, 8, { rz: PI / 2 })); for (let i = 0; i < 7; i++) B.box(`steel`, 0xc4c8cc, -2.4 + i * 0.8, 1.4, 0.37, 0.03, 1.36, 0.03, 0.004); for (let j = 0; j < 4; j++) { let y = 0.74 + j * 0.34; (B.box(`glass`, 0xd0ece8, 0, y - 0.008, 0, 4.72, 0.012, 0.66, 0), B.box(`steel`, 0xc4c8cc, 0, y - 0.008, 0.32, 4.72, 0.014, 0.012, 0.002), B.at(0, 0, 0.24, 0, () => S.stock(`med`, 4.6, y, 0, 90 + j)), B.at(0, 0, 0.02, 0, () => S.stock(`med`, 4.6, y, 0, 120 + j))); } B.box(`glass`, 0xe4f8f8, 0, 1.4, 0.385, 4.74, 1.34, 0.006, 0); B.box(`em`, 0xf0fbff, 0, 2.035, 0.3, 4.7, 0.008, 0.03, 0); });
    for (let i = 0; i < 6; i++) S.light({ t: `p`, x: cx + 0.3, y: G0 + 1.7, z: 0.4 - 2 + i * 0.8, c: 0xf0fbff, i: 0.12, r: 2.2, s: 0.08, w: 0.4, ns: !0 });
    // exam bay
    let bx = S.m / 2 - 1.45, bz = 0.8; S.blk(bx, bz, 0.75, 1.9, 0.7, 0.5); S.sh(bx, bz, 1.4, 2.5);
    S.at(bx, bz, 0, () => { (B.box(`satin`, 0xe8ecea, 0, 0.32, 0.05, 0.56, 0.56, 1.5, 0.02)); for (let i = 0; i < 3; i++) (B.box(`satin`, 0xf6f8f6, -0.285, 0.34, -0.43 + i * 0.48, 0.016, 0.42, 0.44, 0.006), B.cyl(`chrome`, 0xc0c4c8, -0.3, 0.46, -0.43 + i * 0.48, 0.006, 0.006, 0.16, 8, { rx: PI / 2 })); (B.pad(`leather`, 0x2a8a80, 0, 0.68, 0.28, 0.72, 0.13, 1.4, 0.045), B.pad(`leather`, 0x2a8a80, 0, 0.82, -0.66, 0.72, 0.12, 0.72, 0.045, { rx: 0.42 }), B.box(`paint`, 0xf6f8fa, 0, 0.75, 0.3, 0.5, 0.004, 1.42, 0.001), B.pad(`fabric`, 0xf0f4f6, 0, 0.98, -0.8, 0.46, 0.1, 0.3, 0.05, { rx: 0.42 }), B.box(`steel`, 0xc0c4c8, 0, 0.14, 1.05, 0.5, 0.03, 0.26, 0.008)); });
    S.at(bx - 0.9, -0.15, 0, () => { for (let i = 0; i < 5; i++) { let a = (i / 5) * 2 * PI; (B.box(`chrome`, 0xc0c4c8, Math.sin(a) * 0.13, 0.06, Math.cos(a) * 0.13, 0.025, 0.02, 0.26, 0.005, { ry: a }), B.cyl(`satin`, 0x141416, Math.sin(a) * 0.25, 0.025, Math.cos(a) * 0.25, 0.024, 0.024, 0.026, 10, { rz: PI / 2, ry: a })); } (B.cyl(`chrome`, 0xc8ccd0, 0, 1.05, 0, 0.012, 0.014, 1.98, 10), B.tube(`chrome`, 0xc8ccd0, [[-0.17, 1.96, 0], [-0.15, 2.02, 0], [0, 2.04, 0], [0.15, 2.02, 0], [0.17, 1.96, 0]], 0.007, 6), B.pad(`gloss`, 0xd0e6f0, -0.16, 1.78, 0, 0.13, 0.26, 0.05, 0.024), B.quad(`atl`, 0xffffff, -0.16, 1.78, 0.04, 0.09, 0.12, { uv: cell(7, 5) }), B.tube(`gloss`, 0xe8f4f8, [[-0.16, 1.65, 0], [-0.15, 1.3, 0.05], [0, 1.0, 0.12], [0.3, 0.9, 0.3], [0.6, 0.98, 0.55]], 0.004, 5), B.box(`satin`, 0xe4e8e6, 0.02, 1.25, 0.05, 0.12, 0.18, 0.1, 0.01), B.quad(`scr:vit`, 0xc8c8c8, 0.02, 1.27, 0.102, 0.09, 0.06, { uv: [0, 0, 1, 1] })); }); S.sh(bx - 0.9, -0.15, 0.7, 0.7);
    (S.tv(`vit`, hw - 0.02, 1.95, -0.5, -PI / 2, 0.8), S.frame(`gen`, 8, hw, 1.9, 0.9, -PI / 2, 0.7, 0.9, 0xf0f2ee), S.frame(`gen`, 9, hw, 1.9, 2.0, -PI / 2, 0.6, 0.8, 0xf0f2ee), S.frame(`gen`, 7, -4.9, 2.1, -hd, 0, 0.9, 0.9, 0xf0f2ee), S.clock(4.9, 2.4, -hd, 0));
    // curtain on a ceiling track
    B.tube(`chrome`, 0xc8ccd0, [[hw - 0.05, G0 + 2.6, 2.55], [bx - 0.6, G0 + 2.6, 2.55], [bx - 1.2, G0 + 2.6, 2.2], [bx - 1.25, G0 + 2.6, 1.2]], 0.012, 6); for (let i = 0; i < 26; i++) { let t = i / 25, x = hw - 0.1 - t * 1.1; B.cyl(`fabric`, i & 1 ? 0x9ad0c4 : 0xa8dcd0, x, G0 + 1.5, 2.55 + (i & 1 ? 0.03 : -0.03), 0.034, 0.042, 2.12, 8); }
    (S.bench(-2.6, hd - 0.36, PI, 1.7, 0x2a8a80), S.plant(-hw + 0.45, hd - 0.45, 1.15), S.bin(hw - 0.35, 3.2, 0xe8ecea), S.rollStool(bx - 0.95, 1.2, 0x2a8a80));
    S.lettering(`PEACHTREE CLINIC`, `WALK-INS WELCOME`, 0x1c7a68, 0, 2.95, hd - 0.02, PI, 2.4, `Georgia, serif`);
  };

  /* barbershops: L0 keeps the original chair line */
  F.barber = (S) => {
    let { B, hw, hd, st, m, h } = S, L0 = -m / 2 + 0.5, N = h >= 14.5 ? 3 : 2, z0 = h >= 14.5 ? -2.2 : -1.6, we = -h / 2 + 2.5;
    for (let i = 0; i < N; i++) { let z = z0 + i * 2.5; (S.barberChair(L0 + 2.05, z, PI / 2, st.seat, { trim: st.piping, metal: st.hwc }), S.station(-hw, z, PI / 2, st, i), S.mirror(-hw, 1.78, z, PI / 2, 1.22, 1.52, st.mf, st.mfm || `wood`, 0.075, st.bulb === 0 ? 0 : 6));
      S.at(L0 + 2.05, z, 0, () => { S.sh(0, 0, 0, 0); B.box(`satin`, 0x141416, 0, 0.007, 0, 1.45, 0.012, 1.5, 0.004); });
      st.bulb === 0 && B.at(-hw, G0 + 2.68, z, PI / 2, () => (B.box(`chrome`, st.hwc ?? 0xc8a050, 0, 0, 0.06, 1.1, 0.03, 0.03, 0.006), B.box(`em`, 0xffe8c8, 0, -0.002, 0.08, 1.06, 0.022, 0.016, 0)));
      st.bulb === 0 && S.light({ t: `p`, x: -hw + 0.25, y: G0 + 2.6, z, c: 0xffe4c0, i: 0.5, r: 4, s: 0.2, w: 0.3, ns: !0 }); }
    for (let i = 0; i < N; i++) S.pendant(L0 + 2.6, z0 + i * 2.5, st.py ?? 2.75, { col: st.pend, mat: st.pmat, r: 0.21, c: 0xffe2bc, i: 1.5, kind: st.pk });
    S.counter(0, we, Math.min(m * 0.52, 5.8), { front: st.front, col: st.cc, in: st.cin, tile: st.ctile, mt: st.cmt, top: st.ctop, edge: st.hwc ?? 0xc8a050 });
    // product wall behind the counter
    S.shelves(0, -hd, 0, Math.min(m * 0.52, 5.8), [1.05, 1.45, 1.85], 0.24, [`bottles`, `bottles`, `bottles`], { col: st.shelf ?? st.cab, mt: st.cm || `wood`, led: 0xffe0b0, li: 0.08 });
    S.neon(st.neon[0], st.neon[1], 0, 2.78, -hd, 0, 2.5);
    // waiting side
    S.bench(hw - 0.33, h / 2 - 3.2, -PI / 2, 2.4, st.bench);
    for (let k = 0; k < 4; k++) S.frame(`gen`, k, hw, 1.95, -1.55 + k * 1.02, -PI / 2, 0.78, 0.78, st.mf, `wood`);
    S.frame(`gen`, 6, hw, 1.95, h / 2 - 3.2, -PI / 2, 1.0, 1.0, st.mf, `wood`);
    S.tv(`tv`, hw - 0.02, 2.72, -0.05, -PI / 2, 1.35, 0.14);
    let gx = Math.min(1.8, hw - 3.2); st.drop ? grid(S, [gx], [-1.2, 2.4], 0.6, 1.2, 0xfff0dc) : S.track(gx, -hd + 1, gx, hd - 1, S.yc - 0.55, 6, (x, z, i) => i & 1 ? [hw, 1.6, z] : [x + 0.4, G0, z], { c: 0xffeacc, i: 1.05, wide: 0.6 });
    // cape hooks, magazine table, towel warmer
    S.at(hw - 1.55, h / 2 - 3.2, 0, () => 0); S.lowTable(hw - 1.5, h / 2 - 3.2, PI / 2, 0.9, 0.42, st.cab); for (let k = 0; k < 3; k++) B.box(`atl`, 0xffffff, hw - 1.5 + (h2(k, 2) - 0.5) * 0.12, G0 + 0.45 + k * 0.006, h / 2 - 3.45 + k * 0.24, 0.21, 0.006, 0.28, 0, { uv: cell(6 + (k & 1), 7), ry: (k - 1) * 0.3 });
    B.at(hw, G0 + 1.55, -hd + 1.5, -PI / 2, () => { B.box(`wood`, st.cab, 0, 0.1, 0.012, 1.2, 0.12, 0.024, 0.006); for (let k = 0; k < 4; k++) (B.tube(`chrome`, st.hwc ?? 0xc8a050, [[-0.45 + k * 0.3, 0.11, 0.02], [-0.45 + k * 0.3, 0.09, 0.07], [-0.45 + k * 0.3, 0.13, 0.085]], 0.007, 6), k < 3 && [0, 1, 2, 3].forEach((q) => B.cyl(`fabric`, k === 1 ? st.seat : 0x17181a, -0.45 + k * 0.3 - 0.06 + q * 0.04, -0.33, 0.065 + (q & 1) * 0.02, 0.018, 0.034, 0.86, 8))); });
    S.plant(hw - 0.45, -hd + 0.5, 1.2, st.pot); S.plant(hw - 0.45, hd - 0.45, 0.95, st.pot); S.clock(-hw, 2.95, z0 + 1.25, PI / 2, 0.17, st.mf); S.bin(-hw + 0.35, z0 - 1.6, 0x1c1d1f);
    S.lettering(st.name, st.sub, st.nc, 0, S.yc > 4 ? 3.4 : 3.135, hd - 0.02, PI, S.yc > 4 ? 2.9 : 1.7, st.font);
    S.pole(2.05, 2.1, h / 2 + 0.2);
    // hung baffle canopy over the chairs with a warm line of light, and a runner down the middle
    { let x0 = -hw + 0.5, x1 = L0 + 3.9, zc = z0 + (N - 1) * 1.25, ln = N * 2.5 + 0.7, y = S.yc - (S.yc > 4 ? 0.95 : 0.3), n = 11;
      for (let k = 0; k < n; k++) B.box(`wood`, st.canopy ?? 0x8a5c36, x0 + ((x1 - x0) * k) / (n - 1), y, zc, 0.035, 0.16, ln, 0.005, { g: 1 });
      for (let e of [-0.36, 0.36]) { B.box(`satin`, 0x17181a, (x0 + x1) / 2, y + 0.1, zc + e * ln, x1 - x0, 0.03, 0.05, 0.004); for (let q of [0.06, 0.94]) B.cyl(`satin`, 0x17181a, x0 + (x1 - x0) * q, (y + 0.1 + S.yc) / 2, zc + e * ln, 0.005, 0.005, S.yc - y - 0.1, 5); }
      let q = x0 + ((x1 - x0) * 5.5) / 10; B.box(`em`, 0xffdcae, q, y - 0.03, zc, 0.05, 0.012, ln - 0.1, 0); for (let k = 0; k < N * 2; k++) S.R.lights.push({ t: `a`, x: q, y: y - 0.1, z: zc + ((k + 0.5) / (N * 2) - 0.5) * ln, hx: 0.03, hz: 0.5, c: Z.rgb(0xffe0ba), i: 0.42, s: 0.3 });
      S.refl.push([q, zc, 0.03, ln / 2, y - 0.03, 0.95, 0.8, 0.6]); }
    { let R0 = st.runner || [st.seat, 0xe0d2b4, 0x17181a], x = 0.9, z = 1.1, w = 1.5, l = 5.2; B.box(`fabric`, R0[0], x, G0 + 0.01, z, w, 0.014, l, 0.004); for (let k = 0; k < 3; k++) { let a = 0.07 + k * 0.075, c = R0[1 + (k & 1)]; for (let s of [-1, 1]) (B.box(`fabric`, c, x + s * (w / 2 - a), G0 + 0.0175, z, k ? 0.02 : 0.045, 0.002, l - a * 2, 0), B.box(`fabric`, c, x, G0 + 0.0175, z + s * (l / 2 - a), w - a * 2, 0.002, k ? 0.02 : 0.045, 0)); } for (let k = -5; k < 6; k++) (B.box(`fabric`, R0[1], x, G0 + 0.0176, z + k * 0.42, 0.24, 0.002, 0.24, 0, { ry: PI / 4 }), B.box(`fabric`, R0[2], x, G0 + 0.0186, z + k * 0.42, 0.13, 0.002, 0.13, 0, { ry: PI / 4 })); }
    // swept hair by the first chair
    for (let k = 0; k < 26; k++) B.box(`fabric`, 0x0c0908, L0 + 2.7 + h2(k, 1) * 0.7, G0 + 0.009, z0 + 0.2 + h2(k, 2) * 1.0, 0.03 + h2(k, 3) * 0.03, 0.006, 0.012, 0.002, { ry: h2(k, 4) * 6 });
  };

  F.tattoo = (S) => {
    let { B, hw, hd, st, m, h } = S, N = 2, we = -h / 2 + 2.5, dx = Math.min(5, m * 0.31);
    if (st.open) S.openCeil(st.duct, 0x141416);
    // salon hang on both long walls
    let R = Z.rng(m * 7 + h), hang = (x, ry, za, zb, seed) => { for (let j = 0; j < 2; j++) { let z = za; for (let i = 0; z < zb - 0.4; i++) { let w = [0.62, 0.84, 0.7, 0.56][Math.floor(h2(seed + j, i) * 4)], q = z + w / 2 + 0.05; if (q + w / 2 > zb) break; S.frame(`ink`, (i * 5 + j * 7 + seed) % 16, x, 1.58 + j * 0.92 + (h2(i, j + seed) - 0.5) * 0.06, q, ry, w, 0.78, st.fc[(i + j) % st.fc.length], st.fm || `satin`, 0.05); z = q + w / 2 + 0.05 + 0.06; } } };
    hang(hw, -PI / 2, -h * 0.34, h / 2 - 1.4, 3); hang(-hw, PI / 2, -h * 0.3, h / 2 - 1.2, 11);
    for (let i = 0; i < N; i++) { let cx = -m / 2 + 3.1 + i * dx, z = 0.2; (S.tatChair(cx, z, 0, st.seat), S.tatCart(cx + 1.08, z - 0.25, 0.15, st.hwc ?? 0xc8a050), S.armLamp(cx - 0.85, z - 0.72, cx + 0.05, 0, z + 0.05), S.rollStool(cx + 0.78, z + 0.55));
      // half-height divider behind each bay
      B.at(cx, G0, z - 1.35, 0, () => { (B.box(st.dm || `wood`, st.div, 0, 0.72, 0, 2.2, 1.44, 0.05, 0.008), B.box(`steel`, 0x8a8c90, 0, 1.455, 0, 2.22, 0.03, 0.07, 0.005)); for (let s of [-1, 1]) B.box(`steel`, 0x8a8c90, s * 0.95, 0.02, 0, 0.06, 0.03, 0.4, 0.006); }); S.blk(cx, z - 1.35, 2.2, 0.05, 1.44); S.sh(cx, z - 1.35, 2.6, 0.5);
      S.spotHead(cx + 0.4, S.yc - (st.open ? 0.5 : -0.05), z + 1.3, cx, G0 + 0.4, z, 0x17181a, 0xfff2e4, 1.5, 0.5); }
    S.counter(0, we, Math.min(m * 0.52, 5.8), { front: st.front, col: st.cc, in: st.cin, tile: st.ctile, mt: st.cmt, top: st.ctop, edge: st.hwc ?? 0xb0b4b8 });
    let top = G0 + 1.125; S.caseTop(1.2, top, we + 0.03, 1.5, () => { for (let i = 0; i < 6; i++) B.at(-0.6 + i * 0.24, 0.034, 0.02, 0, () => { (B.pad(`fabric`, st.seat, 0, 0.02, 0, 0.18, 0.05, 0.3, 0.02, { n: 3 })); for (let k = 0; k < 5; k++) (B.sph(`chrome`, k & 1 ? 0xd8b050 : 0xe0e4e8, (k % 2) * 0.07 - 0.035, 0.05, -0.1 + k * 0.05, 0.008, 8)); }); });
    // ink library
    S.shelves(0, -hd, 0, Math.min(m * 0.5, 5.4), [1.1, 1.4, 1.7, 2.0], 0.18, [`bottles`, `bottles`, `bottles`, `bottles`], { col: st.shelf ?? 0x1a1a1c, mt: st.sm || `wood`, led: st.led ?? 0xffe0c0, li: 0.07 });
    S.neon(st.neon[0], st.neon[1], 0, 2.95, -hd, 0, 2.7);
    st.open ? (S.track(hw - 1.6, -hd + 1, hw - 1.6, hd - 0.8, S.yc - 0.6, 7, (x, z) => [hw, 1.9, z], { c: 0xffeedc, i: 0.95, wide: 0.55 }), S.track(-hw + 1.6, -hd + 1, -hw + 1.6, hd - 0.8, S.yc - 0.6, 6, (x, z) => [-hw, 1.9, z], { c: 0xffeedc, i: 0.95, wide: 0.55 }), S.pendant(0, we + 0.2, 2.7, { col: st.pend, r: 0.26, c: 0xffe0c0, i: 1.2 }), S.pendant(-1.7, we + 0.2, 2.7, { col: st.pend, r: 0.26, c: 0xffe0c0, i: 1.2 }), S.pendant(1.7, we + 0.2, 2.7, { col: st.pend, r: 0.26, c: 0xffe0c0, i: 1.2 }))
      : (S.ledLine(-hw + 1.5, 1.9, hw - 1.5, 1.9, S.yc - 0.35, st.lc ?? 0xffffff, 1.1), S.ledLine(-hw + 1.5, -1.9, hw - 1.5, -1.9, S.yc - 0.35, st.lc ?? 0xffffff, 1.1), [-1, 1].forEach((s) => { for (let k = 0; k < 4; k++) S.spotHead(s * (hw - 1.3), S.yc + 0.05, -hd + 1.6 + k * (hd * 2 - 3) / 3, s * hw, 1.9, -hd + 1.6 + k * (hd * 2 - 3) / 3, 0x17181a, 0xfff2e8, 0.8, 0.55); }));
    // curtain by the back corner
    for (let k = 0; k < 14; k++) B.cyl(`fabric`, st.curt, -hw + 0.3 + k * 0.105, G0 + 1.32, -hd + 1.5 + (k & 1 ? 0.035 : -0.035), 0.046, 0.058, 2.62, 9); B.cyl(`chrome`, 0x9a9ea2, -hw + 0.95, G0 + 2.66, -hd + 1.5, 0.014, 0.014, 1.9, 8, { rz: PI / 2 });
    S.bench(hw - 0.33, h / 2 - 3, -PI / 2, 2.4, st.bench); S.lowTable(hw - 1.5, h / 2 - 3, PI / 2, 0.9, 0.45, st.cab ?? 0x1c1a1a); for (let k = 0; k < 2; k++) B.box(`atl`, 0xffffff, hw - 1.5, G0 + 0.455 + k * 0.006, h / 2 - 3.15 + k * 0.28, 0.23, 0.01, 0.3, 0.001, { uv: cell(6 + k, 7), ry: 0.2 - k * 0.5 });
    if (st.rug) { B.box(`fabric`, st.rug[0], 0.4, G0 + 0.01, hd - 2.9, 2.9, 0.014, 2, 0.004); for (let k = 0; k < 3; k++) for (let s of [-1, 1]) (B.box(`fabric`, st.rug[1 + (k % 2)], 0.4, G0 + 0.0175, hd - 2.9 + s * (0.9 - k * 0.12), 2.7 - k * 0.24, 0.002, 0.05, 0), B.box(`fabric`, st.rug[1 + (k % 2)], 0.4 + s * (1.33 - k * 0.12), G0 + 0.0175, hd - 2.9, 0.05, 0.002, 1.84 - k * 0.24, 0)); }
    (S.plant(-hw + 0.5, hd - 0.5, 1.25, st.pot ?? 0x1c1c1e), S.plant(hw - 0.5, -hd + 0.5, 1.1, st.pot ?? 0x1c1c1e), S.bin(-hw + 0.4, -hd + 2.2));
    S.mirror(hw - 0.005, 1.35, -hd + 1.15, -PI / 2, 0.7, 1.9, st.fc[0], `satin`, 0.05);
    S.lettering(st.name, st.sub, st.nc, 0, S.yc > 4 ? 3.4 : 3.135, hd - 0.02, PI, S.yc > 4 ? 2.9 : 1.7, st.font);
  };

  F.clothing = (S) => {
    let { B, hw, hd, st, m, h } = S, we = -h / 2 + 2.5, L0 = -m / 2 + 0.5, R0 = m / 2 - 0.5, F0 = h / 2 - 0.5, B0 = -h / 2 + 0.5, C = st.cols, mm = st.rackc ?? 0xc4c8cc;
    S.openCeil(st.duct, st.joist ?? 0x141416);
    S.rack(L0 + 1.1, 1.2, 3, 2, C, mm); S.rack(R0 - 1.1, 1.2, 3, 5, C, mm); h > 15 && S.rack(L0 + 1.1, -2.4, 2.4, 9, C, mm);
    let wx = m / 2 - 2.1, dk = [0x1a2438, 0x3a3f28, 0x1b1c20, 0x35506f];
    (S.mannequin(-wx, F0 - 1.1, 0, C[0], dk[0], 0, { print: 1 }), S.mannequin(-wx + 1.1, F0 - 1.1, 0.3, C[2], dk[1], 1, { print: 4 }), S.mannequin(wx, F0 - 1.1, 0, C[1], dk[2], 0, { print: 7 }), S.mannequin(wx - 1.1, F0 - 1.1, -0.3, C[3], dk[3], 1, { print: 2 }));
    // face-out bars above the racks, shelving below
    for (let s of [-1, 1]) for (let z of [-0.05, 1.2, 2.45]) { let x = s * hw; B.at(x, G0, z, -s * PI / 2, () => { (B.box(`feat`, S.st.feat.col, 0, 1.72, 0.02, 1.14, 1.75, 0.035, 0.006), B.tube(`chrome`, mm, [[-0.42, 2.38, 0.03], [-0.42, 2.38, 0.3], [0.42, 2.38, 0.3], [0.42, 2.38, 0.03]], 0.011, 7), B.box(`wood`, st.wood, 0, 1.02, 0.17, 1.14, 0.03, 0.32, 0.006)); for (let e of [-0.22, 0.22]) S.garment(e, 1.72, 0.2, (h2(z, e) - 0.5) * 0.14, C[Math.floor(h2(z + s, e) * C.length)], e > 0, 0.45, { print: Math.floor(h2(z, e + s) * 8) }); S.folded(0, 1.036, 0.17, 1.06, 3, z * 7 + s + 30, C); }); }
    // sneaker wall
    let W = m * 0.62; for (let j = 0; j < 4; j++) { let y = 1.02 + j * 0.42; (B.box(`wood`, st.wood, 0, G0 + y - 0.018, -hd + 0.15, W, 0.034, 0.3, 0.006), B.box(`em`, st.led ?? 0xfff0dc, 0, G0 + y - 0.04, -hd + 0.27, W - 0.06, 0.006, 0.014, 0)); let n = Math.floor(W / 0.44); for (let k = 0; k < n; k++) S.shoe(-W / 2 + 0.24 + (k * (W - 0.48)) / (n - 1), G0 + y + 0.001, -hd + 0.15, PI / 2 + 0.55, k * 3 + j * 5); let q = Math.round(W / 1.1); for (let k = 0; k < q; k++) S.light({ t: `p`, x: -W / 2 + ((k + 0.5) * W) / q, y: G0 + y - 0.07, z: -hd + 0.27, c: st.led ?? 0xfff0dc, i: 0.09, r: 1.6, s: 0.05, w: 0.4, ns: !0 }); }
    B.box(`feat`, S.st.feat.col, 0, G0 + 1.65, -hd + 0.012, W + 0.2, 1.75, 0.024, 0.004); B.at(0, 0, -hd + 0.24, 0, () => S.stock(`shoe`, W, G0 + 0.12, 0, 61)); B.box(`wood`, st.wood, 0, G0 + 0.06, -hd + 0.2, W + 0.1, 0.12, 0.4, 0.006); B.at(0, 0, -hd + 0.24, 0, () => S.stock(`shoe`, W, G0 + 0.37, 0, 66));
    S.counter(0, we, Math.min(m * 0.52, 5.8), { front: st.front, col: st.cc, in: st.cin, tile: st.ctile, mt: st.cmt, top: st.ctop, tm: st.ctm, edge: mm, kick: st.kick });
    // display table
    let tz = 1.1; S.sh(0, tz, 2.6, 1.7); S.blk(0, tz, 1.9, 1, 0.88, 0.82); S.at(0, tz, 0, () => { (B.box(`wood`, st.wood, 0, 0.855, 0, 1.9, 0.055, 1.0, 0.01), B.box(`wood`, st.wood, 0, 0.3, 0, 1.76, 0.035, 0.86, 0.006)); for (let a of [-1, 1]) for (let b of [-1, 1]) B.box(`satin`, 0x141416, a * 0.88, 0.42, b * 0.43, 0.05, 0.84, 0.05, 0.006); (S.folded(0, 0.884, 0.2, 1.75, 5, 3, C), S.folded(0, 0.884, -0.22, 1.75, 5, 8, C, PI)); B.at(0, 0, 0.12, 0, () => S.stock(`shoe`, 1.66, 0.318, 0, 71)); });
    // fitting corner
    let fx = R0 - 2.7, fz = B0 + 2.6; S.sh(fx, fz, 2.2, 2.2); (B.cyl(`fabric`, st.plat ?? 0x2b2d33, fx, G0 + 0.06, fz, 0.72, 0.74, 0.12, 48, { b: 0.012 }), B.lathe(`chrome`, mm, fx, G0 + 0.012, fz, [[0.75, 0], [0.752, 0.012], [0.745, 0.024]], 48));
    for (let [a, o] of [[0, 0], [0.62, -1], [-0.62, 1]]) S.mirror(fx + o * 1.02, 1.28, fz - 1.02 + Math.abs(o) * 0.3 - 0.03, a, 0.92, 2.2, st.mf ?? 0x17171a, `satin`, 0.045);
    for (let k = 0; k < 18; k++) B.cyl(`fabric`, st.curt, hw - 0.05 - (k & 1 ? 0.05 : 0.11), G0 + 1.3, fz - 0.9 + k * 0.1, 0.045, 0.056, 2.5, 9); B.cyl(`chrome`, mm, hw - 0.09, G0 + 2.58, fz - 0.05, 0.013, 0.013, 2, 8, { rx: PI / 2 });
    S.lettering(`FITTING`, ``, st.nc2 ?? 0x1c1c1e, hw, 2.85, fz, -PI / 2, 1.1);
    // lighting: tracks washing the racks, shoe wall and table
    let y = S.yc - 0.75; for (let s of [-1, 1]) S.track(s * (hw - 2.5), -hd + 1.2, s * (hw - 2.5), hd - 0.7, y, 7, (x, z, i) => i & 1 ? [s * (hw - 0.9), 1.1, z] : [s * hw, 2.0, z], { col: st.trk ?? 0x17181a, c: st.lc ?? 0xfff0dc, i: 1.15, wide: 0.55 });
    S.track(-W / 2, -hd + 2.2, W / 2, -hd + 2.2, y, 6, (x) => [x, 1.6, -hd], { col: st.trk ?? 0x17181a, c: st.lc ?? 0xfff0dc, i: 1.0, wide: 0.5 });
    S.track(-1.4, 2.6, 1.4, 2.6, y, 4, (x, z, i) => [x * 0.8, 0.9, i & 1 ? tz : 5], { col: st.trk ?? 0x17181a, c: st.lc ?? 0xfff0dc, i: 1.4, wide: 0.6 });
    S.neon(st.neon[0], st.neon[1], -hw, 3.25, 0, PI / 2, 2.6); S.lettering(st.name, st.sub, st.nc, 0, 3.05, -hd, 0, 3.4, st.font);
    if (st.rug) { for (let [x, z, ry] of [[-2.4, 4.3, 0.1], [2.6, 3.9, -0.12]]) B.at(x, G0 + 0.01, z, ry, () => { B.box(`fabric`, st.rug[0], 0, 0, 0, 2.2, 0.014, 1.4, 0.004); for (let k = 0; k < 4; k++) for (let s of [-1, 1]) (B.box(`fabric`, st.rug[1 + (k % 3)], 0, 0.0075, s * (0.62 - k * 0.09), 2.05 - k * 0.18, 0.002, 0.035, 0), B.box(`fabric`, st.rug[1 + (k % 3)], s * (1.02 - k * 0.09), 0.0075, 0, 0.035, 0.002, 1.26 - k * 0.18, 0)); for (let k = -3; k < 4; k++) B.box(`fabric`, st.rug[1 + ((k + 3) % 3)], k * 0.2, 0.0076, 0, 0.12, 0.002, 0.12, 0, { ry: PI / 4 }); }); }
    S.sofa(-hw + 1.5, -hd + 0.62, 0, 1.7, st.sofa ?? 0x3a2418, { mt: `leather` }); S.plant(-hw + 0.4, -hd + 0.45, 1.2, st.pot); S.plant(hw - 0.45, hd - 0.4, 1.2, st.pot);
    for (let k = 0; k < 3; k++) S.frame(`gen`, [12, 13, 14][k], -hw + 0.85 + k * 0.72 * (m > 20 ? 1 : 0.9), 2.0, -hd, 0, 0.56, 0.56, st.mf ?? 0x17171a);
  };
  Z.fitouts = F;

  const wd = 0x8a5a34;
  Z.styles = {
    eastside_mart: { k: `mart`, floor: FL.vct(0xdad3c2, 0x3a8288, 0.1), wall: WL.paint(0xefe8d6), wall2: WL.tile(0x2f7f86, 0.15, 0.15, 0xcfc8b8), ceil: CL.drop(), feat: { ...WL.slat(0xe8e0cc) }, trim: 0xe8e2d2, base: 0x2a2c2e, rail: 0xd8542a, sill: 0xe8e2d2, railMat: `satin`, crown: 0, ev: 0.3 },
    atl_wings: { k: `wings`, floor: FL.tile(0xe4ddcf, 0x1a1a1c, 0.305, 0, 1), wall: WL.paint(0xe8cf9a), wall2: WL.tile(0xf0ebe0, 0.2, 0.1, 0x6a6258), wh: 1.35, ceil: CL.tin(0x3a3634), trim: 0x1c1b1b, base: 0x17171a, rail: 0xb8241c, sill: 0x1c1b1b, railMat: `satin`, ev: 0.26 },
    bankhead_liquor: { k: `liquor`, floor: FL.plank(0x7a5236, 0.19, 1.5), wall: WL.paint(0x3a2a30), wall2: WL.wood(0x5a3420, 0.12), wh: 1.0, ceil: CL.plaster(0x2e2628), trim: 0x3a2014, sill: 0x4a2814, rail: 0x4a2814, railMat: `wood`, ev: 0.17 },
    zone6_armory: { k: `armory`, yc: 4.3, floor: FL.conc(0x9a958a, 0.4), wall: WL.cinder(0xa8a794), wall2: WL.cinder(0x4a5242), wh: 1.25, ceil: CL.dark(), feat: { ...WL.slat(0x3a3e3a, 0.45) }, trim: 0x2a2e26, base: 0x1c1f1a, rail: 0x2a2e26, sill: 0x3a3e34, railMat: `satin`, crown: 0, ev: 0.2 },
    peachtree_clinic: { k: `clinic`, floor: FL.plank(0xc8bfae, 0.23, 1.22, 0.3), wall: WL.paint(0xe6efea), wall2: WL.tile(0xa8d4c8, 0.3, 0.1, 0xe8ece8), wh: 1.2, ceil: CL.drop(), trim: 0xf4f6f4, base: 0x5a9a8c, rail: 0xf4f6f4, sill: 0xf0f2f0, railMat: `satin`, crown: 0, ev: 0.34 },

    kutz_lines: { k: `barber`, yc: 3.62, drop: 0, floor: FL.tile(0xe2ddd2, 0x1a1a1d, 0.46, 0, 1, 0x3a3836), wall: WL.paint(0xe4dccb), wall2: WL.wood(0x4a2818, 0.1), featOn: `l`, feat: WL.brick(0x8e4a38), wh: 1.0, ceil: CL.tin(0x2a2624), trim: 0x3a2014, rail: 0x3a2014, sill: 0x3a2014, railMat: `wood`, seat: 0x8a1418, piping: 0xe8dcc8, cab: 0x3a1e12, top: 0xe4ded0, mf: 0x2a160c, pend: 0x17181a, front: `panel`, cc: 0x3a1e12, cin: 0x4a2818, ctop: 0xe4ded0, bench: 0x23262d, neon: [`FRESH CUTS`, 0x5a9cff], pot: 0x8a1418, name: `KUTZ & LINES`, sub: `FADES · LOCS · BRAIDS · BEARDS`, nc: 0x8a1418, ev: 0.24 },
    bankhead_fades: { k: `barber`, yc: 3.62, drop: 1, floor: FL.vct(0xe6e0d0, 0x2a6a6a, 0, 1), wall: WL.paint(0xf0e6cc), wall2: WL.tile(0x2a6e6c, 0.2, 0.1, 0xd8d0c0), wh: 1.25, ceil: CL.drop(), trim: 0xf0e8d4, base: 0x1c3a3a, rail: 0xc85a24, sill: 0xf0e8d4, railMat: `satin`, crown: 0, seat: 0x1c5a58, piping: 0xf0e8d4, cab: 0xe8dfc8, cm: `satin`, top: 0x2a2a2c, mf: 0x6a3a1c, hw: 0xc4c8cc, hwc: 0xd0d4d8, towel: 0xc85a24, pend: 0xc85a24, front: `tile`, ctile: 0x2a6e6c, cc: 0xe8dfc8, cmt: `satin`, ctop: 0x2a2a2c, shelf: 0xe8dfc8, bench: 0xa8481c, neon: [`OLD SCHOOL`, 0xff7a2a], pot: 0xc85a24, name: `BANKHEAD FADES`, sub: `OLD SCHOOL CUTS · NEW SCHOOL LINES`, nc: 0x1c4a4a, font: `Georgia, serif`, ev: 0.28 },
    southside_chair: { k: `barber`, yc: 4.3, floor: FL.plank(0xa87c50, 0.2, 1.6), wall: WL.paint(0x2e3236), wall2: WL.slat(0x2e3236), wh: 0, ceil: CL.dark(), trim: 0x1a1b1d, sill: 0x6a4426, featOn: `r`, featFull: 1, feat: WL.wood(0x9a6a40, 0.16), railMat: `wood`, crown: 0, seat: 0xb87a3c, piping: 0x141416, hwc: 0xc89a48, hw: 0xc89a48, cab: 0x1a1a1c, cm: `satin`, top: 0xd8d2c6, mf: 0xb08040, mfm: `chrome`, bulb: 0, pend: 0xb08a40, pmat: `chrome`, py: 2.8, front: `slat`, cc: 0x9a6a40, ctop: 0x1c1c1e, shelf: 0x8a5a34, bench: 0x6a3a1c, neon: [`CHAIR CO.`, 0xffc46a], pot: 0x1c1c1e, name: `SOUTHSIDE CHAIR CO.`, sub: `LOCS · TWISTS · TAPERS`, nc: 0xd8a85a, ev: 0.2 },

    needle_crown: { k: `tattoo`, yc: 4.3, open: 1, floor: FL.conc(0x8a8078, 0.3), wall: WL.paint(0x4a2a3a), wall2: WL.bead(0x2a161e), wh: 1.0, ceil: CL.dark(), trim: 0x1c1014, rail: 0x1c1014, sill: 0x3a2018, railMat: `satin`, crown: 0, duct: 0x5a4a44, seat: 0x4a1220, fc: [0xb08a40, 0x17131a, 0x6a3a1c], front: `panel`, cc: 0x2a161e, cin: 0x3a1e2a, cmt: `satin`, ctop: 0x17151a, hwc: 0xc89a48, div: 0x3a1c14, pend: 0x8a6a30, neon: [`TATTOO`, 0xff5aa8], curt: 0x5a1424, artc: 0x9a948a, bench: 0x4a1220, rug: [0x5a1a20, 0xc8a060, 0x1c2430], shelf: 0x3a1c14, name: `NEEDLE & CROWN`, sub: `CUSTOM INK · WALK-INS WELCOME`, nc: 0xc89a48, font: `Georgia, serif`, ev: 0.22 },
    black_peach: { k: `tattoo`, yc: 3.62, floor: FL.tile(0x26262a, 0x000000, 0.6, 0, 0, 0x5a5654), wall: WL.paint(0xe0a88c), wall2: WL.bead(0xf0dccc), wh: 1.1, ceil: CL.plaster(0xf0e2d6), trim: 0xf4e8dc, rail: 0xf4e8dc, sill: 0xf4e8dc, railMat: `satin`, seat: 0x17171a, fc: [0x17171a, 0x17171a, 0xb08a50], front: `tile`, ctile: 0x17171a, cc: 0x17171a, cmt: `satin`, ctop: 0xf0e4da, hwc: 0xc8965a, div: 0xf0dccc, dm: `satin`, neon: [`BLACK PEACH`, 0xff8a5a], lc: 0xfff0e2, curt: 0x17171a, bench: 0x17171a, rug: [0xd89a7c, 0xf0dccc, 0x17171a], shelf: 0xf4e8dc, sm: `satin`, pot: 0x17171a, name: `BLACK PEACH`, sub: `BLACKWORK · SCRIPT · SLEEVES`, nc: 0x17171a, ev: 0.27 },
    slime_ink: { k: `tattoo`, yc: 4.3, open: 1, floor: FL.conc(0xb4b4b0, 0.24), wall: WL.paint(0xe8ebe8), wall2: WL.tile(0xf0f4f2, 0.15, 0.15, 0x8a9490), wh: 1.5, ceil: CL.dark(), trim: 0x1c1f1e, rail: 0x1c1f1e, sill: 0x1c1f1e, railMat: `satin`, crown: 0, duct: 0xa8b0ac, seat: 0x1c4a38, fc: [0x1c1f1e, 0xe4e8e4], front: `metal`, plate: 0x8a9490, cc: 0x2a2e2c, cmt: `satin`, ctop: 0xe8ecea, div: 0xe4eae6, dm: `satin`, led: 0xd0ffe0, pend: 0x1c1f1e, neon: [`INK LAB`, 0x4aff8a], curt: 0x2a4a3e, bench: 0x1c3a30, shelf: 0xe4e8e4, sm: `satin`, name: `EDGEWOOD INK LAB`, sub: `FINE LINE & COLOR`, nc: 0x1c3a30, ev: 0.32 },

    drip_city: { k: `clothing`, yc: 4.3, floor: FL.conc(0xb8b4ac, 0.28), wall: WL.paint(0xf0eeea), feat: WL.slat(0x1c1c1f, 0.42), ceil: CL.dark(), trim: 0x1c1c1f, sill: 0x1c1c1f, base: 0x1c1c1f, crown: 0, railMat: `satin`, wood: 0x2a2a2d, cols: [0x7a1418, 0x16264a, 0xb9b5ac, 0x1b1c20, 0xd8d4ca, 0x9a2a1c, 0x2a2c30, 0x55585c], front: `slat`, cc: 0x1c1c1f, ctop: 0xe4e2dc, kick: 0xff3a30, neon: [`DRIP CITY`, 0xff3a34], curt: 0x7a1418, name: `DRIP CITY`, sub: `TEES · DENIM · SNEAKERS`, nc: 0x9a1c18, sofa: 0x1c1c1f, pot: 0x1c1c1f, plat: 0x7a1418, lc: 0xfff6ec, ev: 0.32 },
    westside_threads: { k: `clothing`, yc: 4.3, floor: FL.plank(0xc89a64, 0.09, 1.1, 0.4), wall: WL.paint(0x2a4a7a), wall2: WL.paint(0xe4e2da), wh: 1.0, feat: WL.wood(0xb88a58, 0.14), ceil: CL.dark(), trim: 0xe4e2da, rail: 0xe8a81c, sill: 0xe4e2da, base: 0x1c2a44, crown: 0, railMat: `satin`, duct: 0x2a4a7a, wood: 0xa87848, cols: [0x1c3a78, 0xe0a81c, 0xd8d6ce, 0x16181c, 0x4a78b0, 0x7a2018, 0x2a5a4a, 0x8a8c90], front: `panel`, cc: 0x1c3460, cin: 0x2a4a7a, cmt: `satin`, ctop: 0xb88a58, ctm: `wood`, neon: [`THREADS`, 0x4aa8ff], curt: 0x1c3460, name: `WESTSIDE THREADS`, sub: `HOODIES · JERSEYS · KICKS`, nc: 0xf0e8d0, sofa: 0x1c3460, pot: 0xe0a81c, plat: 0x1c3460, ev: 0.25 },
    peach_vintage: { k: `clothing`, yc: 4.3, floor: FL.plank(0x8a5c38, 0.14, 1.8, 0.46), wall: WL.brick(0x94503c, 0xa89c8a), feat: WL.wood(0x7a4e2c, 0.16), ceil: CL.dark(), trim: 0x3a2214, sill: 0x4a2c1a, base: 0x3a2214, crown: 0, railMat: `wood`, duct: 0x6a5a48, wood: 0x6a4224, rackc: 0xb08a48, cols: [0x7a2a1c, 0xc88a2c, 0x3a4a2c, 0x5a3418, 0x8a6a48, 0x1c3040, 0xa85a2c, 0x4a1c1c, 0xc8b894], front: `slat`, cc: 0x6a4224, ctop: 0x3a2214, ctm: `wood`, neon: [`VINTAGE`, 0xffa84a], curt: 0x5a6a3a, name: `YOUNG PEACH`, sub: `FLANNEL · LEATHER · VARSITY`, nc: 0xe8d4a8, font: `Georgia, serif`, rug: [0x7a2a1c, 0xd8b070, 0x1c3040, 0xe8d8b8], sofa: 0x6a3818, pot: 0xa85a2c, plat: 0x5a3418, lc: 0xffdcb0, mf: 0x5a3a1c, ev: 0.19 },
    southside_fit: { k: `clothing`, yc: 4.3, floor: FL.tile(0xe4ddd0, 0, 0.8, 0, 0, 0xb0a898), wall: WL.paint(0xe8dcc4), wall2: WL.paint(0x2a4034), wh: 1.05, feat: WL.slat(0xe0d4bc, 0.45), ceil: CL.dark(), trim: 0xf0e6d0, rail: 0xc89a48, sill: 0xf0e6d0, base: 0x1c2c24, crown: 0, railMat: `satin`, duct: 0xb0904c, wood: 0xa87c4c, rackc: 0xc89a48, cols: [0x2a4034, 0xd8c8a4, 0x8a1c1c, 0x17181a, 0xc89a48, 0xe8e2d4, 0x5a4030, 0x3a4a6a], front: `tile`, ctile: 0x2a4a3a, cc: 0x2a4034, cmt: `satin`, ctop: 0xf0e8d8, neon: [`FIT & SOLE`, 0xffd04a], curt: 0x2a4034, name: `FIT & SOLE`, sub: `FULL FITS · SNEAKERS · CHAINS`, nc: 0x1c2c24, sofa: 0x2a4034, pot: 0xc89a48, plat: 0x2a4034, trk: 0xf0e6d0, mf: 0xc89a48, ev: 0.27 },
  };
})(z6i);

//HIDE_BEGIN
/* hideouts: real rooms behind the old partitions, one mood per crew */
(function (Z) {
  const { FL, WL, CL, cell, h2, rgb } = Z, PI = Math.PI, G0 = 0.25, P = Z.Room.prototype, F = {};
  Object.assign(P, {
    // straight wall with openings. ax `x`: spans x at z = pos; face +1/-1 = normal direction; hole {c,w,y0,y1}
    wallRun(k, ax, pos, a, b, face, holes = [], o = {}) {
      let { B, st, yc } = this, X = ax === `x`, ry = X ? (face > 0 ? 0 : PI) : face > 0 ? PI / 2 : -PI / 2, wh = o.wh ?? 0, k2 = o.k2, tr = o.trim ?? st.trim, bb = o.base ?? st.base ?? tr, y1 = o.y1 ?? yc;
      let q = (key, s0, s1, ya, yb) => { let w = s1 - s0, c = (s0 + s1) / 2; if (w < 0.02 || yb - ya < 0.02) return; B.quad(key, st[key].col, X ? c : pos, (ya + yb) / 2, X ? pos : c, w, yb - ya, { ry, sx: Math.max(1, Math.round(w / 0.32)), sy: Math.max(1, Math.round((yb - ya) / 0.32)), u0: (X ? c : -c) * (X && face < 0 ? -1 : !X && face < 0 ? -1 : 1), v0: (ya + yb) / 2 - G0 }); };
      let band = (s0, s1, ya, yb) => { if (wh && ya < G0 + wh && yb > G0 + wh) (q(k2, s0, s1, ya, G0 + wh), q(k, s0, s1, G0 + wh, yb)); else q(wh && yb <= G0 + wh + 0.01 ? k2 : k, s0, s1, ya, yb); };
      let bar = (m, c, s, y, w, h, d, r = 0.006) => B.at(X ? s : pos, y, X ? pos : s, ry, () => B.box(m, c, 0, 0, d / 2, w, h, d, r));
      let foot = (s0, s1) => { let w = s1 - s0, c = (s0 + s1) / 2; if (w < 0.03) return; (bar(`satin`, bb, c, G0 + 0.065, w, 0.13, 0.018), wh && (bar(st.railMat || `satin`, st.rail ?? tr, c, G0 + wh, w, 0.06, 0.026), bar(st.railMat || `satin`, st.rail ?? tr, c, G0 + wh + 0.036, w, 0.016, 0.036))); };
      let s = a, H = [...holes].sort((u, v) => u.c - v.c);
      for (let h of H) {
        let l = h.c - h.w / 2, r = h.c + h.w / 2, dr = h.y0 <= G0 + 0.02; (band(s, l, G0, y1), foot(s, l));
        dr || (band(l, r, G0, h.y0), foot(l, r)); band(l, r, h.y1, y1);
        for (let e of [l - 0.05, r + 0.05]) bar(`satin`, tr, e, ((dr ? G0 : h.y0 - 0.05) + h.y1 + 0.05) / 2, 0.11, h.y1 + 0.05 - (dr ? G0 : h.y0 - 0.05), 0.03, 0.007);
        bar(`satin`, tr, h.c, h.y1 + 0.055, h.w + 0.26, 0.12, 0.036, 0.008);
        dr || (bar(`satin`, tr, h.c, h.y0 - 0.02, h.w + 0.28, 0.035, 0.1, 0.008), bar(`satin`, tr, h.c, h.y0 - 0.075, h.w + 0.16, 0.07, 0.022, 0.006));
        s = r;
      }
      (band(s, b, G0, y1), foot(s, b));
      o.crown && bar(`satin`, o.crown, (a + b) / 2, y1 - 0.045, b - a, 0.09, 0.05, 0.012);
    },
    // interior partition: two dressed faces, lined openings, light blockers
    part(ax, pos, a, b, doors, dw, dh, kn, kp, on = {}, op = {}, leaf) {
      let { B, st, yc } = this, X = ax === `x`, tr = st.trim, H = doors.map((c) => ({ c, w: dw - 0.06, y0: G0, y1: dh })), T = 0.12;
      (this.wallRun(kn, ax, pos - T, a, b, -1, H, on), this.wallRun(kp, ax, pos + T, a, b, 1, H, op));
      let s = a, bl = (s0, s1, y0, y1) => s1 - s0 > 0.02 && (X ? B.block((s0 + s1) / 2, (y0 + y1) / 2, pos, s1 - s0, y1 - y0, 0.2) : B.block(pos, (y0 + y1) / 2, (s0 + s1) / 2, 0.2, y1 - y0, s1 - s0));
      for (let h of H) {
        let l = h.c - h.w / 2, r = h.c + h.w / 2; (bl(s, l, G0, yc), bl(l, r, h.y1, yc), (s = r));
        for (let e of [l + 0.012, r - 0.012]) X ? B.box(`satin`, tr, e, (G0 + dh) / 2, pos, 0.026, dh - G0, 0.26, 0.004) : B.box(`satin`, tr, pos, (G0 + dh) / 2, e, 0.26, dh - G0, 0.026, 0.004);
        X ? B.box(`satin`, tr, h.c, dh - 0.012, pos, h.w, 0.026, 0.26, 0.004) : B.box(`satin`, tr, pos, dh - 0.012, h.c, 0.26, 0.026, h.w, 0.004);
        X ? B.box(`wood`, st.thr ?? 0x5a3a22, h.c, G0 + 0.008, pos, h.w, 0.014, 0.26, 0.004) : B.box(`wood`, st.thr ?? 0x5a3a22, pos, G0 + 0.008, h.c, 0.26, 0.014, h.w, 0.004);
      }
      bl(s, b, G0, yc);
      // free ends
      for (let [e, f] of [[a, -1], [b, 1]]) X ? Math.abs(e) < this.hw - 0.1 && B.quad(kp, st[kp].col, e, (G0 + yc) / 2, pos, 0.24, yc - G0, { ry: f > 0 ? PI / 2 : -PI / 2, sy: 10 }) : Math.abs(e) < this.hd - 0.1 && B.quad(kp, st[kp].col, pos, (G0 + yc) / 2, e, 0.24, yc - G0, { ry: f > 0 ? 0 : PI, sy: 10 });
      return this;
    },
    zone(k, x0, z0, x1, z1, y = 0.004) { let w = x1 - x0, d = z1 - z0; this.B.quad(k, this.st[k].col, (x0 + x1) / 2, G0 + y, (z0 + z1) / 2, w, d, { rx: -PI / 2, sx: Math.max(1, Math.round(w / 0.32)), sy: Math.max(1, Math.round(d / 0.32)), u0: (x0 + x1) / 2, v0: -(z0 + z1) / 2 }); },
    // perimeter that matches the exterior openings
    hideShell(o) {
      let { B, st, hw, hd, yc, m, h } = this, H = h / 2, a = Math.min(H * 0.48, H - 3.2), top = Math.min(3, this.c - 1.15), wn = [-a, a].map((c) => ({ c, w: 2.3, y0: 1.3, y1: top }));
      (this.wallRun(st.kl || `wall`, `z`, -hw, -hd, hd, 1, wn, o.l || {}), this.wallRun(st.kr || `wall`, `z`, hw, -hd, hd, -1, wn, o.r || {}));
      let fr = (dw, dh) => { let u = dw / 2 + (m / 2 - dw / 2) * 0.5, w = Math.min(2.1, (m / 2 - dw / 2) * 0.42), t = Math.min(2.95, this.c - 1.1); return [{ c: -u, w, y0: 1.3, y1: t }, { c: 0, w: dw - 0.1, y0: G0, y1: dh }, { c: u, w, y0: 1.3, y1: t }]; };
      (this.wallRun(`wall`, `x`, hd, -hw, hw, -1, fr(o.dw, o.dh), o.f || {}), this.wallRun(`wall`, `x`, -hd, -hw, hw, 1, fr(2.8, 2.95), o.b || {}));
      let n = (v) => Math.max(1, Math.round(v / 0.4)); B.quad(`ceil`, st.ceil.col, 0, yc, 0, hw * 2, hd * 2, { rx: PI / 2, sx: n(hw * 2), sy: n(hd * 2) });
      // daylight pools below the windows
      for (let s of [-1, 1]) for (let c of [-a, a]) this.R.lights.push({ t: `a`, x: s * (hw - 0.1), y: 2.2, z: c, hx: 0.1, hz: 1, c: rgb(0xcfe0f4), i: st.win ?? 0.5, s: 0.8, w: 0.5, ns: !0, r: 5 });
      B.box(`fabric`, st.mat ?? 0x26272a, 0, G0 + 0.016, hd - 0.9, 1.7, 0.016, 1.1, 0.005);
    },
    rug(x, z, w, d, c, ry = 0) { let B = this.B; B.at(x, G0, z, ry, () => { B.box(`fabric`, c[0], 0, 0.013, 0, w, 0.018, d, 0.005); for (let k = 0; k < 4; k++) { let a = 0.07 + k * 0.1; for (let s of [-1, 1]) (B.box(`fabric`, c[1 + (k % 3)], 0, 0.0225, s * (d / 2 - a), w - a * 2, 0.002, k & 1 ? 0.03 : 0.055, 0), B.box(`fabric`, c[1 + (k % 3)], s * (w / 2 - a), 0.0225, 0, k & 1 ? 0.03 : 0.055, 0.002, d - a * 2, 0)); } let n = Math.max(1, Math.floor((d - 1) / 0.55)), q = Math.max(1, Math.floor((w - 1) / 0.55)); if (q > 2) { q = q >> 1; n = n >> 1; } let G = q > 1 || n < 4 && w > 2 ? 1.05 : 0.55; for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) { let X = (j - (q - 1) / 2) * G, Y = (i - (n - 1) / 2) * G; (B.box(`fabric`, c[1 + ((i + j) % 3)], X, 0.0226, Y, 0.3, 0.002, 0.3, 0, { ry: PI / 4 }), B.box(`fabric`, c[0], X, 0.0236, Y, 0.18, 0.002, 0.18, 0, { ry: PI / 4 }), B.box(`fabric`, c[1 + ((i + j + 1) % 3)], X, 0.0246, Y, 0.07, 0.002, 0.07, 0, { ry: PI / 4 })); } for (let s of [-1, 1]) for (let i = 0, e = Math.round(w / 0.05); i < e; i++) B.box(`fabric`, c[1], -w / 2 + ((i + 0.5) * w) / e, 0.007, s * (d / 2 + 0.03), 0.012, 0.004, 0.06, 0); }); },
    floorLamp(x, z, c = 0xffd9a0, sh = 0xe8dcc0) { let B = this.B; this.sh(x, z, 0.6, 0.6); this.at(x, z, 0, () => { (B.lathe(`satin`, 0x17171a, 0, 0, 0, [[0.16, 0], [0.16, 0.02], [0.03, 0.035], [0.012, 0.05]], 20), B.cyl(`satin`, 0x17171a, 0, 0.78, 0, 0.01, 0.01, 1.5, 8), B.lathe(`paint`, sh, 0, 1.6, 0, [[0.21, -0.14], [0.15, 0.14]], 22), B.lathe(`em`, 0xe8b070, 0, 1.6, 0, [[0.145, 0.14], [0.205, -0.14]], 22), B.sph(`em`, c, 0, 1.6, 0, 0.04, 10)); }); this.light({ t: `p`, x, y: G0 + 1.55, z, c, i: 0.95, s: 0.5, w: 0.2, ns: !0, r: 7 }); },
    lamp(x, y, z, c = 0xffd09a) { let B = this.B; B.at(x, y, z, 0, () => { (B.lathe(`gloss`, 0x7a5a3a, 0, 0, 0, [[0.05, 0], [0.075, 0.05], [0.05, 0.13], [0.015, 0.17], [0.012, 0.22]], 16, { crease: 0.3 }), B.lathe(`paint`, 0xe8dcc0, 0, 0.29, 0, [[0.13, -0.08], [0.09, 0.08]], 18), B.lathe(`em`, 0xe8b070, 0, 0.29, 0, [[0.086, 0.08], [0.126, -0.08]], 18)); }); this.light({ t: `p`, x, y: y + 0.3, z, c, i: 0.5, s: 0.3, w: 0.2, ns: !0, r: 5 }); },
    curtain(x, z, ry, w, y0, y1, c, open = 0.34) { let B = this.B; B.at(x, 0, z, ry, () => { B.cyl(`satin`, 0x1c1c1e, 0, y1 + 0.06, 0.09, 0.014, 0.014, w + 0.5, 8, { rz: PI / 2 }); for (let e of [-1, 1]) { B.sph(`satin`, 0x1c1c1e, e * (w / 2 + 0.25), y1 + 0.06, 0.09, 0.028, 8); let n = Math.max(4, Math.round((w * open) / 0.085)); for (let i = 0; i < n; i++) B.cyl(`fabric`, c, e * (w / 2 + 0.12 - i * 0.085), (y0 + y1) / 2 + 0.03, 0.09 + (i & 1 ? 0.026 : -0.02), 0.042, 0.052, y1 - y0 + 0.04, 8); } }); },
    bed(x, z, ry, L, W, c, sheet = 0xe8e2d6, wood = 0x3a2418) { let B = this.B, v = Math.abs(Math.sin(ry)) > 0.7; this.blk(x, z, W, L, 0.55, 0, ry); this.sh(x, z, v ? L + 0.6 : W + 0.6, v ? W + 0.6 : L + 0.6); this.at(x, z, ry, () => { // head at -z
      (B.box(`wood`, wood, 0, 0.2, 0, W, 0.2, L, 0.012), B.box(`wood`, wood, 0, 0.62, -L / 2 + 0.03, W, 0.95, 0.06, 0.012)); for (let i = 0; i < 4; i++) B.pad(`leather`, 0x2a1c16, (i - 1.5) * (W / 4 - 0.02), 0.8, -L / 2 + 0.08, W / 4 - 0.04, 0.5, 0.08, 0.035, { n: 4 });
      (B.pad(`fabric`, sheet, 0, 0.4, 0.03, W - 0.08, 0.24, L - 0.14, 0.08, { n: 8 }), B.pad(`fabric`, c, 0, 0.45, L * 0.13, W + 0.02, 0.2, L * 0.7, 0.07, { n: 10, crown: 0.03 }), B.pad(`fabric`, sheet, 0, 0.5, -L * 0.2, W + 0.03, 0.12, 0.3, 0.05, { n: 6 }));
      for (let s of [-1, 1]) (B.pad(`fabric`, sheet, s * W * 0.23, 0.6, -L / 2 + 0.36, W * 0.4, 0.17, 0.42, 0.08, { rx: -0.35, crown: 0.03 }), B.pad(`fabric`, c, s * W * 0.2, 0.66, -L / 2 + 0.56, W * 0.28, 0.14, 0.34, 0.07, { rx: -0.6, crown: 0.03 })); B.pad(`fabric`, 0x8a7a66, 0.1, 0.565, L * 0.36, W + 0.04, 0.05, 0.5, 0.02, { n: 6, ry: 0.05 }); }); },
    dresser(x, z, ry, w, h, d, c = 0x4a2e1c, n = 3) { let B = this.B; this.blk(x, z, w, d, h, 0, ry); let v = Math.abs(Math.sin(ry)) > 0.7; this.sh(x, z, v ? d + 0.4 : w + 0.4, v ? w + 0.4 : d + 0.4); this.at(x, z, ry, () => { (B.box(`wood`, c, 0, h / 2, 0, w, h - 0.06, d, 0.008), B.box(`wood`, c, 0, h - 0.015, 0, w + 0.05, 0.035, d + 0.03, 0.008)); let q = (h - 0.16) / n; for (let j = 0; j < n; j++) for (let e of w > 1.2 ? [-1, 1] : [0]) { let W = w > 1.2 ? w / 2 - 0.05 : w - 0.06; (B.box(`wood`, c, (e * w) / 4, 0.1 + (j + 0.5) * q, d / 2 + 0.006, W, q - 0.025, 0.02, 0.006), B.cyl(`chrome`, 0xb89a5a, (e * w) / 4, 0.1 + (j + 0.5) * q, d / 2 + 0.035, 0.007, 0.007, 0.16, 8, { rz: PI / 2 })); } }); },
    table(x, z, w, d, h, c, o = {}) { let B = this.B; this.blk(x, z, w, d, h, h - 0.08); this.sh(x, z, w + 0.6, d + 0.6); this.at(x, z, 0, () => { (B.box(o.mt || `wood`, c, 0, h - 0.025, 0, w, 0.05, d, 0.012, w < d ? { g: 1 } : {}), B.box(`wood`, o.ap ?? c, 0, h - 0.1, 0, w - 0.18, 0.1, d - 0.18, 0.004)); for (let a of [-1, 1]) for (let b of [-1, 1]) B.box(o.lm || `wood`, o.leg ?? c, a * (w / 2 - 0.08), (h - 0.05) / 2, b * (d / 2 - 0.08), 0.07, h - 0.05, 0.07, 0.008, { g: 1 }); }); },
    chair(x, z, ry, c = 0x4a2e1c, seat = 0x2a2c30) { let B = this.B; this.sh(x, z, 0.7, 0.7); this.at(x, z, ry, () => { for (let a of [-1, 1]) (B.box(`wood`, c, a * 0.19, 0.22, 0.18, 0.035, 0.44, 0.035, 0.005, { g: 1 }), B.box(`wood`, c, a * 0.19, 0.46, -0.19, 0.035, 0.92, 0.035, 0.005, { g: 1, rx: -0.06 })); (B.box(`wood`, c, 0, 0.42, 0, 0.42, 0.04, 0.42, 0.008), B.pad(`leather`, seat, 0, 0.465, 0, 0.41, 0.06, 0.41, 0.028, { n: 4 })); for (let y of [0.62, 0.75, 0.87]) B.box(`wood`, c, 0, y, -0.2 - (y - 0.46) * 0.06, 0.36, 0.06, 0.018, 0.006); }); },
    // kitchen run along the right wall: fridge, counter, range, uppers
    kitchen(x, zf, z0, z1, zs, o = {}) { let B = this.B, c = o.cab ?? 0x3a4a44, top = o.top ?? 0xd8d2c4, ry = -PI / 2, L = z1 - z0;
      this.blk(x, (z0 + z1) / 2, 0.8, L, 0.9); this.blk(x, zf, 0.86, 0.9, 1.95); this.blk(x, zs, 0.8, 0.8, 0.9); this.sh(x - 0.1, (zf + zs) / 2, 1.5, zs - zf + 1.5);
      this.at(x, zf, ry, () => { (B.box(`steel`, 0xb8bcc0, 0, 1.0, 0, 0.88, 1.92, 0.78, 0.02)); for (let [y, h] of [[1.42, 1.02], [0.47, 0.82]]) { B.box(`steel`, 0xc4c8cc, 0, y, 0.4, 0.86, h, 0.05, 0.014); B.cyl(`chrome`, 0xd0d4d8, -0.36, y, 0.46, 0.012, 0.012, h * 0.6, 8); } for (let i = 0; i < 5; i++) B.box(`paint`, [0xe8c81c, 0xd84a3a, 0xf4f0e4, 0x3a8ac0, 0xf4f0e4][i], -0.05 + (i % 3) * 0.14, 1.5 + (i >> 1) * 0.17, 0.427, 0.09, 0.11, 0.002, 0, { rz: (h2(i, 3) - 0.5) * 0.3 }); });
      this.at(x, (z0 + z1) / 2, ry, () => { let n = Math.round(L / 0.55), w = L / n; (B.box(`satin`, 0x101012, 0, 0.05, -0.04, L, 0.1, 0.72, 0.002), B.box(`satin`, c, 0, 0.48, 0, L, 0.78, 0.78, 0.004), B.box(`stone`, top, 0, 0.888, 0.02, L + 0.02, 0.04, 0.84, 0.01)); for (let i = 0; i < n; i++) { let X = -L / 2 + (i + 0.5) * w; (B.box(`satin`, c, X, 0.42, 0.395, w - 0.02, 0.6, 0.02, 0.006), B.box(`satin`, c, X, 0.42, 0.408, w - 0.14, 0.48, 0.008, 0.004), B.box(`satin`, c, X, 0.8, 0.395, w - 0.02, 0.13, 0.02, 0.006), B.cyl(`chrome`, o.hw ?? 0xc8a050, X, 0.8, 0.425, 0.006, 0.006, 0.13, 8, { rz: PI / 2 }), B.cyl(`chrome`, o.hw ?? 0xc8a050, X + (i & 1 ? -1 : 1) * (w / 2 - 0.07), 0.6, 0.42, 0.006, 0.006, 0.13, 8)); }
        let sx = L * 0.12; (B.box(`steel`, 0x9a9ea2, sx, 0.905, 0.06, 0.66, 0.012, 0.46, 0.004), B.box(`steel`, 0x4a4c50, sx, 0.9122, 0.06, 0.58, 0.002, 0.38, 0), B.tube(`chrome`, 0xd0d4d8, [[sx, 0.9, -0.24], [sx, 1.16, -0.24], [sx, 1.24, -0.18], [sx, 1.22, -0.06], [sx, 1.16, -0.03]], 0.012, 8));
        for (let i = 0; i < 4; i++) B.cyl(`paint`, 0xf0ece2, -L * 0.34, 0.916 + i * 0.013, 0.05, 0.12, 0.09, 0.012, 18); B.box(`satin`, 0x17181a, L * 0.36, 1.03, -0.12, 0.46, 0.26, 0.34, 0.012); B.box(`gloss`, 0x050608, L * 0.36 - 0.05, 1.03, 0.053, 0.32, 0.2, 0.006, 0.003);
        for (let i = 0; i < 5; i++) (B.cyl(`gloss`, [0xc8501c, 0xe8e0d0, 0x5a3a1c, 0x3a5a2a, 0xe8c050][i], -L * 0.18 + i * 0.085, 0.965, -0.28, 0.034, 0.034, 0.11, 12), B.cyl(`satin`, 0x1c1c1e, -L * 0.18 + i * 0.085, 1.03, -0.28, 0.036, 0.036, 0.02, 12)); B.box(`wood`, 0xa87848, -L * 0.1, 0.918, 0.14, 0.34, 0.02, 0.22, 0.006, { ry: 0.2 }); });
      this.at(x, zs, ry, () => { (B.box(`steel`, 0xb4b8bc, 0, 0.45, 0, 0.8, 0.88, 0.78, 0.01), B.box(`gloss`, 0x0c0d0f, 0, 0.42, 0.395, 0.62, 0.38, 0.012, 0.006), B.cyl(`chrome`, 0xd0d4d8, 0, 0.68, 0.43, 0.011, 0.011, 0.64, 8, { rz: PI / 2 }), B.box(`gloss`, 0x121315, 0, 0.9, 0, 0.8, 0.03, 0.78, 0.006), B.box(`steel`, 0xa8acb0, 0, 1.0, -0.36, 0.8, 0.18, 0.06, 0.008)); for (let a of [-1, 1]) for (let b of [-1, 1]) (B.lathe(`satin`, 0x26272a, a * 0.19, 0.918, b * 0.17, [[0.1, 0], [0.105, 0.012], [0.085, 0.012]], 18), B.cyl(`satin`, 0x101012, a * 0.3 - 0.06 * b, 0.82, 0.4, 0.02, 0.024, 0.03, 12, { rx: PI / 2 })); (B.lathe(`steel`, 0x8a8c90, -0.19, 0.932, 0.17, [[0.0, 0.004], [0.11, 0.004], [0.115, 0.14], [0.12, 0.145]], 22), B.tube(`satin`, 0x141416, [[-0.31, 1.04, 0.17], [-0.42, 1.06, 0.2], [-0.52, 1.06, 0.22]], 0.012, 7)); });
      // uppers either side of the window
      for (let [a, b] of o.up || []) this.at(x + 0.22, (a + b) / 2, ry, () => { let w = b - a, n = Math.max(1, Math.round(w / 0.5)), q = w / n; B.box(`satin`, c, 0, 1.92, 0, w, 0.8, 0.34, 0.005); for (let i = 0; i < n; i++) { let X = -w / 2 + (i + 0.5) * q; (B.box(`satin`, c, X, 1.92, 0.178, q - 0.015, 0.78, 0.02, 0.006), B.box(`satin`, c, X, 1.92, 0.191, q - 0.13, 0.64, 0.008, 0.004), B.cyl(`chrome`, o.hw ?? 0xc8a050, X + (i & 1 ? -1 : 1) * (q / 2 - 0.05), 1.66, 0.205, 0.006, 0.006, 0.12, 8)); } B.box(`em`, 0xffe0b0, 0, 1.508, 0.05, w - 0.1, 0.008, 0.03, 0); });
      for (let [a, b] of o.up || []) this.light({ t: `p`, x: x - 0.02, y: G0 + 1.46, z: (a + b) / 2, c: 0xffdcaa, i: 0.4, r: 3, s: 0.12, w: 0.3, ns: !0 });
    },
    // planning table, rifle wall, cash, safe: matches the kept weapon models
    ops(e, r, i, a, o = {}) {
      let B = this.B, c = o.c ?? 0x6a4a30; this.table(e, r, 3, 1.25, 0.86, c, { leg: 0x1c1c1f, lm: `satin` });
      this.at(e, r, 0, () => { let y = 0.862; B.box(`fabric`, 0x26302a, 0.05, y, 0, 1.5, 0.006, 0.86, 0.002);
        for (let k = 0; k < 2; k++) (B.box(`paint`, 0xb08a5c, -1.12 + k * 0.1, y + 0.12, -0.2 + k * 0.42, 0.5, 0.24, 0.32, 0.004, { ry: 0.12 - k * 0.2 }), B.box(`satin`, 0xc8b078, -1.12 + k * 0.1, y + 0.1202, -0.2 + k * 0.42, 0.05, 0.242, 0.322, 0.002, { ry: 0.12 - k * 0.2 }));
        for (let k = 0; k < 9; k++) { let X = -0.42 + (k % 3) * 0.17, Y = y + 0.022 + Math.floor(k / 3) * 0.032, q = (h2(k, 4) - 0.5) * 0.16; (B.box(`paint`, 0x7a9a70, X, Y, -0.22, 0.15, 0.03, 0.068, 0.002, { ry: q }), B.box(`paint`, 0xe8e2c8, X, Y, -0.22, 0.03, 0.0305, 0.0685, 0, { ry: q })); }
        (B.box(`satin`, 0xd8dade, 0.12, y + 0.045, -0.24, 0.22, 0.08, 0.24, 0.012), B.box(`em`, 0x2a8a4a, 0.12, y + 0.06, -0.119, 0.09, 0.024, 0.002, 0), B.box(`steel`, 0x4a4c50, 0.12, y + 0.09, -0.26, 0.17, 0.012, 0.14, 0.003));
        (B.box(`satin`, 0x17181a, 0.45, y + 0.012, -0.26, 0.34, 0.018, 0.24, 0.005), B.box(`satin`, 0x17181a, 0.45, y + 0.13, -0.4, 0.34, 0.23, 0.012, 0.004, { rx: -0.2 }), B.quad(`scr:cam`, 0xb0b8b8, 0.45, y + 0.13, -0.392, 0.31, 0.2, { rx: -0.2, uv: [0, 0, 1, 1] })); for (let k = 0; k < 4; k++) B.box(`atl`, 0xffffff, 0.86 + (k % 2) * 0.15, y + 0.03 + (k >> 1) * 0.06, -0.38, 0.13, 0.056, 0.1, 0.002, { uv: cell(3 + k, 6), ry: 0.05 * k }); });
      // slat board behind the rifles
      B.at(i - a * 0.05, G0 + 1.81, r + 0.5, (a * PI) / 2, () => { (B.box(`satin`, o.slat ?? 0x1e2022, 0, 0, 0.015, 3.5, 1.95, 0.03, 0.004)); for (let k = 0; k < 14; k++) B.box(`satin`, o.slat ?? 0x26292b, 0, -0.9 + k * 0.139, 0.036, 3.46, 0.112, 0.02, 0.006); for (let s of [-1, 1]) (B.box(`wood`, c, s * 1.77, 0, 0.035, 0.06, 2.05, 0.07, 0.008, { g: 1 }), B.box(`wood`, c, 0, s * 1.0, 0.035, 3.6, 0.06, 0.07, 0.008)); for (let k = 0; k < 4; k++) for (let s of [-1, 1]) B.box(`steel`, 0x8a8c90, s * 0.32, -0.57 + k * 0.42, 0.09, 0.02, 0.03, 0.12, 0.003); B.box(`em`, 0xffe6c8, 0, 1.05, 0.13, 3.2, 0.014, 0.03, 0); });
      for (let k = -1; k < 2; k++) this.light({ t: `p`, x: i + a * 0.2, y: G0 + 2.8, z: r + 0.5 + k * 1.1, c: 0xffe8cc, i: 0.35, r: 4, s: 0.15, w: 0.2, ns: !0 });
      let sx = e + (e > 0 ? 2.15 : -2.15); if (o.safe !== 0) { this.blk(sx, r, 1.18, 1.12, 1.42); this.sh(sx, r, 1.7, 1.7); this.at(sx, r, 0, () => { (B.box(`satin`, o.safe ?? 0x2a3a34, 0, 0.73, 0, 1.16, 1.38, 1.08, 0.03), B.box(`satin`, 0x0c0d0e, 0, 0.03, 0, 1.0, 0.06, 0.94, 0.004), B.box(`satin`, o.safe ?? 0x2a3a34, 0, 0.74, 0.55, 1.0, 1.22, 0.05, 0.02), B.box(`chrome`, 0xc8a050, 0, 0.74, 0.577, 0.9, 1.12, 0.002, 0.001), B.box(`satin`, o.safe ?? 0x2a3a34, 0, 0.74, 0.578, 0.88, 1.1, 0.004, 0.001)); (B.cyl(`chrome`, 0xd0d4d8, -0.12, 0.92, 0.6, 0.06, 0.07, 0.04, 26, { rx: PI / 2 }), B.cyl(`satin`, 0x101012, -0.12, 0.92, 0.622, 0.045, 0.045, 0.01, 22, { rx: PI / 2 })); for (let k = 0; k < 3; k++) B.tube(`chrome`, 0xd0d4d8, [[0.14, 0.72, 0.62], [0.14 + Math.sin(k * 2.094) * 0.14, 0.72 + Math.cos(k * 2.094) * 0.14, 0.64]], 0.012, 8); B.sph(`chrome`, 0xd0d4d8, 0.14, 0.72, 0.625, 0.03, 12); for (let y of [0.35, 1.12]) B.cyl(`chrome`, 0x9a9ea2, 0.53, y, 0.56, 0.025, 0.025, 0.16, 10); }); }
      (this.boxes(e - 1.0, r + 0.0, 0.2, 0), 0);
    },
    speaker(x, y, z, ry, h = 0.9, acc = 0xd8a83a) { let B = this.B, w = h * 0.46; B.at(x, y, z, ry, () => { (B.box(`satin`, 0x141517, 0, h / 2, 0, w, h, h * 0.4, 0.014), B.box(`fabric`, 0x1c1d20, 0, h / 2, h * 0.2 + 0.004, w - 0.04, h - 0.05, 0.012, 0.004)); for (let [q, r] of [[0.3, 0.17], [0.68, 0.1]]) (B.lathe(`satin`, acc, 0, q * h, h * 0.2 + 0.012, [[r * h, 0], [r * h * 0.86, 0.008], [r * h * 0.3, -0.004], [0, 0.01]], 24, { rx: PI / 2, crease: 0.3 }), B.lathe(`chrome`, 0x8a8c90, 0, q * h, h * 0.2 + 0.01, [[r * h, 0], [r * h * 1.08, 0.004], [r * h * 1.08, 0.012], [r * h, 0.012]], 24, { rx: PI / 2 })); }); },
    shelfUnit(x, z, ry, w, h, d, c, kinds, seed = 1) { let B = this.B, n = kinds.length, q = (h - 0.1) / n; this.blk(x, z, w, d * 0.5, h, 0, ry); this.at(x, z, ry, () => { for (let s of [-1, 1]) B.box(`wood`, c, (s * (w - 0.03)) / 2, h / 2, 0, 0.03, h, d, 0.004, { g: 1 }); B.box(`wood`, c, 0, h / 2, -d / 2 + 0.008, w, h, 0.012, 0); for (let j = 0; j <= n; j++) B.box(`wood`, c, 0, 0.07 + j * q, 0, w, 0.03, d, 0.004); kinds.forEach((k, j) => k && B.at(0, 0, 0.02, 0, () => this.stock(k, w - 0.1, 0.087 + j * q, 0, seed * 7 + j, q - 0.08))); }); },
  });
  const beams = (S, c, ax, n, w = 0.16, h = 0.2) => { let { B, hw, hd, yc } = S; for (let i = 0; i < n; i++) { let t = ((i + 0.5) / n) * 2 - 1; ax === `x` ? B.box(`wood`, c, 0, yc - h / 2, t * hd, hw * 2, h, w, 0.012) : B.box(`wood`, c, t * hw, yc - h / 2, 0, w, h, hd * 2, 0.012, { g: 1 }); } };
  const can = (S, xs, zs, c = 0xffe2b8, i = 1) => { for (let x of xs) for (let z of zs) { let y = S.yc; (S.B.lathe(`satin`, 0xf0ece2, x, y - 0.006, z, [[0.085, 0.004], [0.105, 0], [0.105, 0.008]], 20), S.B.cyl(`em`, c, x, y - 0.003, z, 0.082, 0.082, 0.003, 18)); S.light({ t: `a`, x, y: y - 0.01, z, hx: 0.08, hz: 0.08, c, i: 1.5 * i, s: 0.5, refl: 1, em: 0.9 }); } };

  /* brick duplex: warm plaster, oak floor, brown leather, green kitchen */
  F.eastside = (S) => {
    let { B, hw, hd, yc } = S, H = 9.03;
    S.hideShell({ dw: 3.2, dh: 3.05, l: { crown: S.st.trim }, r: { crown: S.st.trim }, f: { crown: S.st.trim }, b: { crown: S.st.trim } });
    (S.zone(`floor`, -hw, -hd, 1.85, hd), S.zone(`floorT`, 1.85, 0, hw, hd), S.zone(`floorC`, 1.85, -hd, hw, 0));
    let W = { wh: 1.05, k2: `wall2`, crown: S.st.trim };
    S.part(`z`, -1.85, -hd, hd, [-4.5, 4.4], 2.4, 2.88, `wallL`, `wall`, { crown: S.st.trim }, W);
    S.part(`z`, 1.85, -hd, hd, [-4.5, 4.4], 2.4, 2.88, `wall`, `wallK`, W, {});
    S.part(`x`, 0, -hw, -1.97, [-4.9], 2.1, 2.88, `wallB`, `wallL`, {}, {}); S.part(`x`, 0, 1.97, hw, [4.9], 2.1, 2.88, `wallC`, `wallK`, {}, {});
    // hall
    S.rug(0.05, 6.1, 1.5, 4.6, [0x6a1f1c, 0xc8a468, 0x1c2430, 0xe0d2b4]); S.rug(0, -4.2, 1.4, 5.4, [0x6a1f1c, 0xc8a468, 0x1c2430, 0xe0d2b4]);
    for (let z of [-6.4, -1.2, 2.4, 7]) S.pendant(0, z, yc - 0.55, { kind: `globe`, r: 0.12, c: 0xffd9a4, i: 1.1 });
    for (let [x, z, ry, n] of [[-1.73, -7.4, PI / 2, 12], [-1.73, -1.6, PI / 2, 13], [1.73, -7.6, -PI / 2, 14], [1.73, -1.4, -PI / 2, 0], [1.73, 1.2, -PI / 2, 1], [1.73, 7.4, -PI / 2, 2]]) S.frame(`gen`, n, x, 1.75, z, ry, 0.72, 0.72, 0x2a1a10, `wood`);
    // living room
    let lx = -5.015; S.rug(lx + 0.05, 4.4, 3, 4, [0x23303c, 0xc8a468, 0x8a3a24, 0xe0d2b4]);
    S.sofa(-7.5, 4.4, PI / 2, 3.6, 0x6a3a20, { pil: [0xc88a3c, 0x23303c, 0x8a3a24] });
    S.lowTable(lx, 4.4, PI / 2, 1.9, 1.1, 0x5a3a22, { h: 0.52 });
    S.sofa(-4.4, 7.95, PI, 2, 0x6a3a20, { pil: [0x23303c] });
    S.tv(`tv`, -1.99, 1.6, 2.1, -PI / 2, 1.8); B.at(-2.14, G0 + 0.62, 2.1, -PI / 2, () => { B.box(`wood`, 0x4a2e1c, 0, 0, 0, 1.9, 0.26, 0.3, 0.01); for (let e of [-1, 0, 1]) B.box(`wood`, 0x5a3a24, e * 0.62, 0, 0.152, 0.58, 0.2, 0.012, 0.004); B.box(`satin`, 0x141416, 0.3, 0.16, 0, 0.36, 0.06, 0.22, 0.006); B.box(`satin`, 0xe8e8ec, -0.35, 0.155, 0, 0.3, 0.05, 0.2, 0.02); });
    (S.speaker(-2.25, G0, 0.62, -PI / 2, 1), S.speaker(-2.25, G0, 3.0, -PI / 2, 0.01)); S.floorLamp(-7.6, 1.9); S.floorLamp(-7.55, 8.5);
    (S.plant(-7.6, 7.2, 1.2, 0xa8502c), S.curtain(-hw, 4.56, PI / 2, 2.4, 0.5, 3.02, 0x8a3a24)); can(S, [-6.4, -3.6], [1.6, 6.6], 0xffdcae, 0.8);
    for (let k = 0; k < 2; k++) S.frame(`gen`, [13, 12][k], -7.5 + k * 0.85, 1.85, 0.12, 0, 0.7, 0.7, 0x17171a);
    S.shelfUnit(-2.9, 0.32, 0, 1.4, 2.0, 0.34, 0x4a2e1c, [`shoe`, `box`, `bottles`, `box`, `bottles`], 3);
    // kitchen
    S.kitchen(7.56, 1.3, 1.95, 5.05, 5.75, { cab: 0x2f4a40, up: [[1.95, 3.25]] }); S.curtain(hw, 4.56, -PI / 2, 2.4, 1.55, 3.02, 0xe0d2b4, 0.2);
    S.table(4.565, 6.6, 1.75, 1.15, 0.86, 0x8a5c36); for (let [x, z, r] of [[4.1, 7.35, PI], [5, 7.35, PI], [4.1, 5.85, 0], [5, 5.85, 0]]) S.chair(x, z, r, 0x5a3a24, 0x6a1f1c);
    S.pendant(4.565, 6.6, 2.35, { col: 0x2f4a40, r: 0.3, c: 0xffd8a0, i: 1.7 }); can(S, [3.4, 6.2], [2.2, 8.2], 0xffe6c4, 0.9); B.lathe(`gloss`, 0xe8e2d4, 4.75, G0 + 0.86, 6.5, [[0.06, 0], [0.15, 0.07], [0.16, 0.08], [0.14, 0.08], [0.05, 0.01], [0, 0.01]], 24); for (let k = 0; k < 5; k++) B.sph(`gloss`, [0xd88a1c, 0xb81c1c, 0x7a9a1c][k % 3], 4.75 + Math.cos(k * 1.3) * 0.06, G0 + 0.94, 6.5 + Math.sin(k * 1.3) * 0.06, 0.036, 12);
    S.shelves(1.97, 1.6, PI / 2, 1.3, [1.3, 1.7], 0.22, [`box`, `spirits`], { col: 0x8a5c36 }); S.clock(4.9, 2.95, 0.12, 0, 0.17);
    // bedroom
    S.rug(-5.4, -6.9, 3.2, 3, [0x8a7a62, 0x3a3028, 0xe0d2b4, 0x6a1f1c]); S.bed(-6.75, -7.56, PI / 2, 2.35, 1.95, 0x7a2420);
    (S.dresser(-7.6, -2.6, PI / 2, 2, 1, 0.74), S.mirror(-hw, 1.8, -2.4, PI / 2, 0.01, 0.01), S.lamp(-7.62, G0 + 1.0, -3.35), S.shoe(-7.6, G0 + 1.005, -2.2, 0.3, 2), S.folded(-7.6, G0 + 1.005, -2.75, 0.34, 1, 4, [0x1c2430, 0xe0d2b4, 0x6a1f1c], PI / 2));
    (S.dresser(-7.72, -6.15, PI / 2, 0.5, 0.55, 0.46, 0x4a2e1c, 2), S.lamp(-7.72, G0 + 0.55, -6.15), S.curtain(-hw, -4.56, PI / 2, 2.4, 0.5, 3.02, 0x3a3a34)); can(S, [-5], [-2, -7], 0xffd9a8, 0.9); S.frame(`gen`, 13, -3.4, 1.8, -0.12, PI, 0.8, 0.8); S.frame(`gen`, 15, -2.9 + 0.93, 1.8, -7.6, -PI / 2, 0.7, 0.7); S.rack(-2.45, -1.9, 1.6, 4, [0x1c2430, 0x6a1f1c, 0xe0d2b4, 0x2f4a40]);
    // back room
    S.ops(5.015, -7.71, 2.04, 1, { c: 0x6a4a30 }); S.pendant(4.4, -7.7, 2.5, { col: 0x26302a, r: 0.28, c: 0xffe0b8, i: 1.6 }); S.pendant(5.9, -7.7, 2.5, { col: 0x26302a, r: 0.28, c: 0xffe0b8, i: 1.6 }); can(S, [3.6, 6.4], [-2, -4.6], 0xffe8cc, 0.8);
    S.shelfUnit(7.72, -1.7, -PI / 2, 2.2, 1.9, 0.44, 0x6a4a30, [`shoe`, `ammo`, `box`, `shoe`], 5); S.curtain(hw, -4.56, -PI / 2, 2.4, 0.9, 3.02, 0x26302a, 0.5); S.boxes(2.5, -1.0, 0.2, 3, 7);
  };

  /* bankhead studio villa: navy, walnut, blue line light */
  F.westend = (S) => {
    let { B, hw, hd, yc } = S, T = S.st.trim;
    S.hideShell({ dw: 3.5, dh: 3.05, l: {}, r: {}, f: {}, b: {} });
    (S.zone(`floor`, -hw, 3.8, hw, hd), S.zone(`floor`, -2.5, -hd, 2.5, 3.8), S.zone(`floor`, 2.5, -2.2, hw, 3.8), S.zone(`floorS`, -hw, -4.6, -2.5, 3.8), S.zone(`floorB`, -hw, -hd, -2.5, -4.6), S.zone(`floorC`, 2.5, -hd, hw, -2.2));
    S.part(`z`, -2.5, -hd, 3.8, [-8.2, -0.4], 2.4, 2.88, `wallS`, `wall`); S.part(`x`, 3.8, -hw, -2.62, [], 2, 2.88, `wallS`, `wallF`); S.part(`x`, -4.6, -hw, -2.62, [-5.8], 2.1, 2.88, `wallB`, `wallS`);
    S.part(`z`, 2.5, -hd, -2.2, [-7.4], 2.4, 2.88, `wall`, `wallC`); S.part(`x`, -2.2, 2.62, hw, [5.8], 2.2, 2.88, `wallC`, `wallF`);
    beams(S, 0x3a2416, `x`, 7, 0.18, 0.16);
    // lounge and bar
    let bx = -5.6, bz = 8.4; S.blk(bx, bz, 4.4, 0.88, 1.06); S.sh(bx, bz, 5.2, 1.7); S.at(bx, bz, 0, () => { (B.box(`satin`, 0x101114, 0, 0.05, 0, 4.3, 0.1, 0.78, 0.003), B.box(`wood`, 0x3a2416, 0, 0.58, 0, 4.4, 0.98, 0.86, 0.006), B.box(`stone`, 0x1c1e24, 0, 1.1, 0, 4.66, 0.07, 1.08, 0.014)); for (let s of [-1, 1]) for (let i = 0; i < 68; i++) B.box(`wood`, 0x5a3a22, -2.17 + i * 0.0648, 0.58, s * 0.44, 0.04, 0.92, 0.026, 0.008, { g: 1 }); B.box(`em`, 0x3a8aff, 0, 0.112, -0.41, 4.2, 0.01, 0.02, 0); B.cyl(`chrome`, 0xc8a050, 0, 0.22, -0.56, 0.018, 0.018, 4.2, 10, { rz: PI / 2 }); B.at(-1.1, 0, 0.18, 0, () => S.stock(`spirits`, 1.5, 1.136, 0, 4)); for (let i = 0; i < 6; i++) B.lathe(`glass`, 0xd8e8f0, 0.2 + i * 0.1, 1.136, 0.26, [[0.03, 0], [0.034, 0.1]], 12); });
    for (let i = 0; i < 4; i++) { S.stool(-7.1 + i, 7.45, 0.74, 0x1c3460); S.light({ t: `p`, x: -7.1 + i, y: G0 + 0.12, z: 7.85, c: 0x3a7aff, i: 0.06, r: 2, s: 0.06, w: 0.3, ns: !0 }); } for (let i = 0; i < 3; i++) S.pendant(-7.1 + i * 1.5, 8.4, 2.45, { kind: `globe`, r: 0.13, c: 0xffd9a8, i: 1.1 });
    S.shelves(-hw, 10.2, PI / 2, 2.2, [1.2, 1.62, 2.04], 0.24, [`spirits`, `spirits`, `wine`], { col: 0x5a3a22, led: 0xffdca8, li: 0.12, back: 0x3a2416, bm: `wood` });
    S.rug(5.4, 5.2, 3.9, 5.4, [0x1c2c48, 0xc8a050, 0x8a9ab8, 0x6a1c24]); S.poolTable(5.4, 5.2, PI / 2, 0x1c4a8a, 0x4a2a18, 3.2, 1.75); B.at(5.4, 2.72, 5.2, 0, () => { (B.box(`satin`, 0x14161a, 0, 0.1, 0, 0.5, 0.05, 2.2, 0.01), B.box(`satin`, 0x14161a, 0, 0.05, 0, 0.62, 0.05, 2.32, 0.012), B.box(`em`, 0xfff0d8, 0, 0.022, 0, 0.5, 0.008, 2.2, 0)); for (let s of [-1, 1]) B.cyl(`satin`, 0x14161a, 0, (yc - 2.62) / 2 + 0.05, s * 0.8, 0.008, 0.008, yc - 2.72, 6); }); for (let s of [-1, 1]) S.light({ t: `a`, x: 5.4, y: 2.74, z: 5.2 + s * 0.6, hx: 0.25, hz: 0.55, c: 0xfff0d8, i: 1.5, s: 0.5, refl: 1, em: 0.9 });
    B.at(hw, G0 + 1.4, 9.7, -PI / 2, () => { (B.box(`wood`, 0x3a2416, 0, 0.45, 0.03, 0.8, 0.07, 0.06, 0.008), B.box(`wood`, 0x3a2416, 0, -0.8, 0.04, 0.8, 0.07, 0.09, 0.008)); for (let k = 0; k < 5; k++) (B.cyl(`wood`, 0xd8b078, -0.3 + k * 0.15, 0.12, 0.07, 0.006, 0.01, 0.95, 8), B.cyl(`gloss`, [0x17171a, 0x6a1c24, 0x1c3460, 0x17171a, 0x3a2416][k], -0.3 + k * 0.15, -0.55, 0.07, 0.0115, 0.0145, 0.42, 10)); });
    S.sofa(4.6, -1.5, 0, 2.6, 0x1c2c48, { pil: [0xc8a050, 0x8a9ab8] }); S.floorLamp(2.98, -1.6); S.plant(8.4, -1.55, 1.3, 0xc8a050); S.neon(`4PF`, 0x4a9aff, 8.0, 2.6, -2.08, 0, 1.5); S.tv(`tv`, hw - 0.03, 1.95, 1.2, -PI / 2, 1.9); (S.speaker(hw - 0.3, G0, -0.2, -PI / 2, 1.1), S.speaker(hw - 0.3, G0, 2.6, -PI / 2, 1.1));
    can(S, [-6.6, -3.2, 0, 3.4], [5.4, 10.8], 0xffe2bc, 0.8); can(S, [7.2, 3.8], [1.2], 0xffe2bc, 0.8); (S.plant(-8.4, 11.4, 1.3, 0x1c2c48), S.plant(8.4, 11.4, 1.3, 0x1c2c48));
    // hall
    S.rug(0, -5.4, 1.7, 8.5, [0x1c2c48, 0xc8a050, 0x8a9ab8, 0x6a1c24]); can(S, [0], [-10.4, -6.8, -3.2, 0.6], 0xffe2bc, 1); for (let k = 0; k < 5; k++) S.frame(`gen`, 13, 2.38, 1.8, -10.6 + (k > 1 ? 4.7 : 0) + k * 0.95, -PI / 2, 0.7, 0.7, 0xc8a050, `chrome`);
    // control room and booth
    S.wallRun(`wallS`, `z`, -hw + 0.014, -4.48, 3.68, 1);
    let bxw = -5.75, we = (-9.06 + bxw) / 2, te = 2.365, br = 0x2a1c14;
    S.at(0, 0, 0, () => { (B.box(`wood`, 0x4a2e1c, we, 0.04, te, 3.2, 0.08, 2.6, 0.006), B.box(`fabric`, 0x23262e, we, 0.085, te, 3, 0.02, 2.4, 0.004));
      for (let [y, h] of [[0.49, 0.98], [2.86, 0.72]]) (B.box(`wood`, br, bxw, y, te, 0.16, h, 2.64, 0.006), B.box(`wood`, br, y < 1 ? -6.54 : we, y, 1.05, y < 1 ? 1.62 : 3.24, h, 0.16, 0.006)); for (let z of [1.05, 3.62]) B.box(`wood`, br, bxw, 1.62, z, 0.2, 3.22, 0.18, 0.008, { g: 1 }); B.box(`wood`, br, -7.35, 1.3, 1.05, 0.16, 2.5, 0.2, 0.008, { g: 1 }); B.box(`wood`, br, we, 3.22, te, 3.4, 0.08, 2.74, 0.006);
      (B.box(`glass`, 0xb8d8e8, bxw, 1.74, te, 0.03, 1.52, 2.4, 0), B.box(`glass`, 0xb8d8e8, -6.54, 1.74, 1.05, 1.48, 1.52, 0.03, 0)); for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) B.at(-9.0 + 0.0, 0.62 + j * 0.56, 1.48 + i * 0.58, PI / 2, () => { for (let q = 0; q < 5; q++) B.box(`fabric`, (i + j) & 1 ? 0x23262e : 0x2c4468, (i + j) & 1 ? -0.22 + q * 0.11 : 0, (i + j) & 1 ? 0 : -0.22 + q * 0.11, 0.035, (i + j) & 1 ? 0.07 : 0.54, (i + j) & 1 ? 0.52 : 0.07, 0.06, 0.02); });
      let v = we + 0.32, z = 2.385; (B.lathe(`satin`, 0x17181a, v, 0.09, z, [[0.2, 0], [0.2, 0.02], [0.03, 0.04]], 20), B.cyl(`satin`, 0x1c1d20, v, 0.84, z, 0.011, 0.014, 1.5, 10), B.tube(`satin`, 0x1c1d20, [[v + 0.12, 1.5, z], [v, 1.58, z], [v - 0.38, 1.72, z]], 0.009, 8), B.cyl(`chrome`, 0xc8a050, v - 0.4, 1.64, z, 0.027, 0.027, 0.15, 16), B.sph(`steel`, 0xb8bcc0, v - 0.4, 1.725, z, 0.03, 14), B.lathe(`satin`, 0x101012, v - 0.52, 1.7, z, [[0.09, -0.006], [0.094, 0], [0.09, 0.006], [0.086, 0]], 24, { rz: PI / 2 }), B.cyl(`fabric`, 0x101012, v - 0.52, 1.7, z, 0.086, 0.086, 0.003, 22, { rz: PI / 2 }));
      B.box(`satin`, 0x101114, -5.655, 2.86, te, 0.03, 0.26, 0.8, 0.006); B.box(`em`, 0xd82a30, -5.636, 2.86, te, 0.004, 0.17, 0.68, 0); });
    let kk = `sign:onair`; S.tex[kk] = Z.sign(`ON AIR`, ``, `#ffffff`); B.quad(kk, 0xffe8e0, -5.632, G0 + 2.86, te, 0.6, 0.15, { ry: PI / 2, uv: [0, 0, 1, 1] }); S.light({ t: `p`, x: -5.45, y: G0 + 2.86, z: te, c: 0xff3a3a, i: 0.12, r: 3, s: 0.1, w: 0.3, ns: !0 }); S.blk(bxw, te, 0.16, 2.6, 1); S.light({ t: `p`, x: we, y: G0 + 3.0, z: te, c: 0xffd2a0, i: 0.6, r: 4, s: 0.2, w: 0.2, ns: !0 });
    S.rug(-6.2, -1.7, 3.6, 3.7, [0x23262e, 0x4a6a9a, 0xc8a050, 0x8a9ab8]); S.sofa(-8.42, -1.75, PI / 2, 3.25, 0x3a2418, { pil: [0x2c4468, 0xc8a050] }); S.lowTable(-6.86, -1.75, PI / 2, 1.72, 0.92, 0x4a2e1c, { h: 0.495 });
    for (let k = 0; k < 6; k++) { let z = -4.0 + k * 0.82; B.at(-hw, G0 + 2.05, z, PI / 2, () => { B.pad(`fabric`, k & 1 ? 0x23262e : 0x2c4468, 0, 0, 0.05, 0.72, 1.0, 0.09, 0.03, { n: 4 }); }); }
    for (let [x0, z0, x1, z1] of [[-hw + 0.06, -4.4, -hw + 0.06, 3.6], [-hw + 0.1, 3.62, -2.7, 3.62], [-hw + 0.1, -4.42, -2.7, -4.42]]) { let l = Math.hypot(x1 - x0, z1 - z0); B.box(`em`, 0x3a7aff, (x0 + x1) / 2, yc - 0.3, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.02, 0.02, Math.abs(z1 - z0) + 0.02, 0); for (let k = 0; k < 4; k++) S.R.lights.push({ t: `p`, x: x0 + ((k + 0.5) / 4) * (x1 - x0) + 0.15, y: yc - 0.36, z: z0 + ((k + 0.5) / 4) * (z1 - z0) + (z0 > 3 ? -0.15 : 0.15), c: rgb(0x3a7aff), i: (0.09 * l) / 6, r: 4, s: 0.12, w: 0.35, ns: !0 }); }
    can(S, [-4.2, -7], [-1.8], 0xffdcb0, 0.9); S.pendant(-4.4, 1.6, 2.9, { col: 0x17181a, r: 0.2, c: 0xffd8a8, i: 0.9 }); S.floorLamp(-8.5, 0.4);
    // bedroom
    S.rug(-6.2, -9.6, 3.6, 3.4, [0xb8b0a0, 0x1c2c48, 0xc8a050, 0xe8e2d4]); S.bed(-7.6, -9.96, PI / 2, 2.5, 2.2, 0x1c2c48, 0xe8e6e0, 0x3a2416); (S.dresser(-8.72, -8.4, PI / 2, 0.55, 0.55, 0.5, 0x3a2416, 2), S.lamp(-8.72, G0 + 0.55, -8.4), S.dresser(-8.72, -11.5, PI / 2, 0.55, 0.55, 0.5, 0x3a2416, 2), S.lamp(-8.72, G0 + 0.55, -11.5)); can(S, [-4.4], [-10.6, -6.4], 0xffdcb0, 0.9); S.curtain(-hw, -6, PI / 2, 2.4, 0.5, 3.02, 0x1c2c48); S.rack(-3.1, -5.9, 1.6, 6, [0x1c2c48, 0xe8e2d4, 0x17181a, 0xc8a050]);
    // back room
    S.ops(5.84, -10.51, 2.68, 1, { c: 0x4a2e1c, safe: 0x1c2c48 }); S.table(5.84, -5, 2.1, 1, 0.8, 0x4a2e1c, { leg: 0x17181a, lm: `satin` }); B.at(5.84, 0, -5, 0, () => S.stock(`ammo`, 1.8, G0 + 0.8, 0.1, 5)); for (let x of [5, 6.7]) S.pendant(x, -10.4, 2.6, { col: 0x1c2c48, r: 0.28, c: 0xffe0b8, i: 1.7 }); S.pendant(5.84, -5, 2.6, { col: 0x1c2c48, r: 0.28, c: 0xffe0b8, i: 1.7 }); S.shelfUnit(8.7, -3.4, -PI / 2, 1.8, 1.9, 0.44, 0x4a2e1c, [`shoe`, `ammo`, `box`, `shoe`], 9);
  };

  /* slime loft: brick and steel, green accents, garage bay beside a lounge */
  F.edgewood = (S) => {
    let { B, hw, hd, yc } = S;
    S.hideShell({ dw: 3.8, dh: 3.35, l: {}, r: {}, f: {}, b: {} });
    (S.zone(`floor`, -hw, -hd, 2.4, hd), S.zone(`floorW`, 2.4, -0.5, hw, hd), S.zone(`floor`, 2.4, -hd, hw, -0.5));
    B.box(`steel`, 0x6a6e72, 2.4, G0 + 0.012, (hd - 0.5) / 2, 0.05, 0.016, hd + 0.4, 0.002);
    S.part(`z`, 2.4, -hd, -0.5, [-6], 2.8, 3.1, `wall`, `wallC`); S.part(`x`, -0.5, 2.52, hw, [6.8], 2.8, 3.1, `wallC`, `wallF`);
    S.openCeil(0x8a8e92, 0x1c1d20);
    for (let x of [-9, -3.8, 0.6]) for (let z of [-5, 1.2, 7.4]) S.pendant(x, z, 4.4, { col: 0x26302a, r: 0.32, c: 0xfff0d8, i: 2.6 });
    // painted bay
    for (let s of [-1, 1]) (B.box(`paint`, 0xd8b83a, -6.4 + s * 3.4, G0 + 0.0075, 3.2, 0.1, 0.003, 7.4, 0), B.box(`paint`, 0xd8b83a, -6.4, G0 + 0.0075, 3.2 + s * 3.7, 6.9, 0.003, 0.1, 0)); S.sh(-6.4, 3.2, 3.4, 6.2, 0.9);
    for (let s of [-1, 1]) S.at(-6.4 + s * 2.25, 3.2, 0, () => { (B.box(`satin`, 0x2a5a34, 0, 1.94, 0, 0.32, 3.84, 0.36, 0.014), B.box(`satin`, 0x1c1d20, -s * 0.165, 1.8, 0, 0.012, 3.3, 0.14, 0.002), B.box(`steel`, 0x8a8e92, 0, 0.02, 0, 0.62, 0.035, 0.7, 0.006), B.box(`satin`, 0xd8b83a, -s * 0.22, 0.5, 0, 0.14, 0.3, 0.42, 0.012), B.box(`satin`, 0x17181a, s * 0.2, 1.3, 0.1, 0.1, 0.34, 0.22, 0.01), B.box(`em`, 0x3ad05a, s * 0.2, 1.4, 0.212, 0.03, 0.03, 0.004, 0)); for (let a of [-1, 1]) for (let b of [-1, 1]) B.cyl(`steel`, 0xb0b4b8, a * 0.25, 0.045, b * 0.29, 0.018, 0.018, 0.025, 6); B.tube(`satin`, 0x101012, [[s * 0.1, 0.9, 0.2], [s * 0.18, 0.4, 0.26], [s * 0.1, 0.1, 0.3]], 0.012, 6); }); B.box(`satin`, 0x2a5a34, -6.4, G0 + 3.86, 3.2, 4.82, 0.22, 0.26, 0.012); { let k = `sign:lift`; S.tex[k] = Z.sign(`SLIME GARAGE`, ``, `#ffffff`); B.quad(k, 0xe8f0d8, -6.4, G0 + 3.86, 3.333, 0.8, 0.2, { uv: [0, 0, 1, 1] }); }
    // tool wall
    S.at(-hw + 0.45, 6.4, PI / 2, () => { (B.box(`satin`, 0x2a5a34, 0, 0.66, 0, 2.1, 1.14, 0.7, 0.014), B.box(`steel`, 0xa8acb0, 0, 1.25, 0, 2.16, 0.04, 0.76, 0.008)); for (let j = 0; j < 5; j++) for (let e of [-1, 0, 1]) (B.box(`satin`, 0x2f6a3c, e * 0.69, 0.22 + j * 0.215, 0.355, 0.66, 0.195, 0.02, 0.005), B.box(`chrome`, 0xc8ccd0, e * 0.69, 0.27 + j * 0.215, 0.372, 0.58, 0.02, 0.018, 0.004)); for (let a of [-1, 1]) B.cyl(`satin`, 0x101012, a * 0.9, 0.05, 0.28, 0.06, 0.06, 0.04, 14, { rz: PI / 2 }); (B.box(`satin`, 0xc82a1c, 0.6, 1.37, 0, 0.44, 0.2, 0.22, 0.012), B.cyl(`gloss`, 0x1c5aa8, -0.2, 1.37, 0.1, 0.05, 0.05, 0.2, 14), B.cyl(`gloss`, 0xd8b83a, -0.36, 1.35, 0.05, 0.045, 0.045, 0.16, 14)); }); S.sh(-hw + 0.5, 6.4, 1.3, 2.7); S.blk(-hw + 0.45, 6.4, 0.7, 2.1, 1.24);
    B.at(-hw, G0 + 2.05, 6.4, PI / 2, () => 0); B.at(-hw + 0.02, G0 + 2.0, 1.4, PI / 2, () => { B.box(`wood`, 0x6a5038, 0, 0, 0.012, 2.6, 1.3, 0.024, 0.004); for (let k = 0; k < 9; k++) (B.box(`chrome`, 0xc0c4c8, -1.05 + k * 0.17, 0.2 - (k % 3) * 0.02, 0.035, 0.022, 0.24 + (k % 4) * 0.05, 0.01, 0.003), B.cyl(`chrome`, 0xc0c4c8, -1.05 + k * 0.17, 0.34, 0.035, 0.026, 0.026, 0.012, 12, { rx: PI / 2 })); for (let k = 0; k < 5; k++) (B.box(`satin`, [0xc82a1c, 0x1c5aa8, 0xd8b83a][k % 3], -1.0 + k * 0.26, -0.3, 0.04, 0.035, 0.14, 0.035, 0.01), B.cyl(`chrome`, 0xc0c4c8, -1.0 + k * 0.26, -0.46, 0.04, 0.006, 0.006, 0.2, 8)); for (let k = 0; k < 2; k++) (B.box(`wood`, 0xa87848, 0.75 + k * 0.28, -0.05, 0.04, 0.035, 0.42, 0.03, 0.01, { g: 1 }), B.box(`steel`, 0x6a6e72, 0.75 + k * 0.28, 0.19, 0.04, 0.14, 0.07, 0.05, 0.01)); });
    for (let [x, z, n] of [[-hw + 0.52, -2.4, 4], [-hw + 0.52, -1.5, 3]]) { S.sh(x, z, 1.1, 1.1); S.blk(x, z, 0.6, 0.6, n * 0.24); for (let e = 0; e < n; e++) S.at(x + (h2(e, x) - 0.5) * 0.04, z, 0, () => { (B.lathe(`satin`, 0x141416, 0, e * 0.25, 0, [[0.22, 0.03], [0.24, 0.01], [0.34, 0.01], [0.38, 0.06], [0.38, 0.19], [0.34, 0.24], [0.24, 0.24], [0.22, 0.22]], 30, { crease: 0.5 }), B.lathe(`chrome`, 0xa8acb0, 0, e * 0.25, 0, [[0.05, 0.2], [0.2, 0.2], [0.225, 0.225]], 24)); }); }
    // mezzanine and ladder
    let mz = -9.86; S.at(0, mz, 0, () => { (B.box(`satin`, 0x26282c, 0, 3.44, 0, 22.6, 0.1, 2.2, 0.006), B.box(`wood`, 0x8a6a48, 0, 3.5, 0, 22.6, 0.03, 2.2, 0.003)); for (let z of [-1.04, 1.04]) B.box(`satin`, 0x1c1d20, 0, 3.3, z, 22.6, 0.26, 0.09, 0.006); for (let y of [3.95, 4.22, 4.5]) B.cyl(`satin`, y > 4.4 ? 0x3a7a44 : 0x1c1d20, 0, y, 1.06, y > 4.4 ? 0.024 : 0.012, y > 4.4 ? 0.024 : 0.012, 22.6, 8, { rz: PI / 2 }); for (let i = 0; i < 11; i++) B.box(`satin`, 0x1c1d20, -11.2 + i * 2.24, 4.0, 1.06, 0.045, 1.0, 0.045, 0.005); for (let i = 0; i < 9; i++) S.boxes(0, 0, 0, 0); }); S.B.block(0, G0 + 3.42, mz, 22.6, 0.16, 2.2);
    for (let i = 0; i < 7; i++) if (i !== 2) S.at(-9 + i * 2.9, mz - 0.1, 0, () => { let y = 3.52; for (let k = 0; k < 2; k++) (B.box(`paint`, [0xb08a5c, 0x3a5a44, 0xa47c4e][(i + k) % 3], (k - 0.5) * 0.06, y + 0.2 + k * 0.38, 0, 0.7 - k * 0.12, 0.38, 0.5, 0.005, { ry: (h2(i, k) - 0.5) * 0.3 })); });
    S.at(-2.1, mz + 1.1, 0, () => { for (let s of [-0.3, 0.3]) B.cyl(`satin`, 0xd8b83a, s, 1.78, 0.02, 0.022, 0.022, 3.5, 10); for (let y = 0.3; y < 3.4; y += 0.3) B.cyl(`steel`, 0x9a9ea2, 0, y, 0.02, 0.015, 0.015, 0.6, 8, { rz: PI / 2 }); });
    for (let x of [-8, -2.8, 6]) S.light({ t: `a`, x, y: G0 + 3.28, z: mz + 0.3, hx: 0.5, hz: 0.06, c: 0xfff0d8, i: 0.8, s: 0.4 }), B.box(`em`, 0xfff0d8, x, G0 + 3.325, mz + 0.3, 1.0, 0.02, 0.07, 0);
    // lounge
    S.rug(9.2, 5.2, 3.6, 5, [0x1c2a22, 0x7ac04a, 0xd8d2c0, 0x3a4a40]); S.sofa(10.92, 5.2, -PI / 2, 4.2, 0x2a3a30, { mt: `fabric`, pil: [0x8ac04a, 0xd8d2c0, 0x17181a] }); S.at(9.11, 5.2, 0, () => { B.pad(`leather`, 0x5a3420, 0, 0.27, 0, 0.95, 0.35, 1.75, 0.07, { n: 8 }); for (let a of [-1, 1]) for (let b of [-1, 1]) B.cyl(`wood`, 0x2a1a10, a * 0.36, 0.05, b * 0.76, 0.03, 0.02, 0.1, 10); }); S.sh(9.11, 5.2, 1.4, 2.2); S.blk(9.11, 5.2, 0.9, 1.7, 0.4);
    S.table(6.44, 1.8, 2.6, 1.05, 0.88, 0x8a5c36, { leg: 0x1c1d20, lm: `satin` }); for (let x of [5.7, 6.5, 7.3]) S.stool(x, 2.62, 0.62, 0x5a3420, `leather`, 0x2a2c30); S.at(6.44, 1.8, 0, () => { (B.box(`paint`, 0xe8d8b8, -0.55, 0.905, 0, 0.46, 0.045, 0.46, 0.004, { ry: 0.2 }), B.box(`satin`, 0x17181a, 0.55, 0.894, -0.05, 0.36, 0.02, 0.25, 0.005), B.box(`satin`, 0x17181a, 0.55, 1.01, -0.19, 0.36, 0.24, 0.012, 0.004, { rx: -0.22 })); B.quad(`scr:tv`, 0xa0a0a0, 0.55, 1.01, -0.182, 0.33, 0.2, { rx: -0.22, uv: [0, 0, 1, 1] }); });
    for (let z of [2.6, 7.6]) S.floorLamp(11, z); for (let [x, z] of [[6.4, 1.8], [9.1, 5.2], [5, 7.4]]) S.pendant(x, z, 2.9, { col: 0x17181a, r: 0.3, c: 0xffd8a4, i: 1.8 }); S.neon(`SLIME`, 0x7aff4a, 4.2, 2.6, -0.38, 0, 1.7); S.shelves(9.6, -0.38, 0, 2.2, [1.2, 1.6, 2.0], 0.26, [`shoe`, `bottles`, `box`], { col: 0x8a5c36, mt: `wood` }); (S.plant(3.0, 10.4, 1.5, 0x1c2a22), S.plant(10.95, 10.4, 1.4, 0x1c2a22), S.speaker(3.0, G0, -0.1, 0, 1.2, 0x7ac04a), S.tv(`tv`, 5.3 + 0.1, 0.01, -0.36, 0, 0.01));
    // back room
    S.ops(6.24, -9.51, 2.62, 1, { c: 0x6a4a30, safe: 0x26302a }); for (let x of [5.4, 7.1]) S.pendant(x, -9.3, 2.7, { col: 0x26302a, r: 0.28, c: 0xffe4c0, i: 1.7 }); S.pendant(5, -3.4, 3.1, { col: 0x26302a, r: 0.3, c: 0xffe4c0, i: 2 }); S.shelfUnit(4.6, -0.95, PI, 2.0, 2.0, 0.44, 0x6a4a30, [`shoe`, `ammo`, `box`, `shoe`], 4);
  };

  /* bunker gym: painted block, black rubber, oxblood and brass */
  F.oldnatl = (S) => {
    let { B, hw, hd, yc } = S, W = { wh: 1.25, k2: `wall2` };
    S.hideShell({ dw: 3.2, dh: 3.05, l: W, r: W, f: W, b: W });
    (S.zone(`floorR`, -hw, 0, -2.2, hd), S.zone(`floorT`, 2.2, 0, hw, hd), S.zone(`floor`, -2.2, -hd, 2.2, hd), S.zone(`floor`, -hw, -hd, -2.2, 0), S.zone(`floor`, 2.2, -hd, hw, 0));
    S.part(`z`, -2.2, -hd, hd, [-4.8, 4.8], 2.4, 2.88, `wall`, `wall`, W, W); S.part(`z`, 2.2, -hd, hd, [-4.8, 4.8], 2.4, 2.88, `wall`, `wall`, W, W); S.part(`x`, 0, -hw, -2.32, [-6], 2.2, 2.88, `wall`, `wall`, W, W); S.part(`x`, 0, 2.32, hw, [6], 2.2, 2.88, `wall`, `wall`, W, W);
    { let n = 7; for (let i = 0; i < n; i++) B.box(`satin`, 0x2a2826, 0, yc - 0.09, -hd + ((i + 0.5) * hd * 2) / n, hw * 2, 0.18, 0.16, 0.01); for (let [x, c] of [[-0.9, 0x7a2018], [-0.7, 0x8a8e92], [0.9, 0x8a8e92]]) B.cyl(`satin`, c, x, yc - 0.26, 0, 0.03, 0.03, hd * 2 - 0.1, 10, { rx: PI / 2 }); }
    // hall
    S.rug(0, 0, 1.8, 11, [0x5a1c18, 0xc8a050, 0x1c1c1e, 0xd8ccb4]); for (let z of [-7, -2.3, 2.3, 7]) S.pendant(0, z, yc - 0.75, { col: 0x5a1c18, r: 0.24, c: 0xffe0b0, i: 1.7 }); for (let [x, z, ry, n] of [[-2.08, -7.6, PI / 2, 12], [-2.08, 7.4, PI / 2, 13], [2.08, -7.6, -PI / 2, 14], [2.08, 7.4, -PI / 2, 1], [2.08, 0, -PI / 2, 3]]) S.frame(`gen`, n, x, 1.95, z, ry, 0.8, 0.8, 0x1c1c1e);
    // gym
    for (let x of [-9, -6.4, -3.8]) for (let z of [2.2, 6.8]) S.troffer(x, z, 0.3, 1.4, 0xfff2e0, 1.7);
    let r = -7.04; S.sh(r, 5.4, 2.8, 2.4); S.blk(r, 5.4, 0.4, 1.5, 0.5); S.at(r, 5.4, 0, () => { (B.pad(`leather`, 0x5a1c18, 0, 0.47, 0.05, 0.34, 0.1, 1.35, 0.035, { n: 7 }), B.box(`satin`, 0x26282c, 0, 0.4, 0.05, 0.08, 0.06, 1.3, 0.008)); for (let z of [-0.45, 0.6]) (B.box(`satin`, 0x26282c, 0, 0.2, z, 0.07, 0.4, 0.07, 0.008), B.box(`satin`, 0x26282c, 0, 0.03, z, 0.6, 0.05, 0.08, 0.01)); for (let s of [-1, 1]) (B.box(`satin`, 0x26282c, s * 0.55, 0.64, -0.52, 0.07, 1.28, 0.07, 0.008), B.box(`satin`, 0x26282c, s * 0.55, 0.03, -0.45, 0.08, 0.05, 0.6, 0.01), B.box(`steel`, 0xa8acb0, s * 0.55, 1.13, -0.46, 0.06, 0.05, 0.08, 0.006)); (B.box(`satin`, 0x26282c, 0, 0.35, -0.52, 1.1, 0.06, 0.06, 0.008), B.cyl(`chrome`, 0xc8ccd0, 0, 1.18, -0.52, 0.014, 0.014, 2.2, 12, { rz: PI / 2 })); for (let s of [-1, 1]) (B.cyl(`chrome`, 0xc8ccd0, s * 0.93, 1.18, -0.52, 0.025, 0.025, 0.36, 14, { rz: PI / 2 }), [[0.81, 0.225, 0x1c1d20], [0.86, 0.225, 0x5a1c18], [0.905, 0.17, 0x1c1d20]].forEach(([x, q, c]) => (B.lathe(`satin`, c, s * x, 1.18, -0.52, [[0.03, -0.02], [q * 0.75, -0.012], [q * 0.8, -0.022], [q, -0.022], [q, 0.022], [q * 0.8, 0.022], [q * 0.75, 0.012], [0.03, 0.02]], 30, { rz: PI / 2 }))), B.cyl(`chrome`, 0xc8a050, s * 0.945, 1.18, -0.52, 0.036, 0.036, 0.03, 14, { rz: PI / 2 })); });
    S.at(-10.02, 4.8, PI / 2, () => { for (let j = 0; j < 3; j++) { let y = 0.22 + j * 0.3; (B.box(`satin`, 0x26282c, 0, y, 0.02 - j * 0.07, 2.6, 0.03, 0.22, 0.004, { rx: 0.18 })); let n = 10 - j; for (let i = 0; i < n; i++) { let X = -1.17 + (i * 2.34) / (n - 1), q = 0.075 - j * 0.012 + (i % 2) * 0.004; for (let s of [-1, 1]) B.cyl(`satin`, 0x17181a, X, y + 0.075, 0.02 - j * 0.07 + s * 0.085, q * 0.9, q * 0.9, 0.09, 6, { rx: PI / 2 }); B.cyl(`chrome`, 0xc8ccd0, X, y + 0.075, 0.02 - j * 0.07, 0.014, 0.014, 0.1, 8, { rx: PI / 2 }); } } for (let s of [-1, 1]) B.box(`satin`, 0x26282c, s * 1.33, 0.45, -0.05, 0.06, 0.9, 0.44, 0.008); }); S.sh(-10, 4.8, 1.1, 3.2); S.blk(-10.05, 4.8, 0.4, 2.6, 0.8);
    for (let z of [1.95, 7.65]) for (let e of [-0.71, 0.71]) S.mirror(-hw + 0.03, 1.62, z + e, PI / 2, 1.38, 2.3, 0x26282c, `satin`, 0.02);
    B.cyl(`chrome`, 0x9a9ea2, -3.8, (yc + G0 + 2.25) / 2, 2.4, 0.008, 0.008, yc - G0 - 2.25, 6); (B.lathe(`leather`, 0x5a1c18, -3.8, G0 + 1.55, 2.4, [[0, -0.7], [0.16, -0.69], [0.19, -0.62], [0.195, 0.5], [0.17, 0.6], [0.0, 0.61]], 26, { crease: 0.4 }), B.lathe(`leather`, 0x17181a, -3.8, G0 + 1.55, 2.4, [[0.197, -0.1], [0.197, 0.02]], 26), B.lathe(`leather`, 0xe0d8c8, -3.8, G0 + 1.55, 2.4, [[0.198, 0.36], [0.198, 0.42]], 26)); for (let k = 0; k < 4; k++) B.tube(`chrome`, 0x9a9ea2, [[-3.8 + Math.cos(k * 1.571) * 0.15, G0 + 2.14, 2.4 + Math.sin(k * 1.571) * 0.15], [-3.8, G0 + 2.3, 2.4]], 0.006, 5); S.sh(-3.8, 2.4, 0.9, 0.9, 0.4);
    for (let e of [0, 1, 2]) S.at(-5.3 + e * 0.5, 7.9, 0.4 * e, () => (B.lathe(`satin`, 0x1c1d20, 0, 0, 0, [[0.05, 0], [0.09, 0.02], [0.105, 0.09], [0.08, 0.17], [0, 0.185]], 18, { crease: 0.2 }), B.tube(`satin`, 0x26282c, [[-0.06, 0.13, 0], [-0.07, 0.24, 0], [0, 0.275, 0], [0.07, 0.24, 0], [0.06, 0.13, 0]], 0.014, 8), B.lathe(`satin`, [0x5a1c18, 0xc8a050, 0x1c5aa8][e], 0, 0.06, 0, [[0.107, 0], [0.107, 0.03]], 18))); { let k = `sign:gym`; S.tex[k] = Z.sign(`NO DAYS OFF`, `SOUTHSIDE IRON`, `#ffffff`); B.quad(k, 0x5a1c18, -8.8, G0 + 2.55, 0.126, 3, 0.75, { uv: [0, 0, 1, 1] }); }
    // canteen
    S.kitchen(10.03, 1.4, 2.1, 5.3, 5.95, { cab: 0x5a1c18, top: 0x2a2a2c, up: [[2.1, 3.5]] }); S.table(5.94, 5.4, 2.2, 1.35, 0.86, 0x6a4a30, { leg: 0x1c1d20, lm: `satin` }); for (let [x, z, q] of [[5.4, 6.25, PI], [6.5, 6.25, PI], [5.4, 4.55, 0], [6.5, 4.55, 0]]) S.chair(x, z, q, 0x26282c, 0x5a1c18); for (let x of [5.4, 6.5]) S.pendant(x, 5.4, 2.4, { col: 0x5a1c18, r: 0.26, c: 0xffdca8, i: 1.6 }); for (let [x, z] of [[4, 2], [8, 2], [8, 8.2], [4, 8.2]]) S.troffer(x, z, 0.3, 1.2, 0xffecd0, 1.3);
    S.sofa(2.85, 5.4, PI / 2, 2.95, 0x3a2418, { pil: [0x5a1c18, 0xc8a050] }); S.plant(2.8, 8.9, 1.3, 0xc8a050); S.plant(9.9, 9, 1.2, 0xc8a050); S.clock(4, 2.8, 0.12, 0, 0.2); S.frame(`gen`, 13, 9.2, 1.95, 0.12, 0, 0.8, 0.8);
    // bunks
    for (let z of [-3.2, -7.2]) { S.sh(-9.26, z, 2.7, 1.7); S.blk(-9.26, z, 2.1, 1.1, 0.5); S.at(-9.26, z, PI / 2, () => { for (let a of [-1, 1]) for (let b of [-1, 1]) B.box(`satin`, 0x26282c, a * 0.52, 0.42, b * 1.03, 0.045, 0.84, 0.045, 0.006); for (let b of [-1, 1]) (B.box(`satin`, 0x26282c, 0, 0.8, b * 1.03, 1.04, 0.04, 0.03, 0.006), B.box(`satin`, 0x26282c, 0, 0.6, b * 1.03, 1.04, 0.03, 0.02, 0.004)); (B.box(`satin`, 0x26282c, 0, 0.3, 0, 1.06, 0.05, 2.06, 0.006), B.pad(`fabric`, 0xd8d0c0, 0, 0.42, 0, 1.0, 0.18, 2.0, 0.06, { n: 7 }), B.pad(`fabric`, z > -5 ? 0x3a4a34 : 0x5a1c18, 0, 0.455, 0.3, 1.05, 0.15, 1.4, 0.05, { n: 8 }), B.pad(`fabric`, 0xe8e2d6, 0, 0.56, -0.76, 0.66, 0.14, 0.36, 0.06)); }); (S.dresser(-9.98, z + 1.0, PI / 2, 0.5, 0.55, 0.5, 0x4a3422, 2), S.lamp(-9.98, G0 + 0.55, z + 1.0)); }
    for (let e = 0; e < 4; e++) S.at(-3.2 - e * 0.62, -9.11, 0, () => { B.box(`satin`, 0x4a5a5c, 0, 1.03, 0, 0.6, 2.04, 0.6, 0.008); B.box(`satin`, 0x54666a, 0, 1.05, 0.305, 0.54, 1.9, 0.016, 0.005); for (let j = 0; j < 4; j++) (B.box(`satin`, 0x1c2224, 0, 1.75 + j * 0.04, 0.314, 0.3, 0.012, 0.004, 0), B.box(`satin`, 0x1c2224, 0, 0.22 + j * 0.04, 0.314, 0.3, 0.012, 0.004, 0)); (B.box(`chrome`, 0xb8bcc0, 0.2, 1.02, 0.325, 0.03, 0.12, 0.02, 0.004), B.cyl(`chrome`, 0xc8a050, 0.2, 0.93, 0.33, 0.02, 0.02, 0.014, 12, { rx: PI / 2 })); }); S.sh(-4.13, -9.1, 3, 1.1); S.blk(-4.13, -9.11, 2.46, 0.6, 2);
    for (let x of [-8, -4.6]) S.troffer(x, -4.8, 0.3, 1.4, 0xffecd0, 1.5); S.rug(-6.4, -5.2, 2.2, 3, [0x3a4a34, 0xc8a050, 0x1c1c1e, 0xd8ccb4]);
    // armoury
    S.ops(6.14, -8.11, 2.38, 1, { c: 0x4a3422, safe: 0x5a1c18 }); for (let x of [5.2, 7.1]) S.pendant(x, -8, 2.5, { col: 0x5a1c18, r: 0.28, c: 0xffe0b8, i: 1.7 }); S.troffer(5, -3.4, 0.3, 1.4, 0xffecd0, 1.5); S.shelfUnit(4.0, -0.42, PI, 2.2, 1.9, 0.44, 0x4a3422, [`shoe`, `ammo`, `box`, `shoe`], 6);
  };
  Object.assign(Z.fitouts, F);

  const pl = (c) => WL.paint(c);
  Object.assign(Z.styles, {
    H_eastside: { k: `eastside`, floor: FL.plank(0x9a6a42, 0.16, 1.5, 0.4), floorT: FL.tile(0xd8ceb8, 0x3a5248, 0.3, 0, 1, 0x8a8478), floorC: FL.plank(0x6a5642, 0.2, 1.3, 0.55), wall: pl(0xd8c8a8), wall2: WL.wood(0x5a3a22, 0.12), wallL: pl(0xb8886a), wallK: pl(0xe6dcc2), wallB: pl(0x7a8a88), wallC: WL.wood(0x7a5c40, 0.2), ceil: CL.plaster(0xeae2d0), trim: 0xe8dfca, base: 0xe8dfca, rail: 0x4a2e1c, railMat: `wood`, thr: 0x5a3a22, ev: 0.25, pbox: [-8.03, 0.12, -1.97, 9.03] },
    H_westend: { k: `westend`, floor: { ...FL.plank(0x6a4428, 0.18, 1.7, 0.62), ts: [0.7, 0.08] }, floorS: { ...FL.conc(0x2a3040, 0.8), t: Z.T.fabric(), ts: [3, 0.4], cell: [0.5, 0.5, 0], gap: [0.0005, 0.002, 0.1, 0.5], grout: 0x14161c, v: [0.1, 0.06, 0.05, 0] }, floorB: FL.plank(0x8a6444, 0.2, 1.5, 0.5), floorC: FL.conc(0x7a7a78, 0.4), wall: pl(0xd4d2ca), wallF: WL.wood(0x5a3a24, 0.15), wallS: pl(0x26324a), wallB: pl(0x4a5a74), wallC: WL.cinder(0x6a7078), ceil: CL.plaster(0xd8d6d0), trim: 0x23262e, base: 0x23262e, thr: 0x3a2416, ev: 0.23, pbox: [-9.03, 3.92, 9.03, 12.03] },
    H_edgewood: { k: `edgewood`, floor: FL.conc(0xa8a49a, 0.3), floorW: FL.plank(0x9a7048, 0.2, 1.8, 0.4), wall: WL.brick(0x8a5444, 0xa09684), kr: `wallF`, wallF: pl(0x2c3a32), wallC: WL.cinder(0x8a8c84), ceil: CL.dark(), trim: 0x1c1f1c, base: 0x1c1f1c, thr: 0x6a6e72, ev: 0.25, pbox: [-11.53, -11.03, 11.53, 11.03] },
    H_oldnatl: { k: `oldnatl`, floor: FL.conc(0x9a9284, 0.34), floorR: { ...FL.conc(0x232426, 0.75), t: Z.T.chip(), ts: [1.2, 0.5], cell: [1, 1, 0], gap: [0.0015, 0.003, 0.4, 0.8], grout: 0x0c0c0d }, floorT: FL.vct(0xd8ccb0, 0x5a1c18, 0, 1), wall: WL.cinder(0xcabfa6), wall2: WL.cinder(0x5a1c18), ceil: CL.plaster(0x8a857a), trim: 0x26282c, base: 0x1c1d1f, rail: 0xc8a050, thr: 0x4a4c50, ev: 0.25, pbox: [-10.53, 0.12, -2.32, 9.53] },
  });

  // swap the visible interior of a hideout; colliders, seats, stash and weapon models stay
  Z.hide = function (n, o) {
    let st = Z.styles[`H_` + n.gang]; if (Z.off || !st) return;
    let { T, et, p, m, c, mats: M } = o, H = p / 2 - 0.5, D = m / 2 - 0.5, drop = new Set([M.Ot, M.kt]);
    for (let q of [...T.children]) {
      if (!q.isMesh || !q.visible) continue; let a = q.position;
      if (q.geometry.type === `PlaneGeometry` && (q.material === M.A || q.material === M.bt || q.material === M.xt)) { T.remove(q); continue; }
      if (Math.abs(a.x) > H || Math.abs(a.z) > D || a.y < 0.2 || a.y > c) continue;
      if (q.geometry.type === `BoxGeometry` && (q.material === M.A || q.material === M.yt)) q.visible = !1; else T.remove(q);
    }
    for (let q of [...et.children]) { if (q.isMesh ? q.material !== M.j : q.children[0]?.material === M.Gt) et.remove(q); }
    et.traverse((q) => { q.isMesh && q.material.color?.getHex() === 4988309 && q.material.color.setHex(0x2a2f3a); });
    let r = { id: `H_` + n.gang, x: n.x, z: n.z, y: o.y, yaw: o.yaw, m: p, h: m, c, st };
    Z.add(r);
  };
})(z6i);
//HIDE_END

/* build queue and game hooks */
(function (Z) {
  // all signs (or neon, or screens) of a room move into one texture and one mesh
  const pack = (S, pre, tx) => {
    let ks = Object.keys(S.B.b).filter((k) => k.startsWith(pre)); if (ks.length < 2) return;
    let I = ks.map((k) => { let b = S.B.b[k], im = tx(k).image, w = 0; for (let i = 0; i < b.p.length; i += 3) w = Math.max(w, Math.hypot(b.p[i] - b.p[0], b.p[i + 2] - b.p[2])); return { k, b, im, w: im.width, h: im.height, s: w }; });
    if (pre === `sign:`) { I.sort((a, b) => b.s - a.s); let y = 0; I.forEach((q, i) => { let big = q.s > 1.3 && i < 3; ((q.w = big ? 1024 : 512), (q.h = big ? 256 : 128)); }); }
    let x = 0, y = 0, rh = 0, W = Math.max(...I.map((q) => q.w)); I.forEach((q) => { x + q.w > W && ((x = 0), (y += rh), (rh = 0)); ((q.x = x), (q.y = y), (x += q.w), (rh = Math.max(rh, q.h))); });
    let H = y + rh, t = Z.tex(Z.cv(W, H, (c) => I.forEach((q) => c.drawImage(q.im, q.x, q.y, q.w, q.h))), 1, 0), n = pre + `all`, o = { p: [], n: [], u: [], c: [], i: [] };
    for (let { b, x, y, w, h, k } of I) { let e = o.p.length / 3; for (let i = 0; i < b.u.length; i += 2) (o.u.push((x + 1 + Math.min(1, Math.max(0, b.u[i])) * (w - 2)) / W, 1 - (y + 1 + (1 - b.u[i + 1]) * (h - 2)) / H)); for (let q of [`p`, `n`, `c`]) for (let v of b[q]) o[q].push(v); for (let v of b.i) o.i.push(v + e); delete S.B.b[k]; }
    ((S.B.b[n] = o), (S.tex[n] = t));
    if (S.D[I[0].k]) { let L = 0; I.forEach((q) => (L += S.D[q.k].length)); let g = (S.D[n] = new Float32Array(L)), a = 0; I.forEach((q) => (g.set(S.D[q.k], a), (a += S.D[q.k].length))); }
  };
  Z.build = function* (o) {
    let S = new Z.Room(o.id, o.m, o.h, o.st || Z.styles[o.id], o.c), t0 = performance.now();
    (o.c || S.shell(), yield, Z.fitouts[S.st.k](S), yield);
    let R = S.R, D = yield* Z.bake(R, S.B), g = o.root, U = (S.D = D) && S.U, V = [U.uA0, U.uA1, U.uA2];
    R.amb.forEach((c, i) => { let q = [R.alb?.[0] ?? 0.35, 0.5, 0.5][i]; ((V[i].value.x = c[0] * 1.2), (V[i].value.y = c[1] * 1.2), (V[i].value.z = c[2] * 1.2)); });
    S.refl.sort((a, b) => b[2] * b[3] - a[2] * a[3]).slice(0, 10).forEach((r, i) => { let L = U.uLr.value[i], C = U.uLc.value[i]; ((L.x = r[0]), (L.y = r[1]), (L.z = r[2]), (L.w = r[3]), (C.x = r[5]), (C.y = r[6]), (C.z = r[7]), (C.w = r[4])); });
    pack(S, `sign:`, (k) => S.tex[k]); pack(S, `neon:`, (k) => S.tex[k]); pack(S, `scr:`, (k) => Z.screen(k.slice(4)));
    let vn = 0;
    for (let k in S.B.b) {
      let b = S.B.b[k]; if (!b.i.length) continue;
      vn += b.p.length / 3;
      let me = Z.mesh(b, D[k], Z.material(S, k));
      ((me.name = `z6i_` + k), k === `glass` ? (me.renderOrder = 3) : k.startsWith(`neon`) ? (me.renderOrder = 4) : k === `sh` && (me.renderOrder = 1));
      (g.add(me), me.updateMatrixWorld(!0));
      yield;
    }
    ((o.done = !0), (o.S = S), (o.verts = vn));
    S.B = S.D = null;
  };
  // strip the placeholder interior of a store; colliders stay as invisible ray proxies
  Z.shop = function (n, o) {
    if (Z.off || !Z.styles[n.id]) return !1;
    let keep = new Set(o.keep), { grp, m, h } = o;
    for (let c of [...grp.children.slice(o.i0), ...o.planes]) {
      if (c.isLight) continue;
      if (!c.isMesh) { if (n.shopType === `armory`) continue; grp.remove(c); continue; }
      if (keep.has(c)) c.visible = !1; else grp.remove(c);
    }
    Z.add({ id: n.id, x: n.x, z: n.z, y: o.v, yaw: o.yaw, m, h });
    return !0;
  };
  // one cube capture per room, box-projected in the shader: real reflections in floors, chrome, glass and mirrors
  Z.probe = function (r, G) {
    let U = r.S.U, rd = G.renderer, sc = G.scene, on = [], P = uP(r);
    let rt = (r.rt ||= new Tc(256, { type: 1016, generateMipmaps: !0, minFilter: 1008, magFilter: 1006 })),
      cam = (r.cc ||= new Js(0.05, 60, rt));
    let px = U.uPx.value.x, pz = U.uPx.value.y, cy = Math.cos(r.yaw), sy = Math.sin(r.yaw);
    ((cam.position.x = r.x + px * cy + pz * sy), (cam.position.y = r.y + 1.55), (cam.position.z = r.z - px * sy + pz * cy), cam.layers.set(9), cam.updateMatrixWorld(!0));
    sc.traverse((o) => { o.isLight && (o.layers.enable(9), on.push(o)); });
    r.root.traverse((o) => { o.isMesh && !/^z6i_(sh|glass)/.test(o.name) && o.layers.enable(9); });
    let bg = sc.background, fg = sc.fog, au = rd.shadowMap.autoUpdate, nu = rd.shadowMap.needsUpdate, cc = rd.getClearColor(new Bn()), ca = rd.getClearAlpha(), vis = r.root.visible;
    ((sc.background = null), (rd.shadowMap.autoUpdate = !1), (rd.shadowMap.needsUpdate = !1), rd.setClearColor(0, 0), (r.root.visible = !0));
    ((U.uPb.value.z = 0), (U.tPb.value = null));
    try { cam.update(rd, sc); } finally {
      ((sc.background = bg), (rd.shadowMap.autoUpdate = au), (rd.shadowMap.needsUpdate = nu), rd.setClearColor(cc, ca), (r.root.visible = vis));
      on.forEach((o) => o.layers.disable(9));
    }
    ((U.tPb.value = rt.texture), (P.x = Math.cos(r.yaw)), (P.y = Math.sin(r.yaw)), (P.z = 1));
    ((r.pk = f0.uSkyRefl.value.clone()), (r.pt = performance.now()));
  };
  // only again when the sky colour has clearly moved, and never more than once in three seconds
  const stale = (r) => { let a = r.pk, b = f0.uSkyRefl.value; return !a || (performance.now() - r.pt > 3e3 && Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) > 0.06 + 0.12 * (a.g + b.g)); };
  const uP = (r) => r.S.U.uPb.value;
  Z.add = (r) => { ((r.R = Math.hypot(r.m, r.h) / 2), Z.rooms.push(r)); };
  Z.lq = (G) => G.graphicsQuality === `low` || !!G.isSoftwareGl;
  Z.start = (r, scene) => { let g = (r.root = new R()); (g.position.set(r.x, r.y, r.z), (g.rotation.y = r.yaw), (g.name = `z6i_` + r.id), g.updateMatrixWorld(!0), scene.add(g), (r.gen = r.make ? r.make(r) : Z.build(r))); };
  Z.tick = function (G) {
    let X = G.playerX, Y = G.playerZ, best = null, bd = 1e9, pb = 1;
    for (let r of Z.rooms) {
      let d = Math.hypot(r.x - X, r.z - Y) - r.R;
      if (r.root) {
        // shops only open to the street in front; hideouts have windows on every side
        let c = G.camera.position, dx = c.x - r.x, dz = c.z - r.z, f = dx * Math.sin(r.yaw) + dz * Math.cos(r.yaw), s = Math.abs(dx * Math.cos(r.yaw) - dz * Math.sin(r.yaw)), D = Math.hypot(dx, dz) - r.R, inn = s < r.m / 2 && Math.abs(f) < r.h / 2;
        r.root.visible = inn || (r.c ? D < 26 : D < 36 && f > r.h / 2 - 1);
        let L = G.postPipeline?.planarHide; if (L) { let i = L.indexOf(r.root), hide = inn || D > 12; hide ? i < 0 && L.push(r.root) : i >= 0 && L.splice(i, 1); }
      }
      if (r.done && r.S && !r.err) {
        if (d > 70) r.rt && (r.rt.dispose(), (r.rt = r.cc = null), (r.S.U.uPb.value.z = 0), (r.S.U.tPb.value = null), (r.pk = void 0));
        else if (d < 24 && stale(r) && !Z.lq(G) && pb-- > 0) try { Z.probe(r, G); } catch (e) { ((r.err = e), (r.S.U.uPb.value.z = 0)); }
      }
      if (!r.done && d < 62 && d < bd) ((bd = d), (best = r));
    }
    if (!best) return;
    best.root || Z.start(best, G.scene);
    let t = performance.now(), lim = bd < 4 ? 400 : bd < 14 ? 16 : Z.budget;
    do { if (best.gen.next().done) { ((best.gen = null), (best.done = !0)); break; } } while (performance.now() - t < lim);
    best.ms = (best.ms || 0) + performance.now() - t;
  };
})(z6i);
