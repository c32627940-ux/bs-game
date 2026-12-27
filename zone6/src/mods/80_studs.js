/* big round-cut diamond studs, seated on the earlobe of whichever face is worn */
var z6stC = {};
function z6stLobe(i, s) {
  let k = i + `_` + s;
  if (z6stC[k]) return z6stC[k];
  let { H } = z6fRaw(),
    n = z6fD.n,
    at = (v) => [0, 1, 2].map((c) => (H[(i * n + v) * 3 + c] / 32767) * 0.35),
    // four vertices round the middle of the lobe; every face shares one topology
    m = [1932, 1940, 1962, 1941].map(at),
    a = [0, 1, 2].map((c) => (m[0][c] + m[1][c] + m[2][c] + m[3][c]) / 4);
  if (s < 0) {
    // the other ear: nearest skin to the mirrored point
    let b = null,
      d = 9;
    for (let v = 0; v < n; v++) {
      let p = at(v),
        e = Math.hypot(p[0] + a[0], p[1] - a[1], p[2] - a[2]);
      e < d && ((d = e), (b = p));
    }
    a = [b[0], (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  }
  return (z6stC[k] = new L(...a));
}
function z6stGeo() {
  if (z6stC.g) return z6stC.g;
  // brilliant cut, girdle radius 1, axis +z
  let P = [],
    tri = (...q) => q.forEach((v) => P.push(...v)),
    ring = (n, r, z, o) => Array.from({ length: n }, (_, k) => [Math.cos(((k + o) / n) * 6.28319) * r, Math.sin(((k + o) / n) * 6.28319) * r, z]),
    T = ring(8, 0.56, 0.62, 0),
    K = ring(8, 0.82, 0.38, 0.5),
    G1 = ring(16, 1, 0.1, 0),
    G0 = ring(16, 1, 0, 0);
  for (let k = 0; k < 8; k++) {
    let j = (k + 1) % 8,
      g = (q) => G1[(q + 16) % 16];
    tri([0, 0, 0.62], T[k], T[j]);
    tri(T[k], K[k], T[j]);
    tri(T[j], K[k], g(2 * j));
    tri(T[j], g(2 * j), K[j]);
    tri(K[k], g(2 * k), g(2 * k + 1));
    tri(K[k], g(2 * k + 1), g(2 * j));
  }
  for (let k = 0; k < 16; k++) {
    let j = (k + 1) % 16;
    (tri(G0[k], G0[j], G1[j]), tri(G0[k], G1[j], G1[k]));
  }
  let stone = new Lr();
  (stone.setAttribute(`position`, new Tr(P, 3)), stone.computeVertexNormals());
  // facets catch the light unevenly, the way a cut stone does
  let col = [],
    tone = [1.5, 0.62, 1.15, 0.42, 1.7, 0.8, 1.3];
  for (let t = 0; t < P.length / 9; t++) {
    let w = tone[(t * 5 + (t >> 2)) % 7];
    for (let q = 0; q < 3; q++) col.push(w * 0.97, w, w * 1.05);
  }
  stone.setAttribute(`color`, new Tr(col, 3));
  let set = [];
  let cup = new V(0.96, 0.55, 0.42, 20, 1, !0);
  (cup.rotateX(Math.PI / 2), cup.translate(0, 0, -0.18));
  let rim = new Uo(0.99, 0.075, 6, 24);
  (rim.translate(0, 0, 0.0), set.push(cup, rim));
  for (let k = 0; k < 4; k++) {
    let a = ((k + 0.5) / 4) * 6.28319,
      p = new Ho(0.17, 8, 6);
    (p.scale(1, 1, 1.5), p.translate(Math.cos(a) * 0.93, Math.sin(a) * 0.93, 0.2), set.push(p));
  }
  return (z6stC.g = { stone, set });
}
function z6stMat() {
  if (z6stC.m) return z6stC.m;
  let stone = new es({
      color: 0xf6faff,
      metalness: 1,
      roughness: 0.05,
      envMapIntensity: 3,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      emissive: 0x9fb4cc,
      emissiveIntensity: 0.1,
      flatShading: !0,
      vertexColors: !0,
    }),
    set = new es({ color: 0xc9ced6, metalness: 0.95, roughness: 0.18, envMapIntensity: 1.8 });
  stone.userData.__rm = set.userData.__rm = !0;
  return (z6stC.m = { stone, set });
}
function z6studs(head, i, hero) {
  let g = z6stGeo(),
    m = z6stMat(),
    all = new R();
  all.name = `z6studs`;
  for (let s of [-1, 1]) {
    let o = new R(),
      n = new L(s, -0.2, -0.12).normalize();
    (o.position.copy(z6stLobe(i, s)).addScaledVector(n, 0.0022), o.quaternion.setFromUnitVectors(new L(0, 0, 1), n), o.scale.setScalar(hero ? 0.0092 : 0.0082));
    o.add(new z(g.stone, m.stone));
    if (hero) for (let q of g.set) o.add(new z(q, m.set));
    all.add(o);
  }
  return (head.add(all), all);
}
