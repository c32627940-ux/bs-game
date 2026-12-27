/* ===== the city outdoors: ground, walls, planting, street clutter, light ===== */
/* Roads as [centre, half width]: north-south ones by x, east-west ones by z. */
var z6cNS = [[-228, 7], [-148, 7], [-72, 5.5], [0, 10], [72, 5.5], [148, 7], [228, 7]],
  z6cEW = [[-188, 7], [-112, 7], [-62, 5.8], [0, 8], [62, 5.8], [112, 7], [188, 7]],
  z6cU = { ground: { value: null }, mask: { value: null }, asph: { value: null }, turf: { value: null } };
/* metres inside the kerb line (negative: metres away from the nearest road) */
function z6cCurb(x, z) {
  let d = -999;
  for (let [c, w] of z6cNS) d = Math.max(d, w - Math.abs(x - c));
  for (let [c, w] of z6cEW) d = Math.max(d, w - Math.abs(z - c));
  return d;
}
function z6cRnd(s) {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

var z6cNoise = `
  float z6h(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 z6h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  float z6n(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(z6h(i), z6h(i + vec2(1.0, 0.0)), f.x), mix(z6h(i + vec2(0.0, 1.0)), z6h(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  // how dry and tan the turf is here; blades and ground share it
  float z6dry(vec2 p) { return z6n(p * 0.055) * 0.55 + z6n(p * 0.31 + 4.0) * 0.45; }
  uniform sampler2D uZ6Ground, uZ6Mask;
  float z6ground(vec2 p) { return texture2D(uZ6Ground, p / vec2(592.0, 484.0) + 0.5).r; }
  // r: turf, g: open lot (dirt and weeds instead of paving)
  vec2 z6mask(vec2 p) { return texture2D(uZ6Mask, p / vec2(600.0, 484.0) + 0.5).rg; }
`;
var z6cGround = `
  uniform sampler2D uZ6Asph, uZ6Turf;
  // x: metres inside the kerb of a north-south road, y: of an east-west one, z/w: signed offset from that centre line
  vec4 z6road(vec2 p) {
    vec4 r = vec4(-99.0, -99.0, 0.0, 0.0);
    ${z6cNS.map(([c, w]) => `{ float d = p.x - (${c.toFixed(1)}), i = ${w.toFixed(1)} - abs(d); if (i > r.x) { r.x = i; r.z = d; } }`).join("\n    ")}
    ${z6cEW.map(([c, w]) => `{ float d = p.y - (${c.toFixed(1)}), i = ${w.toFixed(1)} - abs(d); if (i > r.y) { r.y = i; r.w = d; } }`).join("\n    ")}
    return r;
  }
  // distance in metres to a meandering line
  float z6vein(vec2 p, float f, float o) {
    vec2 q = p * f + o + (z6n(p * f * 4.0 + o) - 0.5) * 0.34;
    float n = z6n(q) - 0.5, e = 0.08;
    vec2 g = vec2(z6n(q + vec2(e, 0.0)) - 0.5 - n, z6n(q + vec2(0.0, e)) - 0.5 - n) / e;
    return abs(n) / max(length(g), 0.22) / f;
  }
  float z6line(float d, float w, float px) { return (1.0 - smoothstep(w, w + max(px, 0.006), d)) * clamp(w / px * 1.4, 0.0, 1.0); }
  // pine straw: short crossed strokes, clumped
  float z6straw(vec2 p, float px) {
    if (px > 0.03) return 0.42;
    float s = 0.0;
    for (int i = 0; i < 3; i++) {
      float a = 0.5 + float(i) * 1.07; vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
      s = max(s, smoothstep(0.66, 0.8, z6n(q * vec2(7.0, 95.0) + float(i) * 17.0)));
    }
    return mix(s, 0.42, smoothstep(0.004, 0.03, px));
  }
  vec3 z6turf(vec2 p, float px) {
    vec3 a = texture2D(uZ6Turf, p / 1.7).rgb, b = texture2D(uZ6Turf, mat2(0.8, -0.6, 0.6, 0.8) * p / 2.9 + 0.37).rgb;
    vec3 t = mix(a, b, smoothstep(0.35, 0.65, z6n(p * 0.45)));
    float l = dot(t, vec3(0.3, 0.6, 0.1)), dry = z6dry(p);
    vec3 green = mix(vec3(l), t, 0.72) * vec3(1.02, 0.86, 0.74), tan_ = l * vec3(2.1, 1.62, 0.86);
    vec3 c = mix(green, tan_, smoothstep(0.34, 0.68, dry) * 0.86);
    float bare = smoothstep(0.62, 0.78, z6n(p * 0.23 + 9.0) * 0.7 + z6n(p * 1.7) * 0.3 + (l - 0.12) * -0.6);
    c = mix(c, vec3(0.186, 0.128, 0.084) * (0.62 + 0.7 * z6n(p * 5.0)) * (0.8 + 0.4 * z6n(p * 41.0)), bare * 0.85);
    return c;
  }
  vec3 z6soil(vec2 p, float px) {
    float g = z6n(p * 3.1) * 0.5 + z6n(p * 19.0) * 0.3 + z6n(p * 70.0) * 0.2;
    vec3 c = mix(vec3(0.17, 0.112, 0.07), vec3(0.27, 0.19, 0.125), z6n(p * 0.16)) * (0.6 + 0.8 * g);
    float stones = smoothstep(0.76, 0.84, z6n(p * 26.0));
    return mix(c, vec3(0.3, 0.27, 0.235), stones * 0.6);
  }
  float z6rough = 0.9;   // set along with the colour
  float z6flat = 0.0;    // 1: smooth tar, no gravel relief
  vec3 z6asphalt(vec2 p, vec4 r, float px, vec3 marks, bool junction) {
    float near = 1.0 - smoothstep(0.01, 0.05, px);
    vec3 a = texture2D(uZ6Asph, p / 1.55).rgb, b = texture2D(uZ6Asph, mat2(0.6, -0.8, 0.8, 0.6) * p / 2.35 + 0.21).rgb;
    vec3 t = mix(a, b, smoothstep(0.38, 0.62, z6n(p * 0.55)));
    float l = dot(t, vec3(0.33));
    // worn, sun-bleached Georgia asphalt: warm grey, not black
    vec3 c = vec3(0.150, 0.146, 0.138) * mix(1.0, l / 0.106, 0.62) * (0.76 + 0.34 * z6n(p * 0.045) + 0.2 * z6n(p * 0.21 + 3.0));
    float rough = 0.9;
    bool ns = r.x > r.y;
    vec2 q = ns ? vec2(r.z, p.y) : vec2(r.w, p.x);            // across, along
    float curb = max(r.x, r.y), hw = curb + abs(q.x);
    if (curb > 0.0) {
      // utility cuts and repaving
      vec2 cell = floor(q / vec2(3.4, 9.0)), f = (q / vec2(3.4, 9.0) - cell) * vec2(3.4, 9.0);
      vec2 h = z6h2(cell + (ns ? 11.0 : 47.0));
      if (h.x < 0.2) {
        vec2 lo = vec2(0.2 + h.y * 0.9, 0.6 + h.y * 3.0), hi = vec2(3.1 - h.y * 0.8, 8.2 - h.x * 18.0);
        vec2 e = min(f - lo, hi - f) + (z6n(p * 5.0) - 0.5) * 0.05;
        float in_ = min(e.x, e.y), m = smoothstep(-0.01, 0.02 + px, in_);
        c = mix(c, c * (h.y < 0.7 ? vec3(0.6, 0.61, 0.63) : vec3(1.22, 1.2, 1.16)), m);
        float tar = 1.0 - smoothstep(0.035, 0.05 + px, abs(in_));
        c = mix(c, vec3(0.024), tar * 0.8); rough = mix(rough, 0.42, tar);
      }
      // wheel paths polished dark, an oily stripe down the middle of each lane
      float lanes = hw > 9.0 ? 2.0 : hw > 6.5 ? 2.0 : 1.0, lw = hw / lanes;
      float u = (fract(abs(q.x) / lw) - 0.5) * lw, wear = 0.55 + 0.45 * z6n(vec2(q.y * 0.07, floor(q.x / lw)));
      float track = exp(-pow((abs(u) - 0.86) / 0.3, 2.0)), oil = exp(-pow(u / 0.34, 2.0)) * z6n(vec2(q.y * 0.35, q.x * 2.0));
      c *= 1.0 - (track * 0.24 + oil * 0.34) * wear;
      rough -= track * 0.1 * wear;
    }
    // cracks: wide ones sealed with tar, hairlines left open
    float zone = smoothstep(0.42, 0.62, z6n(p * 0.085 + 5.0));
    float seal = z6line(z6vein(p, 0.23, 7.0), 0.034 + 0.02 * z6n(p * 2.0), px) * zone * smoothstep(0.3, 0.5, z6n(p * 0.4 + 2.0));
    c = mix(c, vec3(0.02), seal * 0.86); rough = mix(rough, 0.4, seal); z6flat = seal;
    if (px < 0.05) {
      float hair = z6line(min(z6vein(p, 0.62, 31.0), z6vein(p, 1.15, 53.0) + 0.004), 0.004, px) * smoothstep(0.4, 0.66, z6n(p * 0.16 + 21.0));
      c *= 1.0 - hair * 0.72;
    }
    // drips and spills
    vec2 s = p / 2.7, sc = floor(s); vec2 sh = z6h2(sc + 71.0);
    float rad = 0.05 + 0.15 * sh.x * sh.x, sd = length(fract(s) - 0.25 - sh * 0.5) + (z6n(p * 7.0) - 0.5) * 0.09;
    float spill = (1.0 - smoothstep(rad * 0.55, rad, sd)) * step(0.62, sh.y);
    c *= 1.0 - spill * 0.55; rough = mix(rough, 0.55, spill * 0.8);
    // paint, rubbed through to the stone
    float white = smoothstep(0.34, 0.52, min(marks.r, min(marks.g, marks.b))), yel = smoothstep(0.16, 0.34, marks.r - marks.b);
    float paint = max(white, yel);
    if (paint > 0.0 && !junction) {
      float worn = smoothstep(0.24, 0.62, z6n(p * 1.1) * 0.5 + z6n(p * 9.0) * 0.3 + (1.0 - l * 4.2) * 0.32);
      c = mix(c, yel > white ? vec3(0.50, 0.315, 0.065) : vec3(0.50, 0.49, 0.455), paint * worn * 0.86);
      rough = mix(rough, 0.62, paint * worn);
    }
    if (curb > 0.0 && min(r.x, r.y) < 0.0) {
      // the gutter collects silt, leaves and pine straw
      float drift = z6n(p * 0.32 + 13.0) * 0.65 + z6n(p * 1.4) * 0.35;
      float g = exp(-curb / (0.22 + drift * 0.55));
      c = mix(c, vec3(0.075, 0.058, 0.042), clamp(g * 0.85, 0.0, 0.8));
      float lit = smoothstep(0.42, 0.7, drift) * (1.0 - smoothstep(0.1, 0.35 + drift * 1.1, curb));
      c = mix(c, vec3(0.30, 0.135, 0.05) * (0.55 + 0.7 * z6n(p * 31.0)), z6straw(p, px) * lit * 0.92);
      rough = mix(rough, 0.95, max(g, lit));
    }
    z6rough = rough;
    return c;
  }
  vec3 z6paving(vec3 tex, vec2 p, vec4 r, float px, bool lot) {
    // slabs a metre and a half square, each poured and patched on its own day
    vec2 g = p / 1.5, id = floor(g), f = fract(g); vec2 h = z6h2(id + 5.0);
    float l = dot(texture2D(uZ6Asph, p / 1.1).rgb, vec3(0.33)) / 0.106;
    vec3 base = mix(vec3(0.335, 0.305, 0.262), vec3(0.275, 0.262, 0.24), h.x);
    vec3 grain = tex / vec3(0.377, 0.318, 0.24);
    vec3 c = base * mix(vec3(1.0), grain, 0.55) * (0.93 + 0.07 * l) * (0.82 + 0.3 * h.y) * (0.78 + 0.4 * z6n(p * 0.23));
    float e = min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) * 1.5;
    float joint = 1.0 - smoothstep(0.008, 0.02 + px, e);
    float weed = smoothstep(0.55, 0.75, z6n(p * 1.3 + 8.0));
    c = mix(c, mix(vec3(0.05, 0.043, 0.034), vec3(0.075, 0.085, 0.028), weed), joint * 0.85);
    c *= 1.0 - 0.3 * exp(-e / 0.05) * z6n(p * 4.0);
    if (px < 0.05) {
      float crack = z6line(z6vein(p, 0.55, 90.0), 0.005, px) * step(0.55, z6h(id + 0.5));
      c *= 1.0 - crack * 0.75;
      // chewing gum, old and black
      vec2 q = p / 0.62; vec2 k = z6h2(floor(q) + 3.0);
      float gum = 1.0 - smoothstep(0.028, 0.045, length(fract(q) - 0.2 - k * 0.6));
      c *= 1.0 - gum * step(0.72, k.x) * 0.6;
    }
    float stain = smoothstep(0.56, 0.8, z6n(p * 0.62 + 40.0) * 0.6 + z6n(p * 2.7) * 0.4);
    c *= mix(vec3(1.0), vec3(0.6, 0.57, 0.54), stain * 0.75);
    float out_ = -max(r.x, r.y);
    z6rough = 0.9 - stain * 0.12;
    if (lot && out_ > -0.4 && out_ < 0.24) c = mix(vec3(0.36, 0.34, 0.305) * (0.65 + 0.5 * z6n(p * 3.0)), vec3(0.1, 0.085, 0.07), smoothstep(0.35, 0.75, z6n(p * vec2(1.4) + 60.0)) * 0.6);
    float drift = z6n(p * 0.29 + 13.0) * 0.6 + z6n(p * 1.7) * 0.4;
    float straw = smoothstep(0.52, 0.76, drift) * (0.35 + 0.65 * exp(-max(out_, 0.0) / 1.2));
    if (lot) {
      vec2 m = z6mask(p);
      float edge = m.g + (z6n(p * 1.9) - 0.5) * 0.5 + (z6n(p * 9.0) - 0.5) * 0.16;
      float open_ = smoothstep(0.46, 0.56, edge);
      if (open_ > 0.0) {
        float grow = smoothstep(0.36, 0.6, z6n(p * 0.13 + 2.0) * 0.6 + z6n(p * 0.9) * 0.4 + 0.08);
        vec3 s = mix(z6soil(p, px), z6turf(p, px), grow);
        c = mix(c, s, open_);
        // broken edge of the concrete throws a little shade
        c *= 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.05, abs(edge - 0.5)));
        straw = mix(straw, smoothstep(0.5, 0.72, drift), open_);
        z6rough = mix(z6rough, 0.96, open_); z6flat = open_ * 0.5;
      }
    }
    c = mix(c, vec3(0.31, 0.14, 0.052) * (0.5 + 0.8 * z6n(p * 33.0)), z6straw(p, px) * straw * 0.9);
    return c;
  }
`;
/* kinds: 0 anything standing, 1 plain asphalt, 2 marked road, 3 block slab, 4 turf, 5 other paving */
function z6cityShade(e, k) {
  Object.assign(e.uniforms, { uZ6Ground: z6cU.ground, uZ6Mask: z6cU.mask, uZ6Asph: z6cU.asph, uZ6Turf: z6cU.turf });
  let f = e.fragmentShader.replace(`#include <common>`, `#include <common>\n${z6cNoise}${k && k < 6 ? z6cGround : ``}`);
  if (!k || k === 6) {
    f = f.replace(
      `diffuseColor.rgb *= patina * wetDarken;`,
      `diffuseColor.rgb *= patina * wetDarken;
      {
        float zOpen = skyOpen(airPos), zUp = vArchWorldNormal.y, zPx = length(fwidth(vArchWorldPos));
        vec2 zP = abs(zUp) > 0.65 ? vArchWorldPos.xz : vec2(vArchWorldPos.x + vArchWorldPos.z, vArchWorldPos.y);
        if (zOpen > 0.02) {
          ${k === 6 ? `{
            // fired brick is pale and mixed, not one deep red
            vec2 zB = floor(vec2(zP.x / 0.21, zP.y / 0.075)); float zR = z6h(zB);
            float zL = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
            diffuseColor.rgb = mix(vec3(zL) * vec3(1.12, 0.97, 0.88), diffuseColor.rgb, 0.56) * mix(2.0, 1.0, smoothstep(0.1, 0.4, zL)) * mix(1.0, 0.78 + 0.44 * zR, 1.0 - smoothstep(0.02, 0.08, zPx));
          }` : ``}
          float zH = vArchWorldPos.y - z6ground(vArchWorldPos.xz);
          // nothing outdoors is one flat colour
          float zM = z6n(zP * 1.7) * 0.4 + z6n(zP * 6.5) * 0.35 + mix(z6n(zP * 31.0), 0.5, smoothstep(0.01, 0.04, zPx)) * 0.25;
          vec3 zC = diffuseColor.rgb * (0.86 + 0.28 * zM);
          if (abs(zUp) < 0.5) {
            // rain has run down it for years, and splashed mud up from the ground
            float zS = z6n(vec2(zP.x * 5.5, zP.y * 0.22)) * 0.6 + z6n(vec2(zP.x * 19.0, zP.y * 0.5 + 7.0)) * 0.4;
            zS = smoothstep(0.5, 0.82, zS) * (0.5 + 0.5 * z6n(vec2(zP.x * 0.8, 3.0)));
            zC *= mix(vec3(1.0), vec3(0.66, 0.63, 0.59), zS * 0.7);
            float zG = smoothstep(1.0, 0.0, zH + (z6n(zP * 2.3) - 0.5) * 0.7);
            zC = mix(zC, zC * vec3(0.52, 0.45, 0.38) + vec3(0.008, 0.005, 0.003), zG * 0.68);
          } else if (zUp > 0.9 && zH < 0.32 && !(gl_FrontFacing == false)) {
            // thin painted shapes on the road: scuffed through to the asphalt
            float zW = smoothstep(0.3, 0.5, min(zC.r, min(zC.g, zC.b)));
            float zK = smoothstep(0.34, 0.6, z6n(zP * 1.3) * 0.45 + z6n(zP * 8.0) * 0.35 + z6n(zP * 37.0) * 0.2);
            zC = mix(zC, mix(vec3(0.135, 0.131, 0.124), zC * 0.74, zK), zW * 0.9);
          } else if (zUp > 0.65 && zH > 0.7) {
            zC *= mix(0.72, 1.06, smoothstep(0.3, 0.7, z6n(zP * 0.7) * 0.6 + zM * 0.4));
          }
          diffuseColor.rgb = mix(diffuseColor.rgb, zC, zOpen);
        }
      }`,
    );
  } else {
    let body =
      k === 1 || k === 2
        ? `z6asphalt(zP, zR, zPx, ${k === 2 ? `sampledDiffuseColor.rgb` : `vec3(0.0)`}, false)`
        : k === 4
          ? `z6turf(zP, zPx)`
          : `z6paving(texture2D(map, zP / 3.0).rgb, zP, zR, zPx, ${k === 3})`;
    f = f
      .replace(
        `diffuseColor.rgb *= patina * wetDarken;`,
        `vec2 zP = vArchWorldPos.xz; vec4 zR = z6road(zP);
        float zPx = max(length(dFdx(zP)), length(dFdy(zP))) * 0.7;
        if (${k === 4 ? `true` : `vArchWorldNormal.y > 0.65`}) {
          diffuseColor.rgb = ${body};
          ${k === 4 ? `{ float d_ = z6n(zP * 0.27 + 13.0) * 0.6 + z6n(zP * 1.6) * 0.4;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.31, 0.14, 0.052) * (0.5 + 0.8 * z6n(zP * 33.0)), z6straw(zP, zPx) * smoothstep(0.5, 0.75, d_) * 0.85); z6rough = 0.95; }` : ``}
        }
        diffuseColor.rgb *= wetDarken;`,
      )
      .replace(
        `#include <normal_fragment_maps>`,
        `#ifdef USE_NORMALMAP_TANGENTSPACE
          {
            vec2 zUv = vNormalMapUv;
            if (vArchWorldNormal.y > 0.65) zUv = vArchWorldPos.xz / ${k === 4 ? `1.7` : k > 2 ? `3.0` : `1.55`};
            vec3 zN = texture2D(normalMap, zUv).xyz * 2.0 - 1.0;
            zN.xy *= normalScale * ${k === 4 ? `1.1` : k > 2 ? `0.55` : `0.8`} * (1.0 - z6flat * 0.85);
            normal = normalize(tbn * zN);
          }
        #endif`,
      )
      .replace(`#include <roughnessmap_fragment>`, `float roughnessFactor = vArchWorldNormal.y > 0.65 ? z6rough : 0.9;`);
  }
  e.fragmentShader = f;
}
/* tells every batched material which ground it is, before v0 compiles them */
function z6cityTag(G) {
  let t0 = performance.now();
  let t = G.textures,
    of = new Map();
  for (let [k, ...v] of [[1, t.asphalt], [2, t.avenueRoad, t.residentialRoad], [5, t.sidewalk], [4, t.grassTurf], [6, t.brickEast, t.dirtyBrickExterior, d_().brickColor]]) for (let x of v) of.set(x.source, k);
  ((z6cU.asph.value = t.asphalt), (z6cU.turf.value = t.grassTurf));
  let slab = new Set(G.map.wetSurfaceMaterials.map((e) => e.mat));
  G.scene.traverse((o) => {
    let m = o.material;
    if (!o.isMesh || !m || Array.isArray(m) || !m.map) return;
    m.map.source === t.skylineTowerColor.source && z6cTower(m);
    let k = of.get(m.map.source);
    if (!k) return;
    m.userData.z6g = k === 5 && slab.has(m) ? 3 : k;
    k < 6 && !m.userData.__worldWeathering && v0(o);
  });
  z6cGrass(G);
  G.z6cityStats.tag = performance.now() - t0;
}
function z6cHalf(v) {
  let s = v < 0 ? 0x8000 : 0,
    a = Math.abs(v);
  if (a < 6.2e-5) return s;
  let e = Math.floor(Math.log2(a)),
    m = Math.round((a / 2 ** e - 1) * 1024);
  return (m > 1023 && ((m = 0), e++), s | ((e + 15) << 10) | m);
}
/* one canvas pixel per metre: which ground is open, which is lawn; then planting and clutter on it.
   Runs once the map exists and before physics and navigation read its colliders. */
function z6cityPlan(G) {
  G.z6cityStats = { colliders: G.map.colliders.length };
  let t0 = performance.now();
  let map = G.map,
    t = G.textures,
    W = 600,
    D = 484,
    rnd = z6cRnd(6006),
    scene = G.scene;
  scene.updateMatrixWorld(!0);
  let gw = 297, gd_ = 243, hf = new Uint16Array(gw * gd_);
  for (let j = 0; j < gd_; j++) for (let i = 0; i < gw; i++) hf[j * gw + i] = z6cHalf(O0(((i + 0.5) / gw - 0.5) * 592, ((j + 0.5) / gd_ - 0.5) * 484));
  let gt = new zi(hf, gw, gd_, 1028, 1016);
  ((gt.minFilter = gt.magFilter = D_lin()), (gt.needsUpdate = !0), (z6cU.ground.value = gt));

  let mk = () => {
      let c = document.createElement(`canvas`);
      return ((c.width = W), (c.height = D), c.getContext(`2d`, { willReadFrequently: !0 }));
    },
    lot = mk(),
    lawn = mk(),
    rect = (c, f, x0, x1, z0, z1) => ((c.fillStyle = f), c.fillRect(x0 + W / 2, z0 + D / 2, x1 - x0, z1 - z0));
  for (let c of [lot, lawn]) rect(c, `#000`, -W / 2, W / 2, -D / 2, D / 2);
  for (let [a, b] of k0) for (let [c, d] of A0) rect(lot, `#fff`, a + 4.6, b - 4.6, c + 4.6, d - 4.6);
  let turf = t.grassTurf.source,
    slab = t.sidewalk.source,
    bb = new ir(),
    sz = new L(),
    flats = [];
  scene.traverse((o) => {
    let m = o.material;
    if (!o.isMesh || o.isInstancedMesh || !o.geometry || Array.isArray(m) || !m.visible || !o.visible) return;
    o.geometry.boundingBox || o.geometry.computeBoundingBox();
    (bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld), bb.getSize(sz));
    if (sz.x * sz.z < 2.5 || sz.x > 440 || Math.min(sz.x, sz.z) < 0.5) return;
    let isTurf = m.map?.source === turf,
      cx = (bb.min.x + bb.max.x) / 2,
      cz = (bb.min.z + bb.max.z) / 2;
    if (Math.abs(cx) > 296 || Math.abs(cz) > 240) return;
    if (o.geometry.type === `BoxGeometry` && o.geometry.parameters.height === 0.72 && m.map?.source === slab) return;
    let g = O0(cx, cz);
    if (bb.min.y - g > 1.2 || bb.min.y - g < -6 || (sz.y > 0.8 && !o.userData.terrainConformed)) return;
    flats.push([isTurf, bb.min.x, bb.max.x, bb.min.z, bb.max.z]);
  });
  for (let [isTurf, a, b, c, d] of flats) (rect(lot, `#000`, a, b, c, d), isTurf && rect(lawn, `#fff`, a + 0.1, b - 0.1, c + 0.1, d - 0.1));
  for (let c of map.colliders) {
    let w = c.maxX - c.minX,
      d = c.maxZ - c.minZ,
      big = (w > 3 && d > 3 && c.maxY - c.minY > 2.5) || w * d > 60,
      m = big ? 2.6 : 0.05;
    (rect(lawn, `#000`, c.minX - 0.05, c.maxX + 0.05, c.minZ - 0.05, c.maxZ + 0.05), big && rect(lot, `#000`, c.minX - m, c.maxX + m, c.minZ - m, c.maxZ + m));
  }
  let La = lot.getImageData(0, 0, W, D).data,
    Lb = lawn.getImageData(0, 0, W, D).data,
    mask = new Uint8Array(W * D * 4);
  for (let i = 0; i < W * D; i++) ((mask[i * 4] = Lb[i * 4]), (mask[i * 4 + 1] = La[i * 4]));
  let mt = new zi(mask, W, D);
  ((mt.minFilter = mt.magFilter = D_lin()), (mt.needsUpdate = !0), (z6cU.mask.value = mt));

  // places people stand, meet, shop and spawn
  let pts = [],
    walk = (o, n) => {
      if (!o || typeof o != `object` || n > 5 || o.isObject3D || o.isMaterial) return;
      typeof o.x == `number` && typeof o.z == `number` && pts.push([o.x, o.z]);
      for (let k in o) walk(o[k], n + 1);
    };
  for (let k of [`civilianWaypoints`, `cutWaypoints`, `coverSpots`, `blockHangouts`, `hangoutSeats`, `spawns`, `stores`, `hideouts`, `trainStations`, `territories`, `elTrainWaypoints`]) walk(map[k], 0);
  for (let d of map.hoodDogs) pts.push([d.rig.group.position.x, d.rig.group.position.z]);
  let cols = map.colliders.slice(),
    free = (x, z, r, people) =>
      !cols.some((c) => x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) && !pts.some((p) => Math.hypot(p[0] - x, p[1] - z) < people),
    blocked = new Set(),
    at = (x, z) => { let i = ((z + D / 2) | 0) * W + ((x + W / 2) | 0); return mask[i * 4 + 1] > 128 && !blocked.has(i); },
    openAt = (x, z, r) => at(x, z) && at(x + r, z) && at(x - r, z) && at(x, z + r) && at(x, z - r),
    solid = new hi({ visible: !1 }),
    block = (x, z, w, d, h, vault) => {
      let y = O0(x, z),
        c = { minX: x - w / 2, maxX: x + w / 2, minY: y - 1.5, maxY: y + h, minZ: z - d / 2, maxZ: z + d / 2, vaultable: !!vault };
      (map.colliders.push(c), cols.push(c));
      if (!vault) {
        let b = new z6cMesh(new B(w, h, d), solid);
        (b.position.set(x, y + h / 2, z), b.updateMatrixWorld(!0), (b.matrixAutoUpdate = !1), (b.userData.terrainConformed = !0), scene.add(b), map.raycastMeshes.push(b));
      }
    };

  // garden apartments where a whole lot stands empty
  let apts = z6cLots(mask, W, D, 27, 17, (x, z, a, b) => !pts.some((p) => Math.abs(p[0] - x) < a + 1 && Math.abs(p[1] - z) < b + 1) && !map.colliders.some((c) => c.minX < x + a && c.maxX > x - a && c.minZ < z + b && c.maxZ > z - b), 5);
  apts.forEach((p, i) => {
    // the stair looks at the nearer street
    let probe = (dx, dz) => { let n = 0; for (; n < 60 && z6cCurb(p.x + dx * n, p.z + dz * n) < 0; n++); return n; },
      ry = p.turn ? (probe(1, 0) < probe(-1, 0) ? Math.PI / 2 : -Math.PI / 2) : probe(0, 1) < probe(0, -1) ? 0 : Math.PI,
      fx = Math.round(Math.sin(ry)), fz = Math.round(Math.cos(ry));
    z6cApartment(G, { x: p.x - fx * 1.5, z: p.z - fz * 1.5, ry, scene, block, rnd }, i);
    let hw = p.turn ? 7.5 : 14, hd = p.turn ? 14 : 7.5;
    for (let j = Math.floor(p.z - fz * 1.5 - hd); j < p.z - fz * 1.5 + hd; j++) for (let q = Math.floor(p.x - fx * 1.5 - hw); q < p.x - fx * 1.5 + hw; q++) blocked.add(((j + D / 2) | 0) * W + ((q + W / 2) | 0));
  });
  G.z6apts = apts;

  // pines stand in loose groups on the open lots
  let pines = [[], [], []],
    shrubs = 0,
    n = (x, z) => T0(x * 0.03 + 40, z * 0.03 + 9, 2);
  for (let z = -232; z < 233; z += 5.2)
    for (let x = -286; x < 287; x += 5.2) {
      let px = x + (rnd() - 0.5) * 4,
        pz = z + (rnd() - 0.5) * 4,
        roll = rnd(),
        kind = (rnd() * 3) | 0;
      if (!openAt(px, pz, 1.2)) continue;
      let dens = n(px, pz);
      if (roll < 0.2 + (dens - 0.5) * 1.5 && free(px, pz, 0.9, 2.6)) {
        let s = 0.78 + rnd() * 0.42;
        (pines[kind].push({ x: px, y: O0(px, pz) + 0.08, z: pz, s, h: 0.88 + rnd() * 0.24, r: rnd() * 6.28, l: rnd() }), block(px, pz, 0.6 * s, 0.6 * s, 7));
      } else if (roll > 0.86 && shrubs < 70 && free(px, pz, 1, 2)) {
        let g = v_({ seed: 900 + shrubs * 13, width: 1.6 + rnd() * 1.6, depth: 1.4 + rnd(), height: 0.8 + rnd() * 0.8 });
        (g.position.set(px, O0(px, pz) + 0.05, pz), (g.rotation.y = rnd() * 6.28), scene.add(g), shrubs++);
      }
    }
  z6cPines(G, pines);
  z6cClutter(G, { rnd, free, block, scene, at });
  G.z6cityStats.plan = performance.now() - t0;
}
function D_lin() { return D; }
var z6cMesh = z;

/* loblolly pine: a long bare trunk, a high ragged crown of needle sprays */
function z6cNeedleTex() {
  let S = 256,
    c = document.createElement(`canvas`);
  c.width = c.height = S;
  let q = c.getContext(`2d`),
    r = z6cRnd(77);
  q.lineCap = `round`;
  let spray = (x, y, a, len, n) => {
    for (let i = 0; i < n; i++) {
      let b = a + (r() - 0.5) * 2.5,
        l = len * (0.6 + r() * 0.5),
        g = r();
      ((q.strokeStyle = `rgb(${(58 + g * 62) | 0},${(82 + g * 66) | 0},${(36 + g * 26) | 0})`), (q.lineWidth = 1.5 + r()));
      (q.beginPath(), q.moveTo(x, y), q.quadraticCurveTo(x + Math.cos(b) * l * 0.55, y + Math.sin(b) * l * 0.55, x + Math.cos(b) * l, y + Math.sin(b) * l + l * 0.1), q.stroke());
    }
  };
  let twig = (x, y, a, l, w) => {
    let X = x + Math.cos(a) * l,
      Y = y + Math.sin(a) * l;
    ((q.strokeStyle = `#54402d`), (q.lineWidth = w), q.beginPath(), q.moveTo(x, y), q.lineTo(X, Y), q.stroke());
    return [X, Y];
  };
  let [mx, my] = twig(128, 250, -1.57, 120, 5);
  for (let [px, py, a, l] of [[128, 200, -2.5, 78], [128, 190, -0.62, 80], [128, 160, -2.2, 92], [128, 150, -0.95, 92], [mx, my, -1.9, 58], [mx, my, -1.2, 60]]) {
    let [X, Y] = twig(px, py, a, l, 3);
    (spray((px + X) / 2, (py + Y) / 2, a, 44, 26), spray(X, Y, a, 52, 62));
  }
  spray(mx, my, -1.57, 50, 40);
  let x = new Ta(c);
  return ((x.colorSpace = ct), (x.anisotropy = 4), x);
}
function z6cPineGeo(seed) {
  let r = z6cRnd(seed * 131 + 5),
    H_ = 15.5 + r() * 2.5,
    bend = (r() - 0.5) * 1.1,
    bend2 = (r() - 0.5) * 0.9,
    axis = (y) => {
      let k = y / H_;
      return new L(Math.sin(k * 2.2) * bend, y, Math.sin(k * 1.7 + 0.3) * bend2 - Math.sin(0.3) * bend2);
    },
    tube = (pts, rad, seg) => {
      let pos = [], nor = [], uv = [], ix = [];
      pts.forEach((p, i) => {
        let d = (pts[i + 1] ?? p).clone().sub(pts[i - 1] ?? p).normalize(),
          u = Math.abs(d.y) > 0.9 ? new L(1, 0, 0) : new L(0, 1, 0),
          a = new L().crossVectors(d, u).normalize(),
          b = new L().crossVectors(d, a);
        for (let s = 0; s <= seg; s++) {
          let w = (s / seg) * Math.PI * 2,
            v = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w));
          (pos.push(p.x + v.x * rad[i], p.y + v.y * rad[i], p.z + v.z * rad[i]), nor.push(v.x, v.y, v.z), uv.push((s / seg) * 2, p.y * 0.42 + i * 0.01));
          i && s && ix.push(i * (seg + 1) + s, i * (seg + 1) + s - 1, (i - 1) * (seg + 1) + s, i * (seg + 1) + s - 1, (i - 1) * (seg + 1) + s - 1, (i - 1) * (seg + 1) + s);
        }
      });
      let g = new Lr();
      return (g.setAttribute(`position`, new Tr(pos, 3)), g.setAttribute(`normal`, new Tr(nor, 3)), g.setAttribute(`uv`, new Tr(uv, 2)), g.setIndex(ix), g);
    },
    wood = [],
    cards = [];
  {
    let p = [], q = [];
    for (let i = 0; i <= 11; i++) {
      let y = (i / 11) * H_;
      (p.push(axis(y)), q.push(0.235 * (1 - (i / 11) * 0.8) + (i === 0 ? 0.13 : i === 1 ? 0.01 : 0)));
    }
    wood.push(tube(p, q, 9));
  }
  // dead snags on the bare part
  for (let i = 0; i < 5; i++) {
    let y = H_ * (0.32 + r() * 0.28), a = r() * 6.28, o = axis(y), l = 0.35 + r() * 0.9;
    wood.push(tube([o, o.clone().add(new L(Math.cos(a) * l, 0.05 - r() * 0.2, Math.sin(a) * l))], [0.035, 0.012], 4));
  }
  let mid = axis(H_ * 0.82);
  let card = (at, dir, s, roll) => {
    // two crossed planes along the bough, root at the stem
    for (let k = 0; k < 2; k++) {
      let g = new Bo(s, s, 1, 2);
      g.translate(0, s * 0.4, 0);
      let p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, -0.16 * s * Math.abs(p.getX(i) / s) - 0.1 * (p.getY(i) / s) ** 2 * s);
      g.applyMatrix4(new on().compose(at, new It().setFromUnitVectors(new L(0, 1, 0), dir).multiply(new It().setFromAxisAngle(new L(0, 1, 0), roll + k * 1.5)), new L(1, 1, 1)));
      let N = g.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        let v = new L(p.getX(i) - mid.x, (p.getY(i) - mid.y) * 0.8 + 1.4, p.getZ(i) - mid.z).normalize();
        N.setXYZ(i, v.x, v.y, v.z);
      }
      cards.push(g);
    }
  };
  let boughs = 24;
  for (let i = 0; i < boughs; i++) {
    let k = i / (boughs - 1),
      y = H_ * (0.62 + 0.36 * k),
      a = i * 2.4 + r() * 0.7,
      len = (2.9 - 2.0 * k) * (0.6 + r() * 0.6),
      up = -0.05 + k * 0.7 + r() * 0.25,
      o = axis(y),
      d = new L(Math.cos(a), up, Math.sin(a)).normalize(),
      e = o.clone().addScaledVector(d, len);
    wood.push(tube([o, o.clone().addScaledVector(d, len * 0.55).add(new L(0, -0.08 * len, 0)), e], [0.06, 0.035, 0.014], 5));
    let N = 2 + Math.round(len * 1.1);
    for (let j = 0; j < N; j++) {
      let f = 0.42 + (0.6 * j) / (N - 1),
        side = ((j % 3) - 1) * 0.75,
        dd = new L(d.x * Math.cos(side) - d.z * Math.sin(side), d.y + 0.35 + r() * 0.3, d.x * Math.sin(side) + d.z * Math.cos(side)).normalize();
      card(o.clone().addScaledVector(d, len * f).add(new L(0, -0.04 * len, 0)), dd, 1.35 + r() * 0.6, r() * 3);
    }
  }
  card(axis(H_ * 0.985), new L(0, 1, 0), 1.5, 0);
  return [Kf(wood), Kf(cards)];
}
function z6cPines(G, sets) {
  let bark = new H({ map: G.textures.barkTex, normalMap: G.textures.barkNormal, normalScale: new I(1.3, 1.3), color: 0xd8b49a, roughness: 0.95 }),
    leaf = new H({ map: z6cNeedleTex(), alphaTest: 0.36, side: 2, roughness: 0.72, color: 0xffffff }),
    m = new Nn(),
    c = new Bn();
  m0(leaf);
  G.z6pines = [];
  sets.forEach((list, k) => {
    if (!list.length) return;
    let [wood, crown] = z6cPineGeo(k + 1),
      a = new Zi(wood, bark, list.length),
      b = new Zi(crown, leaf, list.length);
    list.forEach((p, i) => {
      (m.position.set(p.x, p.y, p.z), m.rotation.set(0, p.r, 0), m.scale.set(p.s, p.s * p.h, p.s), m.updateMatrix(), a.setMatrixAt(i, m.matrix), b.setMatrixAt(i, m.matrix));
      (c.setRGB(0.8 + p.l * 0.35, 0.86 + p.l * 0.22, 0.72 + p.l * 0.2), b.setColorAt(i, c));
    });
    for (let o of [a, b]) ((o.castShadow = o.receiveShadow = !0), (o.userData.terrainConformed = !0), (o.raycast = () => {}), o.computeBoundingSphere(), G.scene.add(o), G.z6pines.push(o));
  });
}
/* live oak for yards and pavements: forked limbs and many small leaf sprays in uneven lobes */
function z6cOak(seed, bark, barkN) {
  o_();
  let r = z6cRnd(seed * 977 + 13),
    root = new R(),
    mat = (z6cOak.m ??= new H({ map: bark || null, normalMap: barkN || null, normalScale: new I(1.3, 1.3), color: 0xb09c86, roughness: 0.94 })),
    wood = [],
    leaves = [[], [], [], []],
    up = new L(0, 1, 0),
    limb = (a, b, r0, r1, seg) => {
      let d = b.clone().sub(a),
        l = d.length(),
        g = new V(r1, r0, l, seg, 1);
      let uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (r0 > 0.12 ? 2 : 1), uv.getY(i) * l * 0.5);
      (g.translate(0, l / 2, 0), g.applyMatrix4(new on().compose(a, new It().setFromUnitVectors(up, d.normalize()), new L(1, 1, 1))), wood.push(g));
    },
    H_ = 2.3 + r() * 0.7,
    lean = new L((r() - 0.5) * 0.5, H_, (r() - 0.5) * 0.5),
    mid = new L(lean.x * 1.5, H_ + 2.7, lean.z * 1.5);
  limb(new L(0, -0.15, 0), new L(0, 0.45, 0), 0.44, 0.27, 10);
  limb(new L(0, 0.4, 0), lean, 0.27, 0.21, 10);
  for (let i = 0; i < 4; i++) {
    let a = i * 1.57 + r();
    limb(new L(Math.cos(a) * 0.52, -0.12, Math.sin(a) * 0.52), new L(Math.cos(a) * 0.08, 0.5, Math.sin(a) * 0.08), 0.07, 0.13, 6);
  }
  let lobes = [],
    n = 5 + (seed % 2);
  for (let i = 0; i < n; i++) {
    let a = (i / n) * 6.28 + r() * 0.8,
      out = 1.0 + r() * 1.1,
      rise = 1.3 + r() * 1.5,
      e = lean.clone().add(new L(Math.cos(a) * out, rise, Math.sin(a) * out));
    limb(lean.clone().add(new L(0, -0.1, 0)), e, 0.15, 0.075, 7);
    for (let j = 0; j < 3; j++) {
      let b = a + (j - 1) * 0.9 + (r() - 0.5) * 0.5,
        f = e.clone().add(new L(Math.cos(b) * (0.7 + r() * 0.9), 0.25 + r() * 1.0, Math.sin(b) * (0.7 + r() * 0.9)));
      (limb(e, f, 0.07, 0.025, 5), lobes.push([f, 0.75 + r() * 0.5]));
    }
  }
  lobes.push([lean.clone().add(new L(0, 3.4, 0)), 1.2], [lean.clone().add(new L(0.3, 2.3, -0.2)), 1.3]);
  lobes.forEach(([c, s], li) => {
    let N = 6;
    for (let i = 0; i < N; i++) {
      let y = 1 - ((i + 0.5) / N) * 1.7,
        a = i * 2.4 + li,
        q = Math.sqrt(Math.max(0, 1 - y * y)),
        d = new L(Math.cos(a) * q, y * 0.8, Math.sin(a) * q),
        w = 1.25 + r() * 0.6,
        g = r_(w, w, w * 0.22);
      let face = d.clone().add(new L((r() - 0.5) * 0.9, 0.35 + r() * 0.4, (r() - 0.5) * 0.9)).normalize();
      g.applyMatrix4(new on().compose(c.clone().addScaledVector(d, s * 0.72), new It().setFromUnitVectors(new L(0, 0, 1), face).multiply(new It().setFromAxisAngle(new L(0, 0, 1), r() * 6.28)), new L(1, 1, 1)));
      let p = g.attributes.position,
        N_ = g.attributes.normal;
      for (let k = 0; k < p.count; k++) {
        let v = new L(p.getX(k) - mid.x, p.getY(k) - mid.y + 0.5, p.getZ(k) - mid.z).normalize().multiplyScalar(0.75).addScaledVector(d, 0.5).normalize();
        N_.setXYZ(k, v.x, v.y, v.z);
      }
      leaves[(li + (r() < 0.3 ? 1 : 0)) % 4].push(g);
    }
  });
  let w = new z(n_(wood), mat);
  ((w.castShadow = w.receiveShadow = !0), root.add(w));
  leaves.forEach((l, i) => {
    if (!l.length) return;
    let m = new z(n_(l), a_[i]);
    ((m.castShadow = m.receiveShadow = !0), root.add(m));
  });
  return root;
}

/* blades around the player: one draw, wrapped in the vertex shader, standing only where the mask says turf */
function z6cGrass(G) {
  if (G.isSoftwareGl || G.graphicsQuality === `low`) return;
  let r = z6cRnd(3),
    pos = [], ix = [], tip = [], BL = 7;
  for (let b = 0; b < BL; b++) {
    let a = r() * 6.28, ox = (r() - 0.5) * 0.34, oz = (r() - 0.5) * 0.34, h = 0.6 + r() * 0.5, w = 0.0085 + r() * 0.006, bend = 0.18 + r() * 0.42, o = pos.length / 3;
    for (let [k, y, s] of [[0, 0, 1], [0.32, 0.5, 0.85], [1, 0.95, 0]])
      for (let e of s ? [-1, 1] : [0]) (pos.push(ox + Math.cos(a) * w * e * s + Math.sin(a) * bend * k * h, y * h, oz - Math.sin(a) * w * e * s + Math.cos(a) * bend * k * h), tip.push(y));
    ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4);
  }
  let g = new Gs(), N = 15000, seed = new Float32Array(N * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = r();
  (g.setAttribute(`position`, new Tr(pos, 3)), g.setAttribute(`normal`, new Tr(pos.map((_, i) => +(i % 3 == 1)), 3)), g.setAttribute(`aTip`, new Tr(tip, 1)), g.setIndex(ix));
  (g.setAttribute(`aSeed`, new Ui(seed, 4)), (g.instanceCount = N));
  let m = new H({ side: 2, roughness: 0.78, color: 0xffffff, envMapIntensity: 0.5 });
  ((m.userData.__rm = !0),
    (m.customProgramCacheKey = () => `z6grass1`),
    (m.onBeforeCompile = (e) => {
      Object.assign(e.uniforms, { uZ6Ground: z6cU.ground, uZ6Mask: z6cU.mask, uSkyCover: Cf, uZ6T: f0.uTime, uZ6W: f0.uWind });
      e.vertexShader = e.vertexShader
        .replace(`#include <common>`, `#include <common>\nattribute vec4 aSeed; attribute float aTip; uniform float uZ6T, uZ6W; varying vec3 vZ6C;\n${Ef}\n${z6cNoise}`)
        .replace(
          `#include <begin_vertex>`,
          `const float ZR = 19.0;
          vec2 zc = cameraPosition.xz;
          vec2 zw = zc + mod(aSeed.xy * ZR * 2.0 - zc + ZR, ZR * 2.0) - ZR;
          vec2 zm = z6mask(zw);
          float zEdge = zm.g + (z6n(zw * 1.9) - 0.5) * 0.5 + (z6n(zw * 9.0) - 0.5) * 0.16;
          float zGrow = z6n(zw * 0.13 + 2.0) * 0.6 + z6n(zw * 0.9) * 0.4 + 0.08;
          float zOn = max(smoothstep(0.45, 0.8, zm.r), smoothstep(0.54, 0.66, zEdge) * smoothstep(0.42, 0.62, zGrow));
          float zBare = smoothstep(0.62, 0.74, z6n(zw * 0.23 + 9.0) * 0.7 + z6n(zw * 1.7) * 0.3);
          zOn *= 1.0 - zBare * 0.85;
          float zD = distance(zw, zc), zFar = 1.0 - smoothstep(ZR * 0.55, ZR, zD);
          float zY = coverH(zw), zG = z6ground(zw);
          zOn *= step(abs(zY - zG - 0.2), 0.5) * step(aSeed.w, zFar + 0.05);
          float zDry = z6dry(zw), zTall = smoothstep(0.55, 0.8, z6n(zw * 0.4 + 17.0));
          float zH = (0.075 + 0.075 * aSeed.z + 0.17 * zTall * aSeed.w) * zOn * mix(0.5, 1.0, zFar);
          float zS = sin(aSeed.z * 40.0), zK = cos(aSeed.z * 40.0);
          vec3 zp = position; zp.xz = mat2(zK, -zS, zS, zK) * zp.xz;
          float zSway = (sin(uZ6T * 1.7 + zw.x * 0.5 + zw.y * 0.4) + 0.4 * sin(uZ6T * 4.3 + zw.x * 2.1)) * 0.05 * uZ6W * aTip * aTip;
          vec3 transformed = zOn < 0.05 ? vec3(0.0, -500.0, 0.0) : vec3(zw.x + zp.x * (0.35 + zH * 3.0) + zSway, zY + zp.y * zH - 0.004, zw.y + zp.z * (0.35 + zH * 3.0) + zSway * 0.6);
          vec3 zGreen = mix(vec3(0.075, 0.105, 0.035), vec3(0.13, 0.155, 0.055), aSeed.w), zTan = mix(vec3(0.27, 0.20, 0.095), vec3(0.36, 0.275, 0.14), aSeed.w);
          vZ6C = mix(zGreen, zTan, clamp(smoothstep(0.34, 0.68, zDry) * 0.8 + (aSeed.z - 0.72) * 0.9, 0.0, 1.0)) * mix(0.42, 1.18, aTip);`,
        );
      e.fragmentShader = e.fragmentShader
        .replace(`#include <common>`, `#include <common>\nvarying vec3 vZ6C;`)
        .replace(`#include <color_fragment>`, `diffuseColor.rgb = vZ6C;`)
        .replace(`#include <normal_fragment_begin>`, `#include <normal_fragment_begin>\nnormal = normalize(vNormal); nonPerturbedNormal = normal;`);
    }));
  let o = new z(g, m);
  ((o.name = `z6grass`), (o.frustumCulled = !1), (o.receiveShadow = !0), (o.raycast = () => {}), (o.userData.terrainConformed = !0));
  (G.scene.add(o), (G.z6grass = o));
}

/* things people leave against walls and along kerbs */
function z6cClutter(G, { rnd, free, block, scene, at }) {
  let M = (c, r = 0.8, m = 0) => z6sM(c, r, m),
    add = (g, geo, mat, x, y, zz, ry = 0, rx = 0, rz = 0) => {
      let o = new z(geo, mat);
      return (o.position.set(x, y, zz), o.rotation.set(rx, ry, rz), (o.castShadow = o.receiveShadow = !0), g.add(o), o);
    },
    bagGeo = [1, 2, 3].map((s) => {
      let g = new Ho(0.34, 12, 9), p = g.attributes.position, q = z6cRnd(s * 9);
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), y = p.getY(i), w = p.getZ(i), a = Math.atan2(w, x), k = 1 + 0.09 * Math.sin(a * 7 + y * 9 + s) + 0.06 * Math.sin(a * 13 - y * 17);
        (y < -0.1 && ((k *= 1.12), (y = -0.1 + (y + 0.1) * 0.45)), y > 0.2 && ((k *= Math.max(0.12, 1 - (y - 0.2) * 5.4)), (y *= 1.18)), p.setXYZ(i, x * k, y, w * k));
      }
      return (g.computeVertexNormals(), g);
    }),
    bags = (g, n, x, w) => {
      for (let i = 0; i < n; i++) {
        let s = 0.8 + rnd() * 0.45;
        add(g, bagGeo[i % 3], M(rnd() < 0.8 ? 0x101113 : 0xd9d8d2, 0.36), x + (i % 2 ? 0.42 : 0) + rnd() * 0.15, 0.2 * s + (i > 2 ? 0.36 : 0), w + (i >> 1) * 0.34 - rnd() * 0.1, rnd() * 6).scale.setScalar(s);
      }
    },
    bin = (g, x, w, col, tilt) => {
      let b = new R(), body = new V(0.36, 0.27, 0.92, 4, 1);
      (body.rotateY(Math.PI / 4), add(b, body, M(col, 0.62), 0, 0.56, 0));
      add(b, new B(0.56, 0.05, 0.6), M(col, 0.55), 0, 1.045, tilt ? -0.24 : 0.01, 0, tilt ? -1.9 : 0.02);
      add(b, new B(0.54, 0.05, 0.05), M(0x17181a, 0.6), 0, 0.98, -0.31);
      for (let s of [-0.22, 0.22]) add(b, new V(0.1, 0.1, 0.05, 12), M(0x141414, 0.8), s, 0.1, -0.24, 0, 0, Math.PI / 2);
      (b.position.set(x, 0, w), (b.rotation.y = (rnd() - 0.5) * 0.3), g.add(b));
    },
    boxes = (g, x, w) => {
      let c = [0x9c7a52, 0x8a6a45, 0xa88a62];
      (add(g, new B(0.5, 0.36, 0.42), M(c[0], 0.94), x, 0.18, w, 0.2), add(g, new B(0.38, 0.3, 0.34), M(c[1], 0.94), x + 0.05, 0.51, w, -0.3));
      (add(g, new B(0.6, 0.03, 0.8), M(c[2], 0.94), x + 0.55, 0.38, w - 0.16, 0.1, -1.2), add(g, new B(0.55, 0.03, 0.7), M(c[0], 0.94), x + 0.6, 0.36, w - 0.1, -0.1, -1.1));
    },
    pallet = (g, x, w) => {
      let p = new R(), m = M(0x8d7354, 0.92);
      for (let i = 0; i < 6; i++) add(p, new B(1.1, 0.02, 0.11), m, 0, 0.13, -0.5 + i * 0.2);
      for (let s of [-0.5, 0, 0.5]) add(p, new B(0.09, 0.1, 1.1), m, s, 0.07, 0);
      (p.position.set(x, 0.53, w), (p.rotation.x = -1.28), g.add(p));
    },
    crates = (g, x, w) => {
      for (let i = 0; i < 3; i++) {
        let m = M([0x2a4d8f, 0xa33a24, 0x3b3f45][i], 0.7), y = i * 0.29;
        for (let s of [-1, 1]) (add(g, new B(0.33, 0.27, 0.02), m, x, y + 0.14, w + s * 0.16), add(g, new B(0.02, 0.27, 0.33), m, x + s * 0.16, y + 0.14, w));
      }
    },
    tyres = (g, x, w) => {
      for (let i = 0; i < 4; i++) add(g, new Uo(0.27, 0.105, 8, 20), M(0x161617, 0.9), x + (rnd() - 0.5) * 0.12, 0.11 + i * 0.2, w + (rnd() - 0.5) * 0.12, 0, Math.PI / 2);
    },
    // a condenser on its pad, a gas meter, a power meter with conduit up the wall
    condenser = (g, x, w) => {
      (add(g, new B(0.98, 0.1, 0.98), M(0x8d8a83, 0.95), x, 0.05, w), add(g, new B(0.78, 0.74, 0.78), M(0xb7b5aa, 0.6), x, 0.5, w));
      for (let i = 0; i < 9; i++) add(g, new B(0.8, 0.022, 0.8), M(0x7d7c74, 0.6), x, 0.2 + i * 0.075, w);
      (add(g, new V(0.31, 0.31, 0.03, 20), M(0x1d1e1f, 0.7), x, 0.88, w), add(g, new Uo(0.31, 0.014, 5, 22), M(0x9a988e, 0.5), x, 0.9, w, 0, Math.PI / 2));
      for (let k = 0; k < 3; k++) add(g, new B(0.62, 0.012, 0.012), M(0x9a988e, 0.5), x, 0.905, w, k * 1.05);
      add(g, new V(0.022, 0.022, 0.9, 6), M(0x2a2a2a, 0.7), x + 0.3, 0.6, w - 0.44);
    },
    gas = (g, x, w) => {
      let m = M(0x8f948f, 0.6, 0.2);
      (add(g, new V(0.02, 0.02, 0.8, 7), m, x - 0.16, 0.4, w - 0.2), add(g, new V(0.02, 0.02, 0.62, 7), m, x + 0.16, 0.31, w - 0.2));
      (add(g, new B(0.3, 0.34, 0.2), M(0xa3a69e, 0.62), x, 0.76, w - 0.2), add(g, new V(0.1, 0.1, 0.09, 12), M(0x6f746e, 0.55), x, 0.76, w - 0.08, 0, Math.PI / 2));
    },
    power = (g, x) => {
      let m = M(0x82868a, 0.58, 0.2);
      (add(g, new B(0.34, 0.52, 0.15), m, x, 1.62, -0.12), add(g, new V(0.095, 0.095, 0.09, 14), M(0x3a3f42, 0.3), x, 1.7, -0.01, 0, Math.PI / 2));
      (add(g, new V(0.024, 0.024, 2.4, 7), m, x, 3.05, -0.17), add(g, new V(0.02, 0.02, 1.4, 7), m, x + 0.08, 0.7, 0.05), add(g, new B(0.24, 0.3, 0.1), m, x + 0.36, 1.55, -0.13));
      add(g, new V(0.014, 0.014, 0.2, 6), m, x + 0.2, 1.6, -0.14, 0, 0, Math.PI / 2);
    };
  let n = 0;
  for (let b of G.map.minimapBuildings) {
    if (b.w < 10 || b.d < 10) continue;
    for (let [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]])
      for (let s of [-1, 1]) {
        let half = (nx ? b.d : b.w) / 2,
          off = (nx ? b.w : b.d) / 2 + 0.24,
          along = s * (half - 1.15),
          x = b.x + nx * (off + 0.42) + (nx ? 0 : along),
          zz = b.z + nz * (off + 0.42) + (nx ? along : 0),
          pick = rnd();
        if (rnd() > 0.5 || z6cCurb(x, zz) > -2.4 || !free(x, zz, 0.35, 2.4)) continue;
        let g = new R(), solidW = 0;
        (g.position.set(b.x + nx * off + (nx ? 0 : along), 0, b.z + nz * off + (nx ? along : 0)), (g.rotation.y = Math.atan2(nx, nz)));
        let back = z6cCurb(x, zz) < -7;
        if (pick < 0.24) (bags(g, 3 + ((rnd() * 3) | 0), -0.4, 0.4), back && (tyres(g, 0.7, 0.45)));
        else if (pick < 0.44) (bin(g, -0.35, 0.45, 0x1f3f2c, rnd() < 0.3), bin(g, 0.35, 0.47, 0x2a4a72), rnd() < 0.6 && bags(g, 2, 0.75, 0.55), (solidW = 1.4));
        else if (pick < 0.58) (boxes(g, -0.4, 0.42), crates(g, 0.75, 0.3));
        else if (pick < 0.72) (condenser(g, 0, 0.6), power(g, 0.8), (solidW = 0.9));
        else if (pick < 0.86) (gas(g, -0.4, 0.42), power(g, 0.3));
        else (pallet(g, 0, 0.32), crates(g, 0.85, 0.3));
        (scene.add(g), (g.position.y = O0(x, zz) + 0.16), (g.userData.terrainConformed = !0), n++);
        solidW && block(x, zz, nx ? 0.8 : solidW, nx ? solidW : 0.8, 1.05, !0);
      }
  }
  // kerb side: sign posts, meters, paper boxes, cabinets
  let signs = [
      [`2 HR`, `PARKING`, `#f2f2ee`, `#1f6b3a`],
      [`SPEED`, `LIMIT 25`, `#f2f2ee`, `#16181a`],
      [`NO`, `DUMPING`, `#f2f2ee`, `#a3221d`],
      [`BUS`, `ROUTE 5`, `#1d3f80`, `#f2f2ee`],
    ].map(([a, b, bg, fg]) => {
      let tx = z6sTex(`z6cs` + a, 128, 160, (q, w, h) => {
        ((q.fillStyle = bg), q.fillRect(0, 0, w, h), (q.strokeStyle = fg), (q.lineWidth = 4), q.strokeRect(7, 7, w - 14, h - 14), (q.fillStyle = fg), (q.textAlign = `center`));
        ((q.font = `900 40px Arial`), q.fillText(a, w / 2, 68, w - 28), (q.font = `900 27px Arial`), q.fillText(b, w / 2, 112, w - 26));
        for (let i = 0; i < 26; i++) ((q.fillStyle = `rgba(70,50,35,${0.05 + rnd() * 0.12})`), q.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 6 + rnd() * 34));
      }, { r: 0.6 });
      return tx;
    }),
    steel = M(0x7c8084, 0.5, 0.5);
  let along = (vertical, c, w) => {
    for (let side of [-1, 1])
      for (let s = -225 + rnd() * 12; s < 226; s += 11 + rnd() * 9) {
        let o = c + side * (w + 0.62),
          x = vertical ? o : s * 1.25,
          zz = vertical ? s : o,
          cb = z6cCurb(x, zz);
        if (cb > -0.5 || cb < -0.75 || Math.max(Math.abs(x) / 288, Math.abs(zz) / 234) > 1) continue;
        // clear of corners and crossings
        if ((vertical ? z6cEW : z6cNS).some(([k, h]) => Math.abs((vertical ? zz : x) - k) < h + 6) || Math.hypot(x, zz) < 22 || !free(x, zz, 0.7, 1.9)) continue;
        let g = new R(), p = rnd(), face = vertical ? (side > 0 ? -Math.PI / 2 : Math.PI / 2) : side > 0 ? Math.PI : 0;
        if (p < 0.34) {
          (add(g, new V(0.028, 0.03, 2.75, 8), steel, 0, 1.37, 0, 0, (rnd() - 0.5) * 0.05, (rnd() - 0.5) * 0.05), add(g, new B(0.4, 0.5, 0.012), signs[(rnd() * 4) | 0], 0, 2.36, 0.036));
          add(g, new B(0.4, 0.5, 0.006), steel, 0, 2.36, 0.026);
          g.rotation.y = face + (vertical ? 1.2 : 1.2);
        } else if (p < 0.62) {
          (add(g, new V(0.03, 0.035, 1.15, 8), steel, 0, 0.57, 0), add(g, new Ho(0.1, 10, 8), M(0x3c4247, 0.45, 0.5), 0, 1.24, 0).scale.set(1, 1.5, 0.75));
          (add(g, new B(0.1, 0.07, 0.02), M(0x9fb4ae, 0.2), 0, 1.3, 0.075), (g.rotation.y = face));
        } else if (p < 0.82) {
          for (let k = 0; k < 2; k++) {
            let col = [0xa3281f, 0x20509a, 0xc79a26, 0x23683f][(rnd() * 4) | 0], xx = k * 0.5 - 0.25;
            (add(g, new B(0.44, 0.78, 0.4), M(col, 0.55), xx, 0.62, 0), add(g, new B(0.36, 0.34, 0.01), M(0x20262a, 0.18), xx, 0.76, 0.203), add(g, new B(0.38, 0.22, 0.38), M(0x202326, 0.7), xx, 0.12, 0));
            add(g, new B(0.16, 0.1, 0.05), M(0x8b8f92, 0.4, 0.5), xx + 0.1, 1.04, 0.14);
          }
          ((g.rotation.y = face + Math.PI), block(x, zz, vertical ? 0.44 : 1, vertical ? 1 : 0.44, 1, !0));
        } else {
          (add(g, new B(0.92, 0.08, 0.5), M(0x8d8a83, 0.95), 0, 0.04, 0), add(g, new B(0.82, 1.12, 0.4), M(0x6c7568, 0.6, 0.1), 0, 0.64, 0));
          (add(g, new B(0.86, 0.05, 0.46), M(0x5e665b, 0.6, 0.1), 0, 1.22, 0), add(g, new B(0.012, 1.0, 0.01), M(0x22261f, 0.8), 0, 0.64, 0.202));
          for (let k = 0; k < 5; k++) add(g, new B(0.26, 0.018, 0.012), M(0x22261f, 0.8), 0.2, 0.26 + k * 0.05, 0.204);
          ((g.rotation.y = face + Math.PI), block(x, zz, vertical ? 0.44 : 0.9, vertical ? 0.9 : 0.44, 1.25, !0));
        }
        (g.position.set(x, O0(x, zz) + 0.16, zz), (g.userData.terrainConformed = !0), scene.add(g), n++);
      }
  };
  for (let [c, w] of z6cNS) Math.abs(c) < 200 && along(!0, c, w);
  for (let [c, w] of z6cEW) Math.abs(c) < 180 && along(!1, c, w);
  G.z6clutter = n;
}

/* distant towers: floors and bays at real size, every window its own */
function z6cTower(m) {
  if (m.userData.z6tower) return;
  m.userData.z6tower = !0;
  m.customProgramCacheKey = () => `z6tower1`;
  m.onBeforeCompile = (e) => {
    e.vertexShader = e.vertexShader
      .replace(`#include <common>`, `#include <common>\nvarying vec3 vTP, vTN;`)
      .replace(`#include <begin_vertex>`, `#include <begin_vertex>\nvTP = (modelMatrix * vec4(position, 1.0)).xyz; vTN = mat3(modelMatrix) * normal;`);
    e.fragmentShader = e.fragmentShader
      .replace(
        `#include <common>`,
        `#include <common>
        varying vec3 vTP, vTN; float zLit = 0.0; vec3 zGlow = vec3(1.0); float zGlass = 0.0;
        float tH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`,
      )
      .replace(
        `#include <map_fragment>`,
        `if (abs(vTN.y) < 0.5) {
          vec3 n = normalize(vTN);
          float u = dot(vTP, vec3(n.z, 0.0, -n.x)) , face = floor(atan(n.x, n.z) * 2.0 + 9.0);
          float block = tH(vec2(floor((vTP.x + n.x * -6.0) / 41.0), floor((vTP.z + n.z * -6.0) / 41.0)));
          vec2 size = vec2(mix(2.2, 3.8, block), mix(3.4, 4.0, fract(block * 7.0)));
          vec2 g = vec2(u, vTP.y) / size, id = floor(g), f = fract(g), w = fwidth(g);
          vec2 pane = mix(vec2(0.14, 0.24), vec2(0.05, 0.34), step(0.5, fract(block * 3.0)));
          vec2 a = smoothstep(pane - w, pane + w, f) * (1.0 - smoothstep(1.0 - pane * vec2(1.0, 0.3) - w, 1.0 - pane * vec2(1.0, 0.3) + w, f));
          zGlass = mix(a.x * a.y, 0.62, smoothstep(0.55, 1.1, max(w.x, w.y)));
          float h1 = tH(id + face * 31.0), h2 = tH(id.yx + face * 17.0 + 5.0), fl = tH(vec2(id.y, face + block * 90.0));
          vec3 wall = mix(vec3(0.34, 0.30, 0.255), vec3(0.24, 0.245, 0.25), step(0.55, block)) * (0.86 + 0.2 * tH(vec2(id.y, 3.0)));
          vec3 glass = mix(vec3(0.045, 0.06, 0.075), vec3(0.22, 0.27, 0.31), clamp(vTP.y / 150.0, 0.0, 1.0) * 0.7 + h1 * 0.22);
          glass = mix(glass, vec3(0.42, 0.40, 0.36), step(0.8, h2) * 0.6);           // blinds down
          if (mod(id.y, 14.0) < 1.0) { zGlass *= 0.25; wall *= 0.7; }                  // plant floors
          diffuseColor.rgb = mix(wall, glass, zGlass);
          zLit = zGlass * step(h1, 0.16 + 0.5 * step(0.8, fl)) * (0.45 + 0.75 * h2);
          zGlow = mix(vec3(1.0, 0.72, 0.42), vec3(0.8, 0.9, 1.0), step(0.72, fract(h2 * 5.0)));
        } else diffuseColor.rgb = vec3(0.16, 0.155, 0.15);`,
      )
      .replace(`#include <emissivemap_fragment>`, `totalEmissiveRadiance = zGlow * zLit * emissive.r * 1.35;`)
      .replace(`#include <roughnessmap_fragment>`, `float roughnessFactor = mix(0.9, 0.16, zGlass);`)
      .replace(`#include <metalnessmap_fragment>`, `float metalnessFactor = 0.0;`);
  };
  m.needsUpdate = !0;
}

/* West End garden apartments: brick below, white siding above, an open lit stairwell in the middle */
function z6cApartment(G, o, seed) {
  let t = G.textures,
    { scene, block, rnd } = o,
    g = new R(),
    W = 24, D_ = 10.4, S = 2.85, b0_ = 0.34, half = 1.75, dep = 2.1,
    d = d_(),
    M = (c, r = 0.8, m = 0) => z6sM(c, r, m),
    k = (z6cApartment.m ??= {
      brick: [0xf0c0a2, 0xe8d2b0].map((c) => new H({ map: t.brickEast, normalMap: t.brickNormal, normalScale: new I(1.3, 1.3), roughnessMap: t.brickRoughness, color: c, roughness: 0.92 })),
      side: new H({ map: t.woodSiding, normalMap: t.woodSidingNormal, normalScale: new I(1.1, 1.1), color: 0xf4f0e6, roughness: 0.8 }),
      roof: new H({ map: d.shingleColor, normalMap: d.shingleNormal, normalScale: new I(1.3, 1.3), color: 0xb9b2a8, roughness: 0.93 }),
      lit: new H({ color: 0xe2b765, emissive: 0xffb845, emissiveIntensity: 0.3, roughness: 0.9 }),
    }),
    brick = k.brick[seed % 2],
    put = (geo, mat, x, y, z_, ry = 0, rx = 0, rz = 0) => {
      let q = new z(geo, mat);
      return (q.position.set(x, y, z_), q.rotation.set(rx, ry, rz), (q.castShadow = q.receiveShadow = !0), g.add(q), q);
    },
    box = (w, h, dd, mat, x, y, z_) => put(mat.map ? Lm(new B(w, h, dd), 2.4) : new B(w, h, dd), mat, x, y, z_),
    trim = M(0xe9e6dc, 0.72),
    iron = M(0x1c1d1f, 0.5, 0.4),
    conc = M(0xa9a397, 0.94);
  G.map.emissiveMaterials.includes(k.lit) || ((k.lit.userData.emissiveScale = 1), G.map.emissiveMaterials.push(k.lit));
  let wing = (W / 2 - half), cx = half + wing / 2;
  box(W + 0.12, 2.4, D_ + 0.12, M(0x8b857b, 0.95), 0, b0_ - 1.2, 0);
  for (let s of [-1, 1]) {
    (box(wing, S, D_, brick, s * cx, b0_ + S / 2, 0), box(wing, S, D_, k.side, s * cx, b0_ + S * 1.5, 0));
    (box(wing + 0.08, 0.2, D_ + 0.1, trim, s * cx, b0_ + S, 0), box(wing + 0.1, 0.24, D_ + 0.12, trim, s * cx, b0_ + S * 2 - 0.1, 0));
    for (let c of [[W / 2, 1], [W / 2, -1]]) box(0.14, S, 0.14, trim, s * c[0], b0_ + S * 1.5, (c[1] * D_) / 2);
    box(0.16, S * 2, 0.16, trim, s * (half + 0.04), b0_ + S, D_ / 2);
  }
  box(half * 2, S * 2, D_ - dep, k.lit, 0, b0_ + S, -dep / 2);
  box(half * 2 + 0.02, S * 2, 0.1, brick, 0, b0_ + S, -D_ / 2 - 0.02);
  // stairwell: landing, two flights, rails, doors, a caged bulb
  (box(half * 2, 0.16, dep, conc, 0, b0_ - 0.04, D_ / 2 - dep / 2), box(half * 2, 0.16, 1.0, conc, 0, b0_ + S, D_ / 2 - dep + 0.5));
  for (let i = 0; i < 12; i++) box(1.25, 0.05, 0.27, conc, -1.05 + i * 0.0, b0_ + 0.22 + i * 0.225, D_ / 2 - dep + 0.98 + (i < 6 ? 0.0 : 0) - 0.42 + (11 - i) * 0.115);
  for (let y of [b0_ + S]) {
    box(half * 2, 0.05, 0.05, iron, 0, y + 1.02, D_ / 2 - dep + 1.0);
    for (let x = -half + 0.1; x < half; x += 0.13) box(0.018, 0.98, 0.018, iron, x, y + 0.52, D_ / 2 - dep + 1.0);
  }
  for (let f of [0, 1]) for (let s of [0.75]) (box(0.92, 2.05, 0.06, M([0x3a2a20, 0x24384a][f], 0.6), s, b0_ + 0.06 + f * S + 1.03, D_ / 2 - dep + 0.03), box(1.06, 0.08, 0.09, trim, s, b0_ + 2.16 + f * S, D_ / 2 - dep + 0.04));
  for (let f of [0, 1]) put(new Ho(0.1, 10, 8), z6sM(0xfff0c8, 0.4, 0, { emissive: 0xffd38a, emissiveIntensity: 2.2 }), 0, b0_ + S * (f + 1) - 0.32, D_ / 2 - dep + 0.75);
  // windows
  let H2 = h_(),
    win = (x, y, z_, ry, n) => {
      let q = new R();
      (q.position.set(x, y, z_), (q.rotation.y = ry));
      let p = (geo, m, X = 0, Z = 0) => {
        let a = new z(geo, m);
        (a.position.set(X, 0, Z), (a.castShadow = a.receiveShadow = !0), q.add(a));
      };
      (p(H2.casing.clone(), trim, 0, 0.03), p(H2.sash.clone(), trim, 0, 0.03), p(_m(1.16, 1.42, n), ym(`home`), 0, 0.02));
      for (let s of [-1, 1]) p(H2.shutter.clone(), M([0x23302a, 0x2a2a30][seed % 2], 0.72), s * 1.02, 0.03);
      if (n % 7 === 3) {
        let a = new z(wm([[0.62, 0.4, 0.42, 0, -0.42, 0.2], [0.56, 0.02, 0.02, 0, -0.32, 0.42], [0.56, 0.02, 0.02, 0, -0.42, 0.42], [0.56, 0.02, 0.02, 0, -0.52, 0.42]]), M(0xc9c5b8, 0.6));
        ((a.castShadow = !0), q.add(a));
      }
      g.add(q);
    };
  for (let f of [0, 1])
    for (let s of [-1, 1]) {
      let y = b0_ + 1.55 + f * S;
      for (let i = 0; i < 3; i++) {
        let x = s * (half + 1.75 + i * 3.35);
        (win(x, y, D_ / 2 + 0.01, 0, seed * 31 + f * 7 + i * 3 + s + 2), win(x, y, -D_ / 2 - 0.01, Math.PI, seed * 17 + f * 5 + i * 11 + s + 1));
      }
      win(s * (W / 2 + 0.01), y, 1.6, (s * Math.PI) / 2, seed * 13 + f + s + 5);
    }
  // low gabled roof with a cross gable over the stair
  let top = b0_ + S * 2, rise = 2.1, ov = 0.5,
    prism = (w, dd, h) => {
      let a = dd / 2, l = Math.hypot(a, h), p = [], n = [], uv = [], ix = [];
      for (let s of [-1, 1]) {
        let q = p.length / 3;
        (p.push(-w / 2, 0, s * a, w / 2, 0, s * a, w / 2, h, 0, -w / 2, h, 0), uv.push(0, 0, w / 9, 0, w / 9, l / 7, 0, l / 7));
        for (let i = 0; i < 4; i++) n.push(0, a / l, (s * h) / l);
        s > 0 ? ix.push(q, q + 1, q + 2, q, q + 2, q + 3) : ix.push(q, q + 2, q + 1, q, q + 3, q + 2);
      }
      let G_ = new Lr();
      return (G_.setAttribute(`position`, new Tr(p, 3)), G_.setAttribute(`normal`, new Tr(n, 3)), G_.setAttribute(`uv`, new Tr(uv, 2)), G_.setIndex(ix), G_);
    },
    tri = (w, h) => {
      let q = new Lr();
      (q.setAttribute(`position`, new Tr([-w / 2, 0, 0, w / 2, 0, 0, 0, h, 0], 3)), q.setAttribute(`normal`, new Tr([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)), q.setAttribute(`uv`, new Tr([0, 0, w / 2.4, 0, w / 4.8, h / 2.4], 2)), q.setIndex([0, 1, 2]));
      return q;
    };
  put(prism(W + ov * 2, D_ + ov * 2, rise), k.roof, 0, top + 0.02, 0);
  for (let s of [-1, 1]) {
    (put(tri(D_ + 0.1, rise * 0.96), k.side, s * (W / 2), top - 0.02, 0, (s * Math.PI) / 2), put(new V(0.3, 0.3, 0.08, 18), trim, s * (W / 2 + 0.03), top + 0.95, 0, 0, 0, Math.PI / 2));
    put(new V(0.22, 0.22, 0.1, 18), iron, s * (W / 2 + 0.04), top + 0.95, 0, 0, 0, Math.PI / 2);
    let a = Math.atan2(rise, D_ / 2 + ov), l = Math.hypot(rise, D_ / 2 + ov);
    for (let q of [-1, 1]) put(new B(0.07, 0.22, l), trim, s * (W / 2 + ov), top + rise / 2 - 0.08, (q * (D_ / 2 + ov)) / 2, 0, q * a);
    (box(W + ov * 2, 0.14, 0.12, trim, 0, top + 0.02, s * (D_ / 2 + ov)), box(W + ov * 2, 0.05, ov + 0.05, trim, 0, top - 0.02, s * (D_ / 2 + ov / 2)));
    for (let q of [-1, 1]) put(new V(0.045, 0.045, S * 2, 8), trim, q * (W / 2 - 0.12), b0_ + S, s * (D_ / 2 + 0.09));
  }
  (put(prism(D_ / 2 + 0.7, half * 2 + 1.5, 1.35).rotateY(Math.PI / 2), k.roof, 0, top + 0.03, D_ / 4 + 0.35), put(tri(half * 2 + 1.1, 1.2), k.side, 0, top, D_ / 2 + 0.52));
  box(half * 2 + 1.2, 0.3, 0.2, trim, 0, top - 0.1, D_ / 2 + 0.45);
  for (let s of [-1, 1]) {
    (box(0.13, 0.24, 0.13, iron, s * (half + 0.5), b0_ + 2.15, D_ / 2 + 0.08), put(new B(0.09, 0.15, 0.03), z6sM(0xfff0c8, 0.4, 0, { emissive: 0xffd38a, emissiveIntensity: 2.2 }), s * (half + 0.5), b0_ + 2.13, D_ / 2 + 0.16));
    box(0.05, 0.05, 1.5, iron, s * 1.1, 0.98, D_ / 2 + 0.85);
    for (let q of [0.15, 1.5]) box(0.04, 0.95, 0.04, iron, s * 1.1, 0.5, D_ / 2 + q);
  }
  (box(2.1, 0.17, 1.6, conc, 0, 0.085, D_ / 2 + 0.8), box(2.1, 0.34, 0.8, conc, 0, 0.17, D_ / 2 + 0.4));
  let plate = z6sTex(`z6apt` + seed, 256, 96, (q, w, h) => ((q.fillStyle = `#2a2723`), q.fillRect(0, 0, w, h), (q.strokeStyle = `#d8cfb8`), (q.lineWidth = 5), q.strokeRect(8, 8, w - 16, h - 16), (q.fillStyle = `#e9e2cf`), (q.font = `700 54px Georgia`), (q.textAlign = `center`), q.fillText(`BLDG ` + String.fromCharCode(65 + seed), w / 2, 67)), { r: 0.7 });
  box(1.1, 0.4, 0.05, plate, half + 1.6, b0_ + 2.62, D_ / 2 + 0.04);
  // bank of meters on the blank gable end
  for (let i = 0; i < 4; i++) (box(0.28, 0.4, 0.14, M(0x82868a, 0.58, 0.2), 0, 0, 0).position.set(-W / 2 - 0.07, 1.5, -1.2 - i * 0.36), put(new V(0.085, 0.085, 0.07, 12), M(0x30363a, 0.25), -W / 2 - 0.17, 1.56, -1.2 - i * 0.36, 0, 0, Math.PI / 2), put(new V(0.02, 0.02, 1.2, 6), M(0x82868a, 0.6), -W / 2 - 0.05, 2.3, -1.2 - i * 0.36));
  let c = Math.round(Math.cos(o.ry)), s = Math.round(Math.sin(o.ry)),
    at = (x, w) => [o.x + x * c + w * s, o.z - x * s + w * c],
    solidAt = (x, w, ww, dd, h) => {
      let [X, Z] = at(x, w);
      block(X, Z, s ? dd : ww, s ? ww : dd, h);
    };
  (g.position.set(o.x, O0(o.x, o.z), o.z), (g.rotation.y = o.ry), (g.userData.terrainConformed = !0), scene.add(g));
  (solidAt(-cx, 0, wing, D_, 6.2), solidAt(cx, 0, wing, D_, 6.2), solidAt(0, -dep / 2 + 0.2, half * 2, D_ - dep + 0.4, 6.2));
  G.map.minimapBuildings.push({ x: o.x, z: o.z, w: s ? D_ : W, d: s ? W : D_ });
  for (let i = 0; i < 6; i++) {
    let [X, Z] = at((i < 3 ? -1 : 1) * (3.2 + (i % 3) * 3.4), D_ / 2 + 0.95),
      h = v_({ seed: 700 + seed * 40 + i, width: 1.5, depth: 1.1, height: 0.95 });
    (h.position.set(X, O0(X, Z) + 0.1, Z), (h.userData.terrainConformed = !0), scene.add(h));
  }
}
/* look for whole empty rectangles on the open-lot map */
function z6cLots(mask, W, D, w, d, free, take) {
  let I_ = new Int32Array((W + 1) * (D + 1));
  for (let j = 0; j < D; j++) for (let i = 0, a = 0; i < W; i++) ((a += +(mask[(j * W + i) * 4 + 1] > 128)), (I_[(j + 1) * (W + 1) + i + 1] = I_[j * (W + 1) + i + 1] + a));
  let sum = (x, y, a, b) => I_[(y + b) * (W + 1) + x + a] - I_[y * (W + 1) + x + a] - I_[(y + b) * (W + 1) + x] + I_[y * (W + 1) + x],
    out = [];
  for (let turn of [0, 1]) {
    let a = turn ? d : w, b = turn ? w : d;
    for (let y = 0; y + b < D; y += 2)
      for (let x = 0; x + a < W; x += 2) {
        if (sum(x, y, a, b) < a * b) continue;
        let cx = x + a / 2 - W / 2, cz = y + b / 2 - D / 2;
        if (out.some((q) => Math.hypot(q.x - cx, q.z - cz) < 34) || !free(cx, cz, a / 2, b / 2)) continue;
        out.push({ x: cx, z: cz, turn });
        if (out.length >= take) return out;
      }
  }
  return out;
}
