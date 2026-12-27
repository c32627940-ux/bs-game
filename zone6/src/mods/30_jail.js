/* county jail visuals: everything you see inside is built here, baked per vertex, in local metres (x is offset by 600).
   Colliders, stations and seats still come from game.js and are not touched. */
var z6J = (() => {
  let seed = 7,
    rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646,
    pick = (l) => l[Math.floor(rnd() * l.length)],
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    U = { uLock: { value: 0 }, uSkyC: { value: null }, uNightL: { value: 1 } },
    Zc = `hall`,
    B0 = {},
    occ = [],
    lampsAll = [],
    mats = null,
    env = null,
    root = null,
    live = null;
  /* ---------- geometry ---------- */
  function bucket(m) {
    let k = Zc + `|` + m;
    return (B0[k] ??= { m, z: Zc, P: [], N: [], U: [], T: [], I: [] });
  }
  function rot(o) {
    let e = new on();
    e.makeRotationFromEuler(new z().rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0));
    return e.elements;
  }
  function vtx(b, x, y, z0, nx, ny, nz, u, v, t) {
    (b.P.push(x, y, z0), b.N.push(nx, ny, nz), b.U.push(u, v), b.T.push(t));
    return b.P.length / 3 - 1;
  }
  const FC = [
    [0, 1, 2, 1],
    [0, 1, 2, -1],
    [1, 0, 2, 1],
    [1, 0, 2, -1],
    [2, 0, 1, 1],
    [2, 0, 1, -1],
  ];
  /* box with softly rounded edges: the corners share smooth normals, so 24 vertices are enough */
  function bx(m, x, y, z0, w, h, d, t = 0xffffff, o = {}) {
    let b = bucket(m),
      H = [w / 2, h / 2, d / 2],
      r = Math.min(o.b ?? 0.006, H[0] * 0.6, H[1] * 0.6, H[2] * 0.6),
      R0 = o.rx || o.ry || o.rz ? rot(o) : null,
      at = {},
      us = o.us ?? 1;
    for (let f = 0; f < 6; f++) {
      let [a, i, j, s] = FC[f],
        id = [];
      for (let [p, q] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        let P = [0, 0, 0],
          N = [0, 0, 0];
        ((P[a] = s * H[a]), (P[i] = p * (H[i] - r)), (P[j] = q * (H[j] - r)), (N[a] = s));
        let uu = a === 0 ? P[2] : P[0],
          vv = a === 1 ? P[2] : P[1];
        o.uw && a !== 1 && ([uu, vv] = [vv, uu]);
        if (R0) {
          let [X, Y, Z] = P,
            [A, B1, C] = N;
          P = [R0[0] * X + R0[4] * Y + R0[8] * Z, R0[1] * X + R0[5] * Y + R0[9] * Z, R0[2] * X + R0[6] * Y + R0[10] * Z];
          N = [R0[0] * A + R0[4] * B1 + R0[8] * C, R0[1] * A + R0[5] * B1 + R0[9] * C, R0[2] * A + R0[6] * B1 + R0[10] * C];
        }
        let k = [0, 0, 0];
        ((k[a] = s), (k[i] = p), (k[j] = q));
        let n = vtx(b, x + P[0], y + P[1], z0 + P[2], N[0], N[1], N[2], uu * us + (o.uo ?? x + z0), vv * us + y, t);
        (id.push(n), (at[k.join() + a] = n));
      }
      let flip = (a === 1) === s > 0;
      flip ? b.I.push(id[0], id[2], id[1], id[0], id[3], id[2]) : b.I.push(id[0], id[1], id[2], id[0], id[2], id[3]);
    }
    if (r > 0.0005) {
      let g = (k, a) => at[k.join() + a],
        tri = (p, q, s, k) => {
          let P = b.P,
            ax = P[q * 3] - P[p * 3],
            ay = P[q * 3 + 1] - P[p * 3 + 1],
            az = P[q * 3 + 2] - P[p * 3 + 2],
            bx0 = P[s * 3] - P[p * 3],
            by = P[s * 3 + 1] - P[p * 3 + 1],
            bz = P[s * 3 + 2] - P[p * 3 + 2],
            N = b.N;
          (ay * bz - az * by) * (N[p * 3] + N[q * 3] + N[s * 3]) +
            (az * bx0 - ax * bz) * (N[p * 3 + 1] + N[q * 3 + 1] + N[s * 3 + 1]) +
            (ax * by - ay * bx0) * (N[p * 3 + 2] + N[q * 3 + 2] + N[s * 3 + 2]) >
          0
            ? b.I.push(p, q, s)
            : b.I.push(p, s, q);
        };
      for (let c = 0; c < 3; c++) {
        let a = (c + 1) % 3,
          e = (c + 2) % 3;
        for (let p of [-1, 1])
          for (let q of [-1, 1]) {
            let k0 = [0, 0, 0],
              k1 = [0, 0, 0];
            ((k0[c] = -1), (k1[c] = 1), (k0[a] = k1[a] = p), (k0[e] = k1[e] = q));
            (tri(g(k0, a), g(k1, a), g(k1, e)), tri(g(k0, a), g(k1, e), g(k0, e)));
          }
      }
      for (let p of [-1, 1]) for (let q of [-1, 1]) for (let s of [-1, 1]) tri(g([p, q, s], 0), g([p, q, s], 1), g([p, q, s], 2));
    }
  }
  /* solid of revolution around y (optionally squashed and turned) */
  function rev(m, x, y, z0, pr, seg = 14, t = 0xffffff, o = {}) {
    let b = bucket(m),
      R0 = o.rx || o.ry || o.rz ? rot(o) : null,
      sx = o.sx ?? 1,
      sz = o.sz ?? 1,
      s0 = b.P.length / 3,
      n = pr.length;
    for (let i = 0; i < n; i++) {
      let p = pr[Math.max(0, i - 1)],
        q = pr[Math.min(n - 1, i + 1)],
        dr = q[0] - p[0],
        dy = q[1] - p[1],
        l = Math.hypot(dr, dy) || 1;
      for (let k = 0; k <= seg; k++) {
        let a = (k / seg) * 6.28318,
          c = Math.cos(a),
          s = Math.sin(a),
          P = [pr[i][0] * c * sx, pr[i][1], pr[i][0] * s * sz],
          N = [(dy / l) * c, -dr / l, (dy / l) * s];
        if (R0) {
          let [X, Y, Z] = P,
            [A, B1, C] = N;
          P = [R0[0] * X + R0[4] * Y + R0[8] * Z, R0[1] * X + R0[5] * Y + R0[9] * Z, R0[2] * X + R0[6] * Y + R0[10] * Z];
          N = [R0[0] * A + R0[4] * B1 + R0[8] * C, R0[1] * A + R0[5] * B1 + R0[9] * C, R0[2] * A + R0[6] * B1 + R0[10] * C];
        }
        vtx(b, x + P[0], y + P[1], z0 + P[2], N[0], N[1], N[2], a * Math.max(0.05, pr[i][0]), pr[i][1] + y, t);
      }
    }
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < seg; k++) {
        let a = s0 + i * (seg + 1) + k,
          c = a + seg + 1;
        b.I.push(a, c, a + 1, a + 1, c, c + 1);
      }
  }
  /* closed cylinder: caps get their own rings so the rim stays crisp */
  let cy = (m, x, y, z0, r0, r1, h, t, o = {}) =>
    rev(
      m,
      x,
      y,
      z0,
      [
        [0.0001, -h / 2],
        [r0 * 0.97, -h / 2],
        [r0, -h / 2 + r0 * 0.02],
        [r0, -h / 2 + Math.min(h * 0.2, r0 * 0.12)],
        [r1, h / 2 - Math.min(h * 0.2, r1 * 0.12)],
        [r1, h / 2 - r1 * 0.02],
        [r1 * 0.97, h / 2],
        [0.0001, h / 2],
      ],
      o.seg ?? 14,
      t,
      o,
    );
  /* open round bar between two points */
  function rod(m, a, c, r, t = 0xffffff, seg = 6) {
    let b = bucket(m),
      d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
      l = Math.hypot(...d) || 1;
    d = d.map((v) => v / l);
    let u = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
      p = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]],
      pl = Math.hypot(...p);
    p = p.map((v) => v / pl);
    let q = [d[1] * p[2] - d[2] * p[1], d[2] * p[0] - d[0] * p[2], d[0] * p[1] - d[1] * p[0]],
      s0 = b.P.length / 3,
      nl = l > 2.5 ? Math.ceil(l / 1.5) : 1;
    for (let j = 0; j <= nl; j++)
      for (let k = 0; k <= seg; k++) {
        let A = (k / seg) * 6.28318,
          C = Math.cos(A),
          S = Math.sin(A),
          n = [p[0] * C + q[0] * S, p[1] * C + q[1] * S, p[2] * C + q[2] * S],
          f = (l * j) / nl;
        vtx(b, a[0] + d[0] * f + n[0] * r, a[1] + d[1] * f + n[1] * r, a[2] + d[2] * f + n[2] * r, n[0], n[1], n[2], A * r, f, t);
      }
    for (let j = 0; j < nl; j++)
      for (let k = 0; k < seg; k++) {
        let i = s0 + j * (seg + 1) + k,
          c1 = i + seg + 1;
        b.I.push(i, i + 1, c1, i + 1, c1 + 1, c1);
      }
  }
  let pipe = (m, pts, r, t, seg = 8) => {
    for (let i = 0; i < pts.length - 1; i++) {
      rod(m, pts[i], pts[i + 1], r, t, seg);
      i && ball(m, ...pts[i], r * 1.25, t);
    }
  };
  function ball(m, x, y, z0, r, t, sy = 1) {
    let p = [];
    for (let i = 0; i <= 6; i++) p.push([Math.max(0.0001, Math.sin((i / 6) * Math.PI) * r), -Math.cos((i / 6) * Math.PI) * r * sy]);
    rev(m, x, y, z0, p, 10, t);
  }
  /* pillow, folded cloth, sacks */
  function puff(m, x, y, z0, w, h, d, t, o = {}) {
    let b = bucket(m),
      s0 = b.P.length / 3,
      nu = 12,
      nv = 7,
      pw = (v, e) => Math.sign(v) * Math.abs(v) ** e,
      e1 = o.e ?? 0.45,
      ca = Math.cos(o.ry ?? 0),
      sa = Math.sin(o.ry ?? 0);
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        let a = (i / nu) * 6.28318,
          p = (j / nv - 0.5) * Math.PI,
          cx = pw(Math.cos(p), 0.75) * pw(Math.cos(a), e1),
          cz = pw(Math.cos(p), 0.75) * pw(Math.sin(a), e1),
          yy = pw(Math.sin(p), 0.8) * (1 + 0.12 * Math.sin(cx * 5 + z0 * 7) * Math.cos(cz * 4 + x * 3)),
          X = (cx * w) / 2,
          Z = (cz * d) / 2,
          nx = cx * h * 1.2,
          ny = yy * w * 0.8,
          nz = cz * h * 1.2,
          l = Math.hypot(nx, ny, nz) || 1;
        vtx(b, x + X * ca + Z * sa, y + (yy * h) / 2, z0 - X * sa + Z * ca, (nx * ca + nz * sa) / l, ny / l, (-nx * sa + nz * ca) / l, X, Z, t);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        let a = s0 + j * (nu + 1) + i,
          c = a + nu + 1;
        b.I.push(a, c, a + 1, a + 1, c, c + 1);
      }
  }
  /* rumpled cloth or heaped food: a height field that falls to nothing at its hem */
  function cloth(m, x, y, z0, w, d, h, t, o = {}) {
    let b = bucket(m),
      n = o.n ?? 12,
      s0 = b.P.length / 3,
      ph = rnd() * 40,
      fr = o.f ?? 7,
      fold = o.fold ?? 0.35,
      ca = Math.cos(o.ry ?? 0),
      sa = Math.sin(o.ry ?? 0),
      hf = (u, v) => {
        let e = clamp(Math.min(u, 1 - u) * 5, 0, 1) * clamp(Math.min(v, 1 - v) * 5, 0, 1);
        e = Math.sqrt(e * (2 - e));
        let X = u * w,
          Z = v * d,
          q = Math.sin(X * fr + Math.sin(Z * fr * 0.7 + ph) * 1.4 + ph) * 0.5 + Math.sin((X * 0.6 + Z) * fr * 1.7 + Math.sin(X * fr * 0.8) + ph * 2) * 0.32 + Math.sin((X - Z * 0.8) * fr * 2.9 + ph) * 0.14;
        return h * e * (1 - fold + fold * (1 - Math.abs(q) * 1.3));
      };
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        let u = i / n,
          v = j / n,
          H = hf(u, v),
          nx = -(hf(u + 0.02, v) - hf(u - 0.02, v)) / (0.04 * w),
          nz = -(hf(u, v + 0.02) - hf(u, v - 0.02)) / (0.04 * d),
          l = 1 / Math.hypot(nx, 1, nz),
          X = (u - 0.5) * w,
          Z = (v - 0.5) * d;
        vtx(b, x + X * ca + Z * sa, y + H, z0 - X * sa + Z * ca, (nx * ca + nz * sa) * l, l, (-nx * sa + nz * ca) * l, X, Z, t);
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        let a = s0 + j * (n + 1) + i,
          c = a + n + 1;
        b.I.push(a, c, a + 1, a + 1, c, c + 1);
      }
  }
  /* flat patch: origin o, edges a and b, split na × nb; rows lets walls be denser near floor and ceiling */
  function pat(m, o, a, c, na, nb, t, rows, uv) {
    let b = bucket(m),
      n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]],
      l = Math.hypot(...n);
    n = n.map((v) => v / l);
    let s0 = b.P.length / 3;
    rows ??= [...Array(nb + 1)].map((_, i) => i / nb);
    let ro = [...rows];
    for (let j = 0; j < ro.length; j++)
      for (let i = 0; i <= na; i++) {
        let f = i / na,
          g = ro[j],
          P = [o[0] + a[0] * f + c[0] * g, o[1] + a[1] * f + c[1] * g, o[2] + a[2] * f + c[2] * g],
          u,
          v;
        if (uv) ((u = uv[0] + (uv[2] - uv[0]) * f), (v = uv[1] + (uv[3] - uv[1]) * g));
        else if (Math.abs(n[1]) > 0.5) ((u = P[0]), (v = P[2]));
        else ((u = Math.abs(n[0]) > Math.abs(n[2]) ? P[2] : P[0]), (v = P[1]));
        vtx(b, P[0], P[1], P[2], n[0], n[1], n[2], u, v, t);
      }
    for (let j = 0; j < ro.length - 1; j++)
      for (let i = 0; i < na; i++) {
        let p = s0 + j * (na + 1) + i,
          q = p + na + 1;
        b.I.push(p, p + 1, q + 1, p, q + 1, q);
      }
  }
  let floorP = (m, x0, x1, z0, z1, y, t = 0xffffff, g = 0.4) =>
      pat(m, [x0, y, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], Math.max(1, Math.round((x1 - x0) / g)), Math.max(1, Math.round((z1 - z0) / g)), t),
    ceilP = (m, x0, x1, z0, z1, y, t = 0xffffff, g = 0.7) =>
      pat(m, [x0, y, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], Math.max(1, Math.round((x1 - x0) / g)), Math.max(1, Math.round((z1 - z0) / g)), t);
  /* one face of a block wall. ax 'x': runs along x at z=f, facing dir. doors: [centre,width] */
  function face(ax, f, dir, a, b, y0, y1, up, lo, doors = [], o = {}) {
    let dado = y0 + (o.dado ?? 1.42),
      seg = (u, v, p, q) => {
        if (v - u < 0.01 || q - p < 0.01) return;
        for (let [s, e, t] of dado > p && dado < q
          ? [
              [p, dado, lo],
              [dado, q, up],
            ]
          : [[p, q, p >= dado ? up : lo]]) {
          let h = e - s,
            ys = [0];
          for (let y of [0.12, 0.35, 0.8, 1.4, 2.1, 2.9, 3.6, 4.6, 5.8, 7, 7.8]) y + y0 > s + 0.05 && y + y0 < e - 0.05 && ys.push((y + y0 - s) / h);
          (e === y1 && h > 0.5 && ys.push(1 - 0.18 / h), ys.push(1));
          ys = [...new Set(ys)].sort((g, k) => g - k);
          let n = Math.max(1, Math.round((v - u) / 0.7)),
            rev0 = ax === `x` ? dir > 0 : dir < 0,
            A = rev0 ? u : v,
            L0 = rev0 ? v - u : u - v;
          ax === `x`
            ? pat(o.m ?? `wall`, [A, s, f], [L0, 0, 0], [0, h, 0], n, 0, t, ys)
            : pat(o.m ?? `wall`, [f, s, A], [0, 0, L0], [0, h, 0], n, 0, t, ys);
        }
      },
      u = a;
    for (let [c, w, h = 2.75] of doors) {
      (seg(u, c - w / 2, y0, y1), seg(c - w / 2, c + w / 2, h, y1));
      u = c + w / 2;
    }
    seg(u, b, y0, y1);
    let D = 0.012,
      run = (u, v) => {
        let n = Math.max(1, Math.ceil((v - u) / 2.5));
        for (let i = 0; i < n; i++) {
          let L0 = (v - u) / n,
            c = u + (i + 0.5) * L0;
          if (!o.nostripe) ax === `x` ? bx(`gloss`, c, dado, f + dir * 0.003, L0, 0.07, 0.008, o.st ?? 0x23282c, { b: 0 }) : bx(`gloss`, f + dir * 0.003, dado, c, 0.008, 0.07, L0, o.st ?? 0x23282c, { b: 0 });
          if (!o.nobase)
            ax === `x`
              ? bx(`rub`, c, y0 + 0.055, f + dir * D, L0, 0.11, 0.024, 0x2a2b2d, { b: 0.008 })
              : bx(`rub`, f + dir * D, y0 + 0.055, c, 0.024, 0.11, L0, 0x2a2b2d, { b: 0.008 });
        }
        // soft contact shade where wall meets floor
        ax === `x`
          ? shade(`e`, (u + v) / 2, y0, f + dir * 0.35, v - u, 0.7, dir > 0 ? 0 : 1, 0.55)
          : shade(`e`, f + dir * 0.35, y0, (u + v) / 2, 0.7, v - u, dir > 0 ? 2 : 3, 0.55);
      };
    u = a;
    for (let [c, w] of doors) {
      c - w / 2 - u > 0.05 && run(u, c - w / 2 - 0.05);
      u = c + w / 2 + 0.05;
    }
    b - u > 0.05 && run(u, b);
  }
  /* hollow-metal door frame through a wall */
  function doorFrame(ax, f, c, w, th, t, h = 2.75) {
    for (let s of [-1, 1]) {
      let p = c + s * (w / 2 - 0.03);
      ax === `x` ? bx(`paint`, p, h / 2, f, 0.07, h, th + 0.09, t, { b: 0.012 }) : bx(`paint`, f, h / 2, p, th + 0.09, h, 0.07, t, { b: 0.012 });
      for (let e of [-1, 1]) {
        let q = c + s * (w / 2 + 0.03),
          k = f + e * (th / 2 + 0.022);
        ax === `x` ? bx(`paint`, q, h / 2 + 0.03, k, 0.1, h + 0.06, 0.05, t, { b: 0.012 }) : bx(`paint`, k, h / 2 + 0.03, q, 0.05, h + 0.06, 0.1, t, { b: 0.012 });
        for (let y of [0.4, 1.4, 2.35])
          ax === `x` ? bx(`steel`, c + s * (w / 2 - 0.068), y, f + e * 0.08, 0.008, 0.13, 0.05, 0xb8bcc0) : bx(`steel`, f + e * 0.08, y, c + s * (w / 2 - 0.068), 0.05, 0.13, 0.008, 0xb8bcc0);
      }
    }
    for (let e of [-1, 1]) {
      let k = f + e * (th / 2 + 0.022);
      ax === `x` ? bx(`paint`, c, h + 0.03, k, w + 0.16, 0.1, 0.05, t, { b: 0.012 }) : bx(`paint`, k, h + 0.03, c, 0.05, 0.1, w + 0.16, t, { b: 0.012 });
    }
    ax === `x` ? bx(`paint`, c, h - 0.01, f, w, 0.07, th + 0.09, t, { b: 0.012 }) : bx(`paint`, f, h - 0.01, c, th + 0.09, 0.07, w, t, { b: 0.012 });
    // worn steel threshold
    ax === `x` ? bx(`steel`, c, 0.008, f, w - 0.1, 0.016, th + 0.06, 0x8d9092, { b: 0.006 }) : bx(`steel`, f, 0.008, c, th + 0.06, 0.016, w - 0.1, 0x8d9092, { b: 0.006 });
  }
  /* ---------- decals ---------- */
  let AT = {},
    ax0 = 0,
    ay0 = 0,
    ah = 0,
    acv,
    actx;
  const AW = 1024;
  function cell(k, w, h, fn) {
    if (AT[k]) return AT[k];
    if (!actx) {
      acv = document.createElement(`canvas`);
      acv.width = acv.height = AW;
      actx = acv.getContext(`2d`, { willReadFrequently: !0 });
    }
    ax0 + w + 2 > AW && ((ax0 = 0), (ay0 += ah + 2), (ah = 0));
    if (ay0 + h > AW) {
      console.warn(`jail atlas full`, k);
      return (AT[k] = [0, 0, 0.01, 0.01]);
    }
    (actx.save(), actx.translate(ax0, ay0), actx.beginPath(), actx.rect(0, 0, w, h), actx.clip(), fn(actx, w, h), actx.restore());
    let r = [(ax0 + 0.5) / AW, 1 - (ay0 + h - 0.5) / AW, (ax0 + w - 0.5) / AW, 1 - (ay0 + 0.5) / AW];
    ((ax0 += w + 2), (ah = Math.max(ah, h)));
    return (AT[k] = r);
  }
  /* put an atlas cell on a wall (ry) or, with flat, on the floor */
  function dec(k, x, y, z0, w, h, ry = 0, o = {}) {
    let c = Math.cos(ry),
      s = Math.sin(ry),
      m = o.m ?? `decal`,
      t = o.t ?? 0xffffff,
      uv = AT[k],
      q = o.n ?? 1;
    {
      let e = (o.rz ?? 0) * 0.0175,
        ce = Math.cos(e),
        se = Math.sin(e),
        A = [c * w * ce, w * se, -s * w * ce],
        B1 = [-c * h * se, h * ce, s * h * se];
      pat(m, [x - A[0] / 2 - B1[0] / 2, y - A[1] / 2 - B1[1] / 2, z0 - A[2] / 2 - B1[2] / 2], A, B1, q, q, t, null, uv);
    }
  }
  function decF(k, x, y, z0, w, h, a = 0, t = 0xffffff) {
    let c = Math.cos(a),
      s = Math.sin(a),
      A = [c * w, 0, -s * w],
      B1 = [-s * h, 0, -c * h];
    pat(`decal`, [x - A[0] / 2 - B1[0] / 2, y, z0 - A[2] / 2 - B1[2] / 2], A, B1, 3, 3, t, null, AT[k]);
  }
  /* soft contact shadows, multiplied onto the floor. kind r = box blob, e = edge fade */
  function shade(k, x, y, z0, w, d, side = 0, a = 0.7) {
    let b = bucket(`shade`),
      s0 = b.P.length / 3,
      t = Math.round(clamp(a, 0, 1) * 255) * 0x10101,
      A;
    if (k === `e`) {
      // v runs from the wall outwards
      let e = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ];
      A = e.map(([p, q]) =>
        side === 0
          ? [x - w / 2 + p * w, z0 - d / 2 + q * d]
          : side === 1
            ? [x + w / 2 - p * w, z0 + d / 2 - q * d]
            : side === 2
              ? [x - w / 2 + q * w, z0 + d / 2 - p * d]
              : [x + w / 2 - q * w, z0 - d / 2 + p * d],
      );
      A.forEach(([X, Z], i) => vtx(b, X, y + 0.006, Z, 0, 1, 0, 0.75, 0.02 + e[i][1] * 0.96, t));
      b.I.push(s0, s0 + 2, s0 + 1, s0, s0 + 3, s0 + 2);
    } else {
      let m = Math.min(0.3, 0.1 + Math.min(w, d) * 0.3),
        X = [x - w / 2 - m, x - w / 2 + m * 0.5, x + w / 2 - m * 0.5, x + w / 2 + m],
        Z = [z0 - d / 2 - m, z0 - d / 2 + m * 0.5, z0 + d / 2 - m * 0.5, z0 + d / 2 + m],
        u = [0.01, 0.24, 0.24, 0.48],
        v = [0.02, 0.48, 0.48, 0.98];
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) vtx(b, X[i], y + 0.005, Z[j], 0, 1, 0, u[i], v[j], t);
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 3; i++) {
          let a0 = s0 + j * 4 + i;
          b.I.push(a0, a0 + 4, a0 + 1, a0 + 1, a0 + 4, a0 + 5);
        }
    }
  }
  /* ---------- lights ---------- */
  let ocb = (x0, x1, y0, y1, z0, z1, s = 0) => occ.push([x0, y0, z0, x1, y1, z1, s]),
    lampAt = (x, y, z0, dx, dz, I = 1, c = [1, 0.97, 0.9], R0 = 11, up = 0.05, dir) => lampsAll.push({ x, y, z: z0, dx, dz, I, c, R: R0, up, dir });
  /* wire-caged vapour-tight strip light */
  function strip(x, y, z0, len, ax, I = 1, c = [1, 0.97, 0.9], o = {}) {
    let L0 = (a, w, h) => (ax === `x` ? [a, h, w] : [w, h, a]),
      put = (m, a, yy, w, sa, sy, sw, t, b) => {
        let p = L0(a, w, 0),
          q = L0(sa, sw, sy);
        bx(m, x + p[0], yy, z0 + p[2], q[0], q[1], q[2], t, { b });
      };
    (put(`paint`, 0, y + 0.05, 0, len, 0.07, 0.2, 0xb9bcb8, 0.015), put(`emis`, 0, y - 0.015, 0, len - 0.08, 0.075, 0.13, o.t ?? 0xfffaf0, 0.03));
    for (let s of [-1, 1]) put(`paint`, s * (len / 2 - 0.02), y - 0.005, 0, 0.05, 0.11, 0.17, 0x9ea19d, 0.012);
    if (o.cage !== 0) {
      let P = (a, w, h) => {
        let p = L0(a, w, 0);
        return [x + p[0], h, z0 + p[2]];
      };
      for (let s of [-1, 0, 1]) rod(`paint`, P(-len / 2, s * 0.11, y - 0.09 + (s ? 0.03 : 0)), P(len / 2, s * 0.11, y - 0.09 + (s ? 0.03 : 0)), 0.004, 0x8a8d8a, 4);
      let n = Math.round(len / 0.24);
      for (let i = 0; i <= n; i++) {
        let a = -len / 2 + (len * i) / n;
        (rod(`paint`, P(a, -0.11, y + 0.03), P(a, -0.11, y - 0.06), 0.004, 0x8a8d8a, 4),
          rod(`paint`, P(a, -0.11, y - 0.06), P(a, 0, y - 0.09), 0.004, 0x8a8d8a, 4),
          rod(`paint`, P(a, 0, y - 0.09), P(a, 0.11, y - 0.06), 0.004, 0x8a8d8a, 4),
          rod(`paint`, P(a, 0.11, y - 0.06), P(a, 0.11, y + 0.03), 0.004, 0x8a8d8a, 4));
      }
    }
    if (o.hang)
      for (let s of [-0.35, 0.35]) {
        let p = L0(s * len, 0, 0);
        rod(`steel`, [x + p[0], y + 0.08, z0 + p[2]], [x + p[0], o.hang, z0 + p[2]], 0.005, 0x9a9da0, 4);
      }
    lampAt(x, y - 0.1, z0, ax === `x` ? len / 2 : 0, ax === `x` ? 0 : len / 2, I, c, o.R ?? 11, o.up);
  }
  /* recessed lay-in troffer for the office-type rooms */
  function troffer(x, y, z0, I, c, R0 = 9) {
    (bx(`emis`, x, y - 0.004, z0, 1.12, 0.012, 0.52, 0xfffaf2, { b: 0 }),
      bx(`paint`, x, y - 0.008, z0 - 0.29, 1.22, 0.02, 0.05, 0xdcdcd6),
      bx(`paint`, x, y - 0.008, z0 + 0.29, 1.22, 0.02, 0.05, 0xdcdcd6));
    for (let s of [-1, 1]) bx(`paint`, x + s * 0.585, y - 0.008, z0, 0.05, 0.02, 0.6, 0xdcdcd6);
    bx(`paint`, x, y - 0.012, z0, 1.12, 0.01, 0.012, 0xc8c8c2);
    lampAt(x, y - 0.06, z0, 0.5, 0, I, c, R0, 0.02);
  }
  /* ---------- small shared objects ---------- */
  function vent(x, y, z0, ry, w = 0.5, h = 0.3) {
    let c = Math.cos(ry),
      s = Math.sin(ry);
    (bx(`paint`, x, y, z0, w, h, 0.02, 0xa9aba5, { ry }), bx(`dark`, x + s * 0.012, y, z0 + c * 0.012, w - 0.08, h - 0.08, 0.004, 0x0b0b0b, { ry, b: 0 }));
    let n = Math.floor((h - 0.08) / 0.032);
    for (let i = 0; i <= n; i++) bx(`paint`, x + s * 0.018, y - h / 2 + 0.04 + (i * (h - 0.08)) / n, z0 + c * 0.018, w - 0.07, 0.014, 0.012, 0xa0a29c, { ry, b: 0.003 });
  }
  function cam(x, y, z0, ry) {
    let s = Math.sin(ry),
      c = Math.cos(ry);
    (bx(`paint`, x, y, z0, 0.12, 0.12, 0.04, 0xcfcfca, { ry }),
      rod(`paint`, [x, y, z0], [x + s * 0.16, y - 0.05, z0 + c * 0.16], 0.016, 0xcfcfca, 6),
      bx(`paint`, x + s * 0.24, y - 0.08, z0 + c * 0.24, 0.1, 0.09, 0.26, 0xd9d9d4, { ry, rx: 0.3, b: 0.02 }),
      cy(`dark`, x + s * 0.37, y - 0.12, z0 + c * 0.37, 0.035, 0.035, 0.02, 0x080808, { rx: Math.PI / 2 + 0.3, ry, seg: 10 }));
  }
  function dome(x, y, z0) {
    (cy(`paint`, x, y - 0.03, z0, 0.11, 0.11, 0.06, 0xd8d8d2),
      rev(
        `gloss`,
        x,
        y - 0.06,
        z0,
        [
          [0.0001, -0.075],
          [0.045, -0.066],
          [0.075, -0.035],
          [0.085, 0],
        ],
        12,
        0x101114,
      ));
  }
  function outlet(x, y, z0, ry) {
    bx(`steel`, x, y, z0, 0.075, 0.12, 0.012, 0xa8abad, { ry });
  }
  function conduit(pts, r = 0.013) {
    pipe(`paint`, pts, r, 0x9b9d98, 6);
  }
  function drain(x, z0, y = 0) {
    cy(`steel`, x, y + 0.004, z0, 0.11, 0.11, 0.012, 0x6d7072, { seg: 16 });
    for (let k = 0; k < 5; k++) bx(`dark`, x - 0.06 + k * 0.03, y + 0.0112, z0, 0.012, 0.002, 0.15 - Math.abs(k - 2) * 0.03, 0x050505, { b: 0 });
  }
  function stool(x, z0, t = 0x9aa0a4, y = 0, h = 0.47) {
    (rev(
      `steel`,
      x,
      y,
      z0,
      [
        [0.0001, h],
        [0.13, h - 0.004],
        [0.165, h],
        [0.178, h - 0.012],
        [0.172, h - 0.03],
        [0.06, h - 0.036],
        [0.036, h - 0.05],
        [0.034, 0.03],
        [0.09, 0.016],
        [0.095, 0],
      ].reverse(),
      16,
      t,
    ),
      shade(`r`, x, y, z0, 0.2, 0.2, 0, 0.5));
  }
  function bolts(x, y, z0, w, d) {
    for (let a of [-1, 1]) for (let b of [-1, 1]) cy(`steel`, x + (a * w) / 2, y, z0 + (b * d) / 2, 0.012, 0.012, 0.014, 0x8a8d90, { seg: 6 });
  }
  /* bolted steel day-room table; stools are welded to arms off the pedestal */
  function mess(x, z0, w, d, along, seats, off, t = 0xb4babd) {
    // along: axis of the long side
    let W = along === `x` ? w : d,
      D = along === `x` ? d : w;
    (bx(`steel`, x, 0.755, z0, W, 0.035, D, t, { b: 0.012 }), bx(`steel`, x, 0.73, z0, W - 0.1, 0.03, D - 0.1, 0x6b7175, { b: 0.004 }));
    for (let s of [-1, 1]) {
      let px = x + (along === `x` ? s * w * 0.3 : 0),
        pz = z0 + (along === `x` ? 0 : s * w * 0.3);
      (bx(`paint`, px, 0.37, pz, 0.09, 0.72, 0.09, 0x4b5257, { b: 0.012 }), bx(`paint`, px, 0.012, pz, 0.26, 0.024, 0.26, 0x4b5257), bolts(px, 0.03, pz, 0.19, 0.19));
      along === `x` ? bx(`paint`, px, 0.2, pz, 0.06, 0.06, off * 2, 0x4b5257) : bx(`paint`, px, 0.2, pz, off * 2, 0.06, 0.06, 0x4b5257);
    }
    for (let s of [-1, 1]) {
      along === `x` ? bx(`paint`, x, 0.2, z0 + s * off, w * 0.86, 0.06, 0.06, 0x4b5257) : bx(`paint`, x + s * off, 0.2, z0, 0.06, 0.06, w * 0.86, 0x4b5257);
      for (let u of seats[s > 0 ? 1 : 0]) along === `x` ? stool(x + u, z0 + s * off, 0x8f979c) : stool(x + s * off, z0 + u, 0x8f979c);
    }
    (shade(`r`, x, 0, z0, W * 0.9, D * 0.9, 0, 0.62), ocb(x - W / 2, x + W / 2, 0.73, 0.78, z0 - D / 2, z0 + D / 2));
  }
  let spread = (s, w) => {
    // keep a stool under every seat position the inmates use, then fill the row
    let l = [...s];
    for (let u = -w; u <= w + 0.01; u += w) l.every((v) => Math.abs(v - u) > 0.55) && l.push(u);
    return l;
  };
  function tray(x, y, z0, ry = 0, food = 1, t = 0xb9642a) {
    let c = Math.cos(ry),
      s = Math.sin(ry),
      p = (a, b) => [x + a * c + b * s, z0 - a * s + b * c];
    (bx(`plastic`, x, y + 0.008, z0, 0.4, 0.016, 0.29, t, { ry, b: 0.006 }), bx(`plastic`, x, y + 0.02, z0 - 0, 0.4, 0.012, 0.012, t, { ry }));
    for (let e of [-1, 1]) {
      let q = p(0, e * 0.14),
        k = p(e * 0.195, 0);
      (bx(`plastic`, q[0], y + 0.02, q[1], 0.4, 0.014, 0.012, t, { ry }), bx(`plastic`, k[0], y + 0.02, k[1], 0.012, 0.014, 0.29, t, { ry }));
    }
    if (food) {
      let q = p(-0.1, 0.07);
      puff(`plastic`, q[0], y + 0.03, q[1], 0.13, 0.05, 0.09, pick([0xc9b27a, 0xd6cfa6, 0x9a6a34]), { e: 0.9 });
      q = p(0.09, 0.07);
      puff(`plastic`, q[0], y + 0.026, q[1], 0.12, 0.035, 0.09, pick([0x5c7a2c, 0xb8872c, 0x7d3a1c]), { e: 0.9 });
      q = p(-0.1, -0.075);
      bx(`plastic`, q[0], y + 0.03, q[1], 0.1, 0.03, 0.09, 0xc99a5a, { ry: ry + 0.2, b: 0.01 });
      q = p(0.11, -0.08);
      cy(`plastic`, q[0], y + 0.055, q[1], 0.03, 0.036, 0.085, 0xe4e4dc, { seg: 10 });
    }
  }
  function book(x, y, z0, t, ry = 0, w = 0.15, h = 0.03, d = 0.21) {
    (bx(`plastic`, x, y + h / 2, z0, w, h, d, t, { ry, b: 0.003 }), bx(`paper`, x + 0.004, y + h / 2, z0, w - 0.004, h - 0.008, d - 0.008, 0xd9d0b8, { ry, b: 0 }));
  }
  /* duct with seams and diffusers */
  function duct(x0, x1, y, z0, z1, r) {
    let d = [x1 - x0, 0, z1 - z0],
      l = Math.hypot(...d),
      n = Math.round(l / 1.5);
    rod(`galv`, [x0, y, z0], [x1, y, z1], r, 0xffffff, 16);
    for (let i = 0; i <= n; i++) {
      let f = i / n,
        e = 0.03 / l;
      rod(`galv`, [x0 + d[0] * (f - e), y, z0 + d[2] * (f - e)], [x0 + d[0] * (f + e), y, z0 + d[2] * (f + e)], r + 0.012, 0xe8e8e8, 16);
      if (i % 3 === 1) {
        let f2 = f + 0.75 / l;
        (rod(`paint`, [x0 + d[0] * f2, y + r, z0 + d[2] * f2], [x0 + d[0] * f2, y + r + 0.35, z0 + d[2] * f2], 0.006, 0x77797a, 4),
          bx(`paint`, x0 + d[0] * f2, y - r + 0.0, z0 + d[2] * f2, d[0] ? 0.55 : 0.16, 0.1, d[0] ? 0.16 : 0.55, 0x9a9c98),
          bx(`dark`, x0 + d[0] * f2, y - r - 0.051, z0 + d[2] * f2, d[0] ? 0.5 : 0.1, 0.004, d[0] ? 0.1 : 0.5, 0x101010, { b: 0 }));
      }
    }
  }
  function sprinkler(x0, z0, x1, z1, y, step = 3) {
    let l = Math.hypot(x1 - x0, z1 - z0),
      n = Math.max(1, Math.floor(l / step));
    rod(`gloss`, [x0, y, z0], [x1, y, z1], 0.024, 0x7e1f18, 8);
    for (let i = 0; i < n; i++) {
      let f = (i + 0.5) / n,
        x = x0 + (x1 - x0) * f,
        z2 = z0 + (z1 - z0) * f;
      (rod(`gloss`, [x, y, z2], [x, y - 0.09, z2], 0.012, 0x7e1f18, 6), cy(`steel`, x, y - 0.11, z2, 0.03, 0.008, 0.02, 0xc0a060, { seg: 8 }), cy(`gloss`, x, y, z2, 0.036, 0.036, 0.05, 0x6a1a14, { seg: 8 }));
    }
  }
  function bin(x, z0, t = 0x4a4d50) {
    (rev(
      `plastic`,
      x,
      0,
      z0,
      [
        [0.0001, 0.002],
        [0.19, 0.002],
        [0.2, 0.02],
        [0.24, 0.66],
        [0.255, 0.67],
        [0.255, 0.7],
        [0.235, 0.7],
        [0.22, 0.5],
        [0.0001, 0.45],
      ],
      18,
      t,
    ),
      shade(`r`, x, 0, z0, 0.36, 0.36, 0, 0.7));
  }
  /* ---------- surface textures: albedo rgb + roughness in alpha, plus a normal map from real heights ---------- */
  let NF;
  function noiseTile() {
    if (NF) return NF;
    let n = 512,
      s = 991,
      r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646,
      o = fbm(n, r, [
        [4, 0.34],
        [8, 0.24],
        [16, 0.17],
        [32, 0.11],
        [64, 0.08],
        [128, 0.06],
      ]),
      h = fbm(n, r, [
        [24, 0.46],
        [56, 0.32],
        [128, 0.22],
      ]);
    let w = new Float32Array(n * n).map(r);
    return (NF = { f: (x, y) => o[(y & 511) * 512 + (x & 511)], h: (x, y) => h[(y & 511) * 512 + (x & 511)], w: (x, y) => w[(y & 511) * 512 + (x & 511)] });
  }
  function fbm(n, r, oct) {
    let o = new Float32Array(n * n);
    for (let [f, a] of oct) {
      let g = new Float32Array(f * f).map(r),
        st = f / n;
      for (let y = 0; y < n; y++) {
        let fy = y * st,
          y0 = fy | 0,
          ty = fy - y0,
          y1 = (y0 + 1) % f;
        ty = ty * ty * (3 - 2 * ty);
        for (let x = 0; x < n; x++) {
          let fx = x * st,
            x0 = fx | 0,
            tx = fx - x0,
            x1 = (x0 + 1) % f;
          tx = tx * tx * (3 - 2 * tx);
          let p = g[y0 * f + x0] * (1 - tx) + g[y0 * f + x1] * tx,
            q = g[y1 * f + x0] * (1 - tx) + g[y1 * f + x1] * tx;
          o[y * n + x] += a * (p * (1 - ty) + q * ty);
        }
      }
    }
    return o;
  }
  /* fn(x,y,out) fills out = [r,g,b,rough,height in mm]; per = size of the tile in metres */
  function gen(n, per, fn, mm = 1) {
    noiseTile();
    let A = new Uint8Array(n * n * 4),
      N = new Uint8Array(n * n * 4),
      H = new Float32Array(n * n),
      o = [0, 0, 0, 0, 0],
      i = 0;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++, i++) {
        fn(x, y, o);
        ((A[i * 4] = clamp(o[0], 0, 1) * 255), (A[i * 4 + 1] = clamp(o[1], 0, 1) * 255), (A[i * 4 + 2] = clamp(o[2], 0, 1) * 255));
        ((A[i * 4 + 3] = clamp(o[3], 0, 1) * 255), (H[i] = o[4]));
      }
    let k = (mm * n) / per / 2000;
    for (let y = 0, j = 0; y < n; y++)
      for (let x = 0; x < n; x++, j++) {
        let dx = (H[y * n + ((x + 1) % n)] - H[y * n + ((x + n - 1) % n)]) * k,
          dy = (H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]) * k,
          l = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        ((N[j * 4] = (-dx * l * 0.5 + 0.5) * 255), (N[j * 4 + 1] = (-dy * l * 0.5 + 0.5) * 255), (N[j * 4 + 2] = (l * 0.5 + 0.5) * 255), (N[j * 4 + 3] = 255));
      }
    let mk = (d, c) => {
      let t = new zi(d, n, n);
      ((t.wrapS = t.wrapT = x_), (t.magFilter = 1006), (t.minFilter = 1008), (t.generateMipmaps = !0), (t.anisotropy = 8), t.repeat.set(1 / per, 1 / per), c && (t.colorSpace = ct), (t.needsUpdate = !0));
      return t;
    };
    return [mk(A, 1), mk(N, 0)];
  }
  const x_ = 1000;
  let set = (o, v, r, h) => ((o[0] = o[1] = o[2] = v), (o[3] = r), (o[4] = h));
  const TX = {
    wall: () =>
      gen(512, 1.6, (x, y, o) => {
        let N = NF,
          r = y >> 6,
          ox = x + (r & 1) * 64,
          c = (ox >> 7) & 3,
          ex = Math.min(ox & 127, 127 - (ox & 127)),
          ey = Math.min(y & 63, 63 - (y & 63)),
          wob = (N.h(x, y) - 0.5) * 2.4,
          e = Math.min(ex, ey) + wob,
          j = clamp(1 - e / 2.6, 0, 1),
          n = N.f(x + 77, y),
          pit = clamp((N.h(x + 90, y) - 0.72) * 9, 0, 1) * (1 - j),
          v = 0.93 + (N.w(c * 31 + 5, r * 17 + 3) - 0.5) * 0.07 + (n - 0.5) * 0.09 - j * 0.12 - pit * 0.09;
        set(o, v, 0.78 + n * 0.3 + j * 0.1, -j * j * 3.2 - pit * 0.9 + n * 1.1 + N.w(x, y) * 0.07);
      }),
    conc: () =>
      gen(512, 3, (x, y, o) => {
        let N = NF,
          a = N.f(x, y),
          b = N.h(x + 70, y),
          w = N.w(x, y),
          p = clamp((N.h(x + 11, y + 200) - 0.76) * 10, 0, 1),
          v = 0.8 + (a - 0.5) * 0.34 + (b - 0.5) * 0.12 + (w - 0.5) * 0.07 - p * 0.16;
        set(o, v, 0.72 + (a - 0.5) * 0.35 + p * 0.2, b * 0.9 - p * 1.6 + w * 0.12);
        ((o[0] *= 1.01), (o[2] *= 0.96));
      }),
    vct: () =>
      gen(512, 2.44, (x, y, o) => {
        let N = NF,
          i = x >> 6,
          j = y >> 6,
          e = Math.min(x & 63, 63 - (x & 63), y & 63, 63 - (y & 63)),
          h = N.w(i * 7 + 1, j * 13 + 2),
          s = i + j * 8,
          fl = (i + j) & 1 ? N.f(x * 5 + s * 40, y + s * 60) : N.f(x + s * 40, y * 5 + s * 60),
          k = clamp((fl - 0.56) * 7, 0, 1),
          k2 = clamp((0.42 - fl) * 7, 0, 1),
          v = ((i + j) & 1 ? 0.79 : 0.91) + (h - 0.5) * 0.09 - k * 0.1 + k2 * 0.05;
        e < 1 && (v *= 0.6);
        set(o, v, 0.62 + (N.f(x, y) - 0.5) * 0.4 + (e < 1 ? 0.3 : 0), (e < 1 ? -0.5 : 0) + N.f(x * 2, y * 2) * 0.25 + h * 0.12);
      }),
    rubf: () =>
      gen(512, 2, (x, y, o) => {
        let N = NF,
          w = N.w(x >> 1, y >> 1),
          e = Math.min(x & 255, 255 - (x & 255), y & 255, 255 - (y & 255)),
          v = 0.36 + (N.f(x, y) - 0.5) * 0.12 + (N.w(x, y) - 0.5) * 0.08;
        set(o, v, 0.94, N.h(x, y) * 1.6 + N.w(x, y) * 0.3 - (e < 2 ? 2.5 : 0));
        w > 0.965 ? ((o[0] = 0.42), (o[1] = 0.5), (o[2] = 0.62)) : w < 0.025 && (o[0] = o[1] = o[2] = 0.68);
        e < 2 && (o[0] = o[1] = o[2] = 0.13);
      }),
    act: () =>
      gen(512, 1.2, (x, y, o) => {
        let N = NF,
          e = Math.min(x & 255, 255 - (x & 255), y & 255, 255 - (y & 255)),
          p = clamp((N.f(x * 7, y * 3) - 0.63) * 11, 0, 1),
          q = N.w(x >> 1, y >> 1) > 0.95 ? 1 : 0,
          b = e < 5;
        b ? set(o, 0.9, 0.55, e < 1 ? -0.2 : 1.8) : set(o, 0.84 + (N.f(x, y) - 0.5) * 0.07 - p * 0.3 - q * 0.22 - (e < 9 ? 0.12 : 0), 0.95, -p * 2 - q * 1.2);
      }),
    asph: () =>
      gen(512, 1.5, (x, y, o) => {
        let N = NF,
          a = N.h(x, y),
          w = N.w(x >> 1, y >> 1),
          v = 0.52 + (w - 0.5) * 0.26 + (N.w(x, y) - 0.5) * 0.16 + (a - 0.5) * 0.12;
        set(o, v, 0.93, a * 1.6 + w * 1.5);
      }),
    wood: () =>
      gen(
        512,
        1,
        (x, y, o) => {
          let N = NF,
            p = y >> 7,
            g = N.f(x + p * 130, y * 9 + p * 77),
            r = N.f((x >> 1) + p * 200, y * 3 + p * 50),
            e = Math.min(y & 127, 127 - (y & 127)),
            v = 0.62 + (g - 0.5) * 0.5 + (r - 0.5) * 0.45 + (N.w(p, 9) - 0.5) * 0.14;
          e < 1 && (v *= 0.35);
          ((o[0] = v), (o[1] = v * 0.93), (o[2] = v * 0.84), (o[3] = 0.55 + (1 - g) * 0.4), (o[4] = g * 0.8 - (e < 1 ? 1 : 0)));
        },
      ),
    fabric: () =>
      gen(256, 0.12, (x, y, o) => {
        let N = NF,
          a = Math.abs(Math.sin((x * Math.PI) / 8)),
          b = Math.abs(Math.sin((y * Math.PI) / 8)),
          u = ((x >> 3) + (y >> 3)) & 1,
          h = u ? a : b;
        set(o, 0.62 + h * 0.3 + (N.w(x, y) - 0.5) * 0.14, 0.97, h * 0.35 + N.w(x, y) * 0.08);
      }),
    dia: () =>
      gen(256, 0.16, (x, y, o) => {
        let N = NF,
          i = (x >> 6) & 3,
          j = (y >> 6) & 3,
          px = (x & 63) - 32,
          py = (y & 63) - 32,
          s = (i + j) & 1 ? 1 : -1,
          a = (px + s * py) * 0.707,
          b = (px - s * py) * 0.707,
          d = (a * a) / 620 + (b * b) / 42,
          h = clamp((1 - d) * 3, 0, 1);
        set(o, 0.62 + h * 0.3 + (N.f(x * 2, y * 2) - 0.5) * 0.25, 0.9 - h * 0.35, h * 1.6);
      }),
    steel: () =>
      gen(512, 0.8, (x, y, o) => {
        let N = NF,
          s = N.f(x >> 3, y * 6),
          c = clamp((N.f(x * 3, (y >> 2) + 88) - 0.6) * 8, 0, 1),
          a = N.f(x, y);
        set(o, 0.92 + (s - 0.5) * 0.09 + (a - 0.5) * 0.1, 0.7 + (s - 0.5) * 0.35 + (a - 0.5) * 0.7 + c * 0.12, s * 0.022);
      }),
    galv: () =>
      gen(256, 0.5, (x, y, o) => {
        let N = NF,
          a = N.f(x * 4, y * 4),
          q = Math.floor(a * 9) / 9;
        set(o, 0.68 + (N.w(q * 90, 4) - 0.5) * 0.24 + (N.f(x, y) - 0.5) * 0.14, 0.8 + (q - 0.5) * 0.5, a * 0.1);
      }),
  };
  /* ---------- materials ---------- */
  const NOISE = `
  varying vec3 vT; varying vec4 vB; varying vec3 vJW; varying vec3 vJN; varying vec3 vJD;
  uniform float uLock, uNightL; uniform vec3 uSkyC;
  float jh(vec2 p){ p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.12); return fract(p.x * p.y); }
  float jn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(jh(i), jh(i + vec2(1, 0)), f.x), mix(jh(i + vec2(0, 1)), jh(i + vec2(1, 1)), f.x), f.y); }
  float jline(float x, float w, float a){ a += 1e-5; return 1.0 - smoothstep(w, w + a * 1.5, abs(x)); }
  `;
  const LOOK = {
    wall: `
      float yl = (vJW.y > 3.6 && vJW.z > -16.02 && vJW.z < 16.02 && abs(vJW.x) > 13.0) ? vJW.y - 3.6 : vJW.y;
      float hu = abs(vJN.x) > 0.5 ? vJW.z : vJW.x;
      vec2 wp = vec2(hu, vJW.y);
      float n1 = jn(wp * 1.3 + 3.0), n2 = jn(wp * 5.1), n3 = jn(wp * 17.0);
      diffuseColor.rgb *= 0.93 + 0.12 * n1;
      // roller-paint sheen differences and touch-up patches that never quite match
      vec2 pc = floor(wp * vec2(0.37, 0.61) + 0.31 * floor(vJW.y)); vec2 pf = fract(wp * vec2(0.37, 0.61) + 0.31 * floor(vJW.y));
      float patchy = step(0.86, jh(pc + 4.0)) * smoothstep(0.08, 0.1, pf.x + 0.03 * n2) * smoothstep(0.62, 0.58, pf.x + 0.03 * n2) * smoothstep(0.2, 0.22, pf.y + 0.03 * n2) * smoothstep(0.8, 0.77, pf.y + 0.03 * n2);
      diffuseColor.rgb *= 1.0 + 0.07 * patchy;
      // scuffs: short sideways rubs at hip and boot height
      float sc = smoothstep(0.68, 0.9, jn(vec2(hu * 2.3, vJW.y * 26.0))) * smoothstep(0.45, 0.7, jn(wp * vec2(1.1, 2.0) + 9.0));
      sc *= smoothstep(1.35, 0.9, yl) * (0.35 + 0.65 * smoothstep(0.55, 0.1, yl));
      diffuseColor.rgb *= 1.0 - 0.5 * sc;
      // chips down to bare block, mostly low
      float ch = smoothstep(0.80, 0.83, n3 * 0.45 + n2 * 0.35 + jn(wp * 41.0) * 0.2 + 0.12 * smoothstep(0.9, 0.0, yl));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.33, 0.31) * (0.7 + 0.5 * n3), ch);
      // dirt rises from the floor, dust and leaks come from the top
      float gr = exp(-yl * 4.2) * (0.35 + 0.65 * n1) + 0.35 * exp(-yl * 1.3) * smoothstep(0.45, 0.8, n1);
      float dr = smoothstep(0.62, 0.95, jn(vec2(hu * 7.0, vJW.y * 0.35 + 2.0))) * smoothstep(0.52, 0.8, jn(vec2(hu * 0.7, 5.0))) * smoothstep(1.0, 3.4, yl);
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.46, 0.41, 0.34), clamp(gr, 0.0, 0.85));
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.53, 0.4), dr * 0.55);
      jr = mix(jr * mix(0.44, 0.62, n1), 0.95, clamp(ch + sc * 0.5 + gr * 0.6, 0.0, 1.0));`,
    floor: `
      vec2 fp = vJW.xz;
      float n1 = jn(fp * 0.42 + 3.0), n2 = jn(fp * 1.9), n3 = jn(fp * 9.0);
      diffuseColor.rgb *= 0.35 + texture2D(map, vMapUv.yx * 0.23 + 0.41).r * 0.8;
      diffuseColor.rgb *= 0.82 + 0.3 * n1;
      float st = smoothstep(0.7, 0.82, n2 * 0.6 + n1 * 0.4) ;
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.66, 0.61, 0.54), st * 0.55);
      // saw-cut joints with a dirty shoulder
      vec2 jt = (fract(fp / 3.0 + 0.5) - 0.5) * 3.0;
      float jx = abs(jt.x) < abs(jt.y) ? jt.x : jt.y;
      vec2 fw = max(fwidth(fp), vec2(1e-4)); float js = max(jline(jt.x, 0.003, fw.x) * min(1.0, 0.03 / fw.x), jline(jt.y, 0.003, fw.y) * min(1.0, 0.03 / fw.y));
      diffuseColor.rgb *= 1.0 - 0.55 * js; diffuseColor.rgb *= 1.0 - 0.16 * exp(-abs(jx) * 22.0) * (0.4 + n3);
      // hairline cracks
      float ck = abs(jn(fp * 0.8 + n3 * 0.13) - 0.5);
      diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(0.004, 0.0, ck) * smoothstep(0.5, 0.75, n1);
      // sealer worn dull where people walk
      jr = clamp(jr * mix(0.72, 1.12, smoothstep(0.35, 0.75, n1)) + st * 0.1 + js * 0.3, 0.46, 0.98);`,
    vct: `
      vec2 fp = vJW.xz;
      float n1 = jn(fp * 0.5 + 3.0), n2 = jn(fp * 2.3), n3 = jn(fp * vec2(26.0, 3.0));
      diffuseColor.rgb *= 0.84 + 0.24 * n1;
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.7, 0.64, 0.53), smoothstep(0.6, 0.85, n2 * 0.5 + n1 * 0.5) * 0.6);
      float hm = smoothstep(0.8, 0.95, n3) * smoothstep(0.55, 0.8, jn(fp * 0.9 + 7.0));
      diffuseColor.rgb *= 1.0 - 0.4 * hm;
      jr = clamp(jr * mix(0.75, 1.25, n1) + 0.08 * n2, 0.44, 0.95);`,
    ceil: `
      vec2 fp = vJW.xz; float n1 = jn(fp * 0.6), n2 = jn(fp * 3.1);
      diffuseColor.rgb *= 0.86 + 0.2 * n1;
      // tide-marked leak stains
      float lk = jn(fp * 0.55 + 21.0) + 0.12 * n2; float rg = smoothstep(0.80, 0.84, lk);
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.88, 0.8, 0.68), rg * (0.3 + 0.7 * smoothstep(0.9, 0.82, lk)));
      jr = 0.95;`,
    asph: `
      vec2 fp = vJW.xz; float n1 = jn(fp * 0.21 + 4.0), n2 = jn(fp * 1.3), n3 = jn(fp * 6.0);
      vec4 far4 = texture2D(map, vMapUv.yx * 0.31 + 0.37); diffuseColor.rgb *= 0.5 + far4.r * 0.95;
      diffuseColor.rgb *= 0.72 + 0.5 * n1; diffuseColor.rgb *= 0.9 + 0.2 * n2;
      float ck = abs(jn(fp * 0.33 + 0.12 * n2 + 0.03 * n3) - 0.5), c2 = abs(jn(fp * 0.9 + 0.1 * n3 + 31.0) - 0.5);
      float cr = max(smoothstep(0.0065, 0.002, ck), smoothstep(0.006, 0.0, c2) * smoothstep(0.55, 0.7, n1));
      // tar-sealed cracks: wide, smooth, almost black
      float tar = smoothstep(0.0095, 0.0075, ck + n3 * 0.003) * step(0.5, jn(fp * 0.07 + 2.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.024), max(cr * 0.75, tar * 0.9));
      float oil = smoothstep(0.76, 0.86, jn(fp * 0.6 + 11.0) * 0.8 + n3 * 0.2);
      diffuseColor.rgb *= 1.0 - 0.16 * oil;
      jr = max(jr, 0.86);`,
    paint: `
      vec3 q = vJW * 1.0; vec2 pp = abs(vJN.y) > 0.6 ? q.xz : vec2(q.x + q.z, q.y);
      float n1 = jn(pp * 2.1), n2 = jn(pp * 13.0), n3 = jn(pp * 47.0);
      diffuseColor.rgb *= 0.88 + 0.2 * n1; diffuseColor.rgb *= 0.95 + 0.1 * n2;
      float ed = clamp(fwidth(vJN.x) + fwidth(vJN.y) + fwidth(vJN.z), 0.0, 1.0) * 1.4;
      float cp = smoothstep(0.79, 0.83, n2 * 0.55 + n3 * 0.3 + n1 * 0.15 + 0.05 * step(0.06, ed));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.18, 0.16) * (0.6 + 0.6 * n3), cp * 0.85);
      diffuseColor.rgb *= 1.0 - 0.35 * exp(-max(0.0, vJW.y > 3.6 && abs(vJW.z) < 16.0 && abs(vJW.x) > 13.0 ? vJW.y - 3.6 : vJW.y) * 7.0);
      jr = mix(0.42 + 0.2 * n1, 0.75, cp);`,
    plastic: `
      vec2 pp = abs(vJN.y) > 0.6 ? vJW.xz : vec2(vJW.x + vJW.z, vJW.y);
      float n1 = jn(pp * 3.0), n2 = jn(pp * 29.0);
      diffuseColor.rgb *= 0.9 + 0.12 * n1 + 0.05 * n2; jr = 0.56 + 0.24 * n1;`,
    fabric: `
      float n1 = jn((vJW.xz + vJW.y) * 4.0); diffuseColor.rgb *= 0.84 + 0.26 * n1; jr = 0.96;`,
    metal: `
      vec2 pp = abs(vJN.y) > 0.6 ? vJW.xz : vec2(vJW.x + vJW.z, vJW.y);
      float n1 = jn(pp * 2.7), n2 = jn(pp * 11.0);
      diffuseColor.rgb *= 0.9 + 0.14 * n1; jr = clamp(jr * (0.62 + 0.4 * n1) + 0.12 * smoothstep(0.55, 0.8, n2), 0.24, 0.9);`,
    wood: `
      float n1 = jn((vJW.xz + vJW.y) * 1.7); diffuseColor.rgb *= 0.85 + 0.25 * n1; jr = clamp(jr, 0.42, 0.9);`,
    none: ``,
  };
  function hook(m, look, key) {
    m.userData.__rm = !0;
    m.customProgramCacheKey = () => `z6jail_` + key;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uLock: U.uLock, uSkyC: U.uSkyC, uNightL: U.uNightL });
      s.vertexShader =
        `attribute vec3 aT; attribute vec4 aB; attribute vec3 aD; varying vec3 vT; varying vec4 vB; varying vec3 vJW; varying vec3 vJN; varying vec3 vJD;\n` +
        s.vertexShader.replace(`#include <worldpos_vertex>`, `#include <worldpos_vertex>\n vT = aT * aT; vB = aB; vJW = position; vJN = normal; vJD = aD;`);
      let ch = mc.lights_fragment_begin
        .replace(`#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )`, `#if 0`)
        .replace(`getDirectionalLightInfo( directionalLight, directLight );`, `getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= jOut * 1.5 * smoothstep(0.0, 0.08, dot(jGN, directLight.direction));`)
        .replace(`getSunLightInfo( sunLight, directLight );`, `getSunLightInfo( sunLight, directLight ); directLight.color *= jOut * 1.5 * smoothstep(0.0, 0.08, dot(jGN, directLight.direction));`);
      s.fragmentShader =
        NOISE +
        s.fragmentShader
          .replace(
            `#include <map_fragment>`,
            m.userData.alpha
              ? `#include <map_fragment>\n diffuseColor.rgb *= vT; float jr = 0.8;`
              : `#ifdef USE_MAP
              vec4 jt4 = texture2D(map, vMapUv); diffuseColor.rgb *= jt4.rgb * vT; float jr = jt4.a;
              #else
              diffuseColor.rgb *= vT; float jr = 1.0;
              #endif
              ${LOOK[look]}`,
          )
          .replace(`#include <roughnessmap_fragment>`, `float roughnessFactor = clamp(roughness * jr, 0.05, 1.0);`)
          .replace(
            `#include <lights_fragment_begin>`,
            `
          float jOut = step(0.02, vB.a); vec3 jGN = normalize((viewMatrix * vec4(normalize(vJN), 0.0)).xyz);
          vec3 jD = normalize(vJD + vec3(0.0, 1e-4, 0.0)), jDv = normalize((viewMatrix * vec4(jD, 0.0)).xyz);
          float jk = clamp(dot(normal, jDv) / max(dot(normalize(vJN), jD), 0.22), 0.0, 1.8);
          vec3 jL = vB.rgb * vB.rgb * 4.0 * 6.0;
          jL *= mix(vec3(1.0), vec3(1.0, 0.3, 0.24), uLock * 0.75);
          vec3 jE = jL * mix(1.0, jk, 0.8) * mix(1.0, uNightL * 0.75, jOut) + uSkyC * vB.a * (0.65 + 0.35 * normal.y * 0.0 + 0.35 * clamp(vJN.y, 0.0, 1.0));
          ${ch}
          { IncidentLight jl; jl.direction = jDv; jl.visible = true; jl.color = jL * mix(1.0, uNightL * 0.75, jOut);
            ReflectedLight q = ReflectedLight(vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0));
            RE_Direct(jl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, q);
            reflectedLight.directSpecular += q.directSpecular * ${m.metalness > 0.4 ? `1.0` : `0.9`}; }`,
          )
          .replace(
            `#include <lights_fragment_maps>`,
            `#include <lights_fragment_maps>
          irradiance = jE * PI; iblIrradiance = vec3(0.0);
          radiance *= clamp(dot(jE, vec3(0.33)) * 0.9, 0.0, 1.6);`,
          );
      if (m.userData.shade)
        s.fragmentShader = s.fragmentShader.replace(`#include <opaque_fragment>`, `gl_FragColor = vec4(vec3(0.0), texture2D(map, vMapUv).a * vT.r);`);
    };
    return m;
  }
  function materials() {
    if (mats) return mats;
    let T = {},
      tex = (k) => (T[k] ??= TX[k]()),
      M = (k, look, tx, r, me = 0, o = {}) => {
        let [a, n] = tx ? tex(tx) : [],
          { ns = 1, ...rest } = o,
          m = new H({ color: 0xffffff, roughness: r, metalness: me, ...(a ? { map: a, normalMap: n } : {}), envMapIntensity: 1, ...rest });
        n && m.normalScale.set(ns, ns);
        return hook(m, look, look + (tx ? 1 : 0) + (me > 0.5 ? 1 : 0));
      },
      cv = new Ta(acv);
    ((cv.colorSpace = ct), (cv.anisotropy = 8));
    // shadow strip: left half is a 9-patch blob, right half fades away from a wall
    let sn = 64,
      sd = new Uint8Array(sn * sn * 4);
    for (let y = 0; y < sn; y++)
      for (let x = 0; x < sn; x++) {
        let a,
          v = y / (sn - 1);
        if (x < 32) {
          let sm = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t)),
            u = x / 31;
          a = sm((0.5 - Math.abs(u - 0.5)) * 2.05) * sm((0.5 - Math.abs(v - 0.5)) * 2.05);
        } else a = Math.exp(-v * 5) - 0.0067;
        ((sd[(y * sn + x) * 4] = 0), (sd[(y * sn + x) * 4 + 3] = a * 255));
      }
    let st = new zi(sd, sn, sn);
    ((st.magFilter = st.minFilter = 1006), (st.needsUpdate = !0));
    // woven wire: transparent so it thins out instead of flickering in the distance
    let mn = 128,
      md = new Uint8Array(mn * mn * 4);
    for (let y = 0; y < mn; y++)
      for (let x = 0; x < mn; x++) {
        let a = Math.min((x + y) % 64, 64 - ((x + y) % 64)),
          b = Math.min((x - y + 128) % 64, 64 - ((x - y + 128) % 64)),
          d = Math.min(a, b),
          i = (y * mn + x) * 4;
        ((md[i] = md[i + 1] = md[i + 2] = 150 + (a < b ? 40 : 0)), (md[i + 3] = clamp((5 - d) * 90, 0, 255)));
      }
    let mt = new zi(md, mn, mn);
    ((mt.wrapS = mt.wrapT = x_), (mt.magFilter = 1006), (mt.minFilter = 1008), (mt.generateMipmaps = !0), (mt.anisotropy = 8), mt.repeat.set(9, 9), (mt.needsUpdate = !0));
    let em = new hi({ color: 0xffffff });
    ((em.customProgramCacheKey = () => `z6jail_em`),
      (em.onBeforeCompile = (s) => {
        s.uniforms.uLock = U.uLock;
        s.vertexShader = `attribute vec3 aT; varying vec3 vT;\n` + s.vertexShader.replace(`#include <begin_vertex>`, `#include <begin_vertex>\n vT = aT * aT;`);
        s.fragmentShader = `varying vec3 vT; uniform float uLock;\n` + s.fragmentShader.replace(`#include <map_fragment>`, `diffuseColor.rgb = vT * 2.1 * mix(vec3(1.0), vec3(1.0, 0.3, 0.22), uLock * 0.75);`);
      }));
    let glow = new hi({ map: cv });
    mats = {
      wall: M(`wall`, `wall`, `wall`, 1),
      conc: M(`conc`, `floor`, `conc`, 1, 0, { ns: 0.8 }),
      ceil: M(`ceil`, `ceil`, `conc`, 1),
      act: M(`act`, `ceil`, `act`, 1),
      vct: M(`vct`, `vct`, `vct`, 1, 0, { ns: 0.7 }),
      rubf: M(`rubf`, `none`, `rubf`, 1),
      asph: M(`asph`, `asph`, `asph`, 1),
      carpet: M(`carpet`, `fabric`, `fabric`, 1, 0, { ns: 1.5 }),
      paint: M(`paint`, `paint`, null, 1),
      plastic: M(`plastic`, `plastic`, null, 1),
      steel: M(`steel`, `metal`, `steel`, 0.6, 0.72),
      galv: M(`galv`, `metal`, `galv`, 0.8, 0.55),
      dia: M(`dia`, `metal`, `dia`, 0.85, 0.55),
      wood: M(`wood`, `wood`, `wood`, 1),
      fabric: M(`fabric`, `fabric`, `fabric`, 1),
      mirror: M(`mirror`, `none`, null, 0.1, 1),
      emis: em,
      screen: glow,
    };
    let D = new H({ map: cv, transparent: !0, depthWrite: !1, roughness: 1, polygonOffset: !0, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    ((D.userData.alpha = 1), (mats.decal = hook(D, `none`, `decal`)));
    let S = new H({ map: st, transparent: !0, depthWrite: !1, polygonOffset: !0, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    ((S.userData.alpha = S.userData.shade = 1), (mats.shade = hook(S, `none`, `shade`)));
    let W = new H({ map: mt, transparent: !0, depthWrite: !1, roughness: 0.6, metalness: 0.5, side: 2 });
    ((W.userData.alpha = 1), (mats.mesh = hook(W, `none`, `mesh`)));
    let G0 = new H({ color: 0xffffff, transparent: !0, opacity: 0.16, depthWrite: !1, roughness: 0.12, metalness: 0 });
    mats.glass = hook(G0, `none`, `glass`);
    ((mats.glass.userData.preserveOpticGlass = !0), (mats.gloss = mats.paint), (mats.rub = mats.dark = mats.paper = mats.plastic));
    return mats;
  }
  const ALIAS = { gloss: `paint`, rub: `plastic`, dark: `plastic`, paper: `plastic` };
  /* ---------- printed things ---------- */
  function art() {
    let wear = (q, w, h, n = 60, a = 0.16) => {
        for (let i = 0; i < n; i++) ((q.fillStyle = `rgba(${rnd() < 0.5 ? `20,16,12` : `235,230,215`},${rnd() * a})`), q.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 7, 1 + rnd() * 2));
      },
      txt = (q, s, x, y, px, c, al = `center`, f = `700`, ff = `Oswald, "Arial Narrow", Impact, sans-serif`, mw) => {
        ((q.font = `${f} ${px}px ${ff}`), (q.textAlign = al), (q.textBaseline = `middle`), (q.fillStyle = c), q.fillText(s, x, y, mw));
      },
      plate = (k, a, b, bg = `#26343a`, ac = `#d8b13a`) =>
        cell(k, 224, 64, (q, w, h) => {
          ((q.fillStyle = `#8a8d8c`), q.fillRect(0, 0, w, h), (q.fillStyle = bg), q.fillRect(2, 2, w - 4, h - 4), (q.fillStyle = ac), q.fillRect(2, 2, 10, h - 4));
          (txt(q, a, w / 2 + 6, b ? 25 : 33, 29, `#eceae0`, `center`, `700`, undefined, w - 32), b && txt(q, b, w / 2 + 6, 49, 12.5, `#b9bdb6`, `center`, `600`, `Arial, sans-serif`, w - 32));
          for (let [x, y] of [
            [18, 8],
            [w - 8, 8],
            [18, h - 8],
            [w - 8, h - 8],
          ])
            ((q.fillStyle = `#5c605f`), q.beginPath(), q.arc(x, y, 2.4, 0, 7), q.fill());
          wear(q, w, h);
        }),
      sten = (k, s, w, h, px, c) =>
        cell(k, w, h, (q) => {
          txt(q, s, w / 2, h / 2 + 2, px, c, `center`, `700`, undefined, w - 8);
          q.globalCompositeOperation = `destination-out`;
          for (let i = 0; i < w * 0.9; i++) ((q.fillStyle = `rgba(0,0,0,${rnd() * 0.75})`), q.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 5, 1 + rnd() * 3));
          // stencil bridges
          for (let x = 9; x < w; x += 23) ((q.fillStyle = `rgba(0,0,0,.8)`), q.fillRect(x, 0, 1.6, h));
        });
    for (let b of [`A`, `B`]) for (let f of [1, 2]) for (let n = 1; n < 6; n++) sten(`n${b}${f}${n}`, `${b}-${f}0${n}`, 92, 40, 36, `#e9e4d2`);
    (plate(`s_bail`, `PHONES & BAIL`, `CALLS ARE RECORDED · 15 MIN LIMIT`, `#22323c`, `#5ea9d6`),
      plate(`s_work`, `LAUNDRY DETAIL`, `SIGN IN WITH THE FLOOR OFFICER`, `#2c2c26`, `#d8b13a`),
      plate(`s_chow`, `CHOW WINDOW`, `ONE TRAY PER INMATE`, `#24332a`, `#5fae66`),
      plate(`s_north`, `NORTH WING`, `GYM · WORKSHOP · LIBRARY · MEDICAL`),
      plate(`s_caf`, `CAFETERIA`, `REC ROOM THROUGH REAR DOOR`, `#24332a`, `#5fae66`),
      plate(`s_yard`, `THE YARD`, `COURT · TRACK · WEIGHTS`, `#22323c`, `#5ea9d6`),
      plate(`s_gym`, `WEIGHT ROOM`, `RACK YOUR PLATES`, `#3a2a22`, `#d07a34`),
      plate(`s_shop`, `WORKSHOP`, `EYE PROTECTION REQUIRED`),
      plate(`s_lib`, `LIBRARY`, `QUIET · TWO BOOKS EACH`, `#24332a`, `#5fae66`),
      plate(`s_med`, `INFIRMARY`, `SICK CALL 0800 – 1100`, `#213a3c`, `#62b9bd`),
      plate(`s_rec`, `REC ROOM`, `CARDS · POOL · PHONES`, `#2d2a3a`, `#8f7fc4`),
      plate(`s_jail`, `FULTON COUNTY JAIL`, `BLOCK A  ◄     ►  BLOCK B`, `#1f2a33`, `#b8433a`),
      plate(`s_store`, `COMMISSARY`, `ORDERS FILLED TUE & FRI`));
    (sten(`f_A`, `BLOCK A`, 300, 84, 78, `#dfa24a`), sten(`f_B`, `BLOCK B`, 300, 84, 78, `#7fb0cc`), sten(`f_line`, `STAY BEHIND LINE`, 300, 40, 34, `#e2c35a`), sten(`f_run`, `NO RUNNING`, 200, 40, 34, `#d9d4c2`));
    cell(`arrow`, 60, 60, (q) => {
      ((q.fillStyle = `#d9d4c2`), q.beginPath(), q.moveTo(30, 3), q.lineTo(54, 30), q.lineTo(38, 30), q.lineTo(38, 57), q.lineTo(22, 57), q.lineTo(22, 30), q.lineTo(6, 30), q.fill());
    });
    let poster = (k, bg, fn) =>
      cell(k, 124, 170, (q, w, h) => {
        ((q.fillStyle = bg), q.fillRect(0, 0, w, h), fn(q, w, h), wear(q, w, h, 40, 0.1));
        ((q.strokeStyle = `rgba(0,0,0,.16)`), (q.lineWidth = 1), q.beginPath(), q.moveTo(0, h / 2 + 1), q.lineTo(w, h / 2 - 1), q.moveTo(w / 2, 0), q.lineTo(w / 2 + 1, h), q.stroke());
        ((q.fillStyle = `rgba(235,225,180,.75)`), q.fillRect(w / 2 - 15, 0, 30, 8));
      });
    (poster(`p1`, `#d8d2bd`, (q, w) => {
      ((q.fillStyle = `#7d2c24`), q.fillRect(0, 10, w, 34), txt(q, `HOUSE RULES`, w / 2, 28, 21, `#efe9d8`));
      [`1. Stand for count`, `2. No contraband`, `3. Keep hands visible`, `4. Beds made by 0700`, `5. No loitering on stairs`, `6. Respect the officers`, `7. One tray per meal`].forEach((s, i) =>
        txt(q, s, 9, 58 + i * 15, 10.5, `#2b2925`, `left`, `600`, `Arial, sans-serif`, w - 16),
      );
    }),
      poster(`p2`, `#21475a`, (q, w) => {
        (txt(q, `YOUR GED`, w / 2, 26, 26, `#f0e7c8`), txt(q, `STARTS HERE`, w / 2, 48, 17, `#e0b04a`));
        for (let i = 0; i < 5; i++) ((q.fillStyle = [`#a83a2c`, `#d9b04c`, `#4d8a5c`, `#cfc7b2`, `#b8652c`][i]), q.fillRect(28 + (i % 2) * 5, 128 - i * 13, 68 - i * 5, 11));
        txt(q, `Library · Mon Wed Fri`, w / 2, 154, 10, `#d8e2e4`, `center`, `600`, `Arial, sans-serif`);
      }),
      poster(`p3`, `#c9a23c`, (q, w) => {
        (txt(q, `REPORT IT`, w / 2, 28, 27, `#1c1b18`), (q.fillStyle = `#1c1b18`), q.beginPath(), q.arc(w / 2, 86, 30, 0, 7), q.fill());
        (txt(q, `!`, w / 2, 88, 48, `#c9a23c`), txt(q, `Tip line: dial 9 from any phone`, w / 2, 138, 9, `#1c1b18`, `center`, `700`, `Arial, sans-serif`, w - 10));
      }),
      poster(`p4`, `#dfe2de`, (q, w) => {
        ((q.fillStyle = `#2c7f86`), q.fillRect(0, 10, w, 28), txt(q, `WASH YOUR HANDS`, w / 2, 25, 15, `#f3f5f0`));
        for (let i = 0; i < 6; i++) {
          let x = 22 + (i % 2) * 58,
            y = 48 + Math.floor(i / 2) * 36;
          ((q.strokeStyle = `#2c7f86`), (q.lineWidth = 2), q.strokeRect(x - 14, y, 50, 30), (q.fillStyle = `#d2a786`), q.beginPath(), q.ellipse(x + 4, y + 16, 9, 6, 0.4, 0, 7), q.ellipse(x + 18, y + 15, 9, 6, -0.4, 0, 7), q.fill());
        }
      }),
      poster(`p5`, `#ece6d2`, (q, w) => {
        ((q.strokeStyle = `#3465a8`), (q.lineWidth = 2.5), q.strokeRect(38, 80, 48, 44), q.beginPath(), q.moveTo(32, 82), q.lineTo(62, 52), q.lineTo(92, 82), q.stroke());
        ((q.fillStyle = `#e0a21c`), q.beginPath(), q.arc(100, 30, 13, 0, 7), q.fill());
        for (let i = 0; i < 3; i++) ((q.strokeStyle = [`#a8342c`, `#2c7a3c`, `#7a3c94`][i]), q.beginPath(), q.arc(18 + i * 14, 112, 5, 0, 7), q.moveTo(18 + i * 14, 117), q.lineTo(18 + i * 14, 134), q.stroke());
        txt(q, `COME HOME SOON`, w / 2, 152, 13, `#a8342c`, `center`, `700`, `"Comic Sans MS", cursive`, w - 10);
      }),
      poster(`p6`, `#7c2f2a`, (q, w, h) => {
        let g = q.createLinearGradient(0, 0, 0, h);
        (g.addColorStop(0, `#d8823a`), g.addColorStop(1, `#451c2c`), (q.fillStyle = g), q.fillRect(0, 0, w, h), (q.fillStyle = `#1b1220`));
        for (let i = 0; i < 9; i++) q.fillRect(i * 14, 92 - ((i * 37) % 44), 13, 90);
        (txt(q, `SOUTHSIDE`, w / 2, 30, 23, `#f2e2c0`), txt(q, `SOUND SYSTEM`, w / 2, 48, 13, `#f2e2c0`));
      }));
    let sheet = (k, hd) =>
      cell(k, 72, 94, (q, w, h) => {
        ((q.fillStyle = `#dcd8c9`), q.fillRect(0, 0, w, h), txt(q, hd, w / 2, 10, 9, `#2a2a28`, `center`, `700`, `Arial, sans-serif`));
        for (let i = 0; i < 15; i++) ((q.fillStyle = `rgba(40,40,44,.55)`), q.fillRect(6, 19 + i * 4.8, 30 + rnd() * 30, 1.6));
        ((q.fillStyle = `#a32d25`), q.beginPath(), q.arc(w / 2, 3, 2.4, 0, 7), q.fill());
      });
    (sheet(`n1`, `NOTICE`), sheet(`n2`, `VISITATION`), sheet(`n3`, `MENU`), sheet(`n4`, `DUTY ROSTER`));
    for (let i = 0; i < 4; i++)
      cell(`ph` + i, 42, 32, (q, w, h) => {
        ((q.fillStyle = `#e8e4d8`), q.fillRect(0, 0, w, h), (q.fillStyle = [`#6b8aa0`, `#8fa06a`, `#b08a5c`, `#7a6a8c`][i]), q.fillRect(2, 2, w - 4, h - 4));
        for (let k = 0; k < 1 + (i % 3); k++) ((q.fillStyle = [`#5a3a28`, `#7c5238`, `#3e281c`][k]), q.beginPath(), q.arc(13 + k * 9, 13 + (k & 1) * 2, 4.4, 0, 7), q.fill(), (q.fillStyle = [`#b8b0a0`, `#8a2c2c`, `#2c4a7a`][k]), q.fillRect(8 + k * 9, 18, 10, 14));
      });
    cell(`tally`, 120, 60, (q) => {
      q.strokeStyle = `rgba(215,210,195,.62)`;
      q.lineWidth = 1.4;
      for (let r = 0; r < 3; r++)
        for (let g = 0; g < 5 - r; g++) {
          for (let i = 0; i < 4; i++) (q.beginPath(), q.moveTo(6 + g * 23 + i * 4 + rnd(), 5 + r * 19), q.lineTo(5 + g * 23 + i * 4 + rnd() * 2, 19 + r * 19), q.stroke());
          (q.beginPath(), q.moveTo(3 + g * 23, 17 + r * 19), q.lineTo(21 + g * 23, 6 + r * 19), q.stroke());
        }
    });
    for (let i = 0; i < 3; i++)
      cell(`st` + i, 120, 120, (q, w) => {
        for (let k = 0; k < 34; k++) {
          let a = rnd() * 6.3,
            d = rnd() * rnd() * 40,
            r = 4 + rnd() * 17,
            x = w / 2 + Math.cos(a) * d,
            y = w / 2 + Math.sin(a) * d,
            g = q.createRadialGradient(x, y, 0, x, y, r);
          (g.addColorStop(0, `rgba(${[`46,40,32`, `64,46,30`, `44,45,46`][i]},.028)`), g.addColorStop(0.8, `rgba(${[`46,40,32`, `64,46,30`, `44,45,46`][i]},.02)`), g.addColorStop(1, `rgba(0,0,0,0)`));
          ((q.fillStyle = g), q.beginPath(), q.arc(x, y, r, 0, 7), q.fill());
        }
      });
    for (let i = 0; i < 4; i++)
      cell(`mon` + i, 120, 80, (q, w, h) => {
        let g = q.createLinearGradient(0, 0, 0, h);
        (g.addColorStop(0, `#39443f`), g.addColorStop(1, `#6f7a72`), (q.fillStyle = g), q.fillRect(0, 0, w, h));
        q.fillStyle = `#1d2422`;
        if (i === 0) for (let k = 0; k < 9; k++) q.fillRect(6 + k * 13, 14, 1.6, 50);
        if (i === 1) (q.fillRect(0, 0, 30, h), q.fillRect(90, 0, 30, h), (q.fillStyle = `#9aa69c`), q.fillRect(44, 20, 32, 30));
        if (i === 2) for (let k = 0; k < 4; k++) q.fillRect(12 + k * 26, 38 + (k & 1) * 12, 20, 8);
        if (i === 3) (q.fillRect(0, 26, w, 3), q.fillRect(56, 8, 3, 40), (q.fillStyle = `#8a968c`), q.fillRect(0, 50, w, 30));
        ((q.fillStyle = `#cfe0d4`), (q.font = `600 8px monospace`), (q.textAlign = `left`), q.fillText(`CAM 0${i + 1}  REC`, 5, 10));
        for (let y = 0; y < h; y += 2) ((q.fillStyle = `rgba(0,0,0,.16)`), q.fillRect(0, y, w, 1));
      });
    cell(`tv`, 240, 134, (q, w, h) => {
      let g = q.createLinearGradient(0, 0, 0, h);
      (g.addColorStop(0, `#23415c`), g.addColorStop(0.5, `#3a5a6c`), (q.fillStyle = g), q.fillRect(0, 0, w, h), (q.fillStyle = `#a8743c`), q.fillRect(0, 62, w, 72));
      ((q.strokeStyle = `#e4dcc4`), (q.lineWidth = 1.6), q.beginPath(), q.moveTo(0, 72), q.lineTo(w, 72), q.moveTo(150, 72), q.lineTo(182, 118), q.moveTo(240, 86), q.lineTo(150, 86), q.stroke());
      for (let i = 0; i < 260; i++) ((q.fillStyle = [`#5a3a4a`, `#3a4a5a`, `#7a6a4a`, `#2a3038`][i & 3]), q.fillRect(rnd() * w, 18 + rnd() * 40, 3, 4));
      for (let i = 0; i < 8; i++) {
        let x = 24 + ((i * 53) % 190),
          y = 74 + ((i * 29) % 26);
        ((q.fillStyle = i & 1 ? `#d9d5c8` : `#8c2a2a`), q.fillRect(x, y, 6, 10), (q.fillStyle = `#4a2f20`), q.fillRect(x + 1, y - 5, 4, 5), q.fillRect(x, y + 10, 2, 8), q.fillRect(x + 4, y + 10, 2, 8));
      }
      ((q.fillStyle = `#11202e`), q.fillRect(0, 116, w, 18), txt(q, `4TH  2:14     WEST 88   EAST 85`, 8, 126, 12, `#e8e4d4`, `left`));
    });
    cell(`clock`, 72, 72, (q, w) => {
      ((q.fillStyle = `#1b1c1d`), q.beginPath(), q.arc(36, 36, 35.5, 0, 7), q.fill(), (q.fillStyle = `#e6e3d8`), q.beginPath(), q.arc(36, 36, 31, 0, 7), q.fill(), (q.strokeStyle = `#1b1c1d`));
      for (let i = 0; i < 12; i++) ((q.lineWidth = i % 3 ? 1.5 : 3), q.beginPath(), q.moveTo(36 + Math.cos(i * 0.5236) * 25, 36 + Math.sin(i * 0.5236) * 25), q.lineTo(36 + Math.cos(i * 0.5236) * 29, 36 + Math.sin(i * 0.5236) * 29), q.stroke());
      ((q.lineWidth = 3), q.beginPath(), q.moveTo(36, 36), q.lineTo(26, 24), q.stroke(), (q.lineWidth = 2), q.beginPath(), q.moveTo(36, 36), q.lineTo(56, 30), q.stroke());
    });
    cell(`caut`, 128, 16, (q, w, h) => {
      ((q.fillStyle = `#c99a1e`), q.fillRect(0, 0, w, h), (q.fillStyle = `#1c1b19`));
      for (let i = -1; i < 9; i++) (q.beginPath(), q.moveTo(i * 16, h), q.lineTo(i * 16 + 8, h), q.lineTo(i * 16 + 16, 0), q.lineTo(i * 16 + 8, 0), q.fill());
      wear(q, w, h, 50, 0.4);
    });
    cell(`bb`, 180, 104, (q, w, h) => {
      ((q.fillStyle = `#cfccc0`), q.fillRect(0, 0, w, h), (q.strokeStyle = `#a03a26`), (q.lineWidth = 5), q.strokeRect(4, 4, w - 8, h - 8), q.strokeRect(w / 2 - 28, 46, 56, 42), wear(q, w, h, 260, 0.3));
      for (let i = 0; i < 12; i++) ((q.fillStyle = `rgba(110,62,30,.16)`), q.fillRect(rnd() * w, 0, 2 + rnd() * 3, 30 + rnd() * 70));
    });
    cell(`keep`, 110, 80, (q, w, h) => {
      ((q.fillStyle = `#d5d2c6`), q.fillRect(0, 0, w, h), (q.fillStyle = `#8f241c`), q.fillRect(3, 3, w - 6, 24), txt(q, `WARNING`, w / 2, 16, 19, `#efe9dc`));
      (txt(q, `ARMED TOWER`, w / 2, 40, 14, `#1e1d1b`), txt(q, `STAY 10 FT`, w / 2, 55, 13, `#1e1d1b`), txt(q, `FROM FENCE`, w / 2, 69, 13, `#1e1d1b`), wear(q, w, h, 70, 0.25));
    });
    cell(`plateGA`, 60, 30, (q, w, h) => {
      ((q.fillStyle = `#d9d9d0`), q.fillRect(0, 0, w, h), txt(q, `GEORGIA`, w / 2, 6, 7, `#7a2c24`), txt(q, `Z6R 4108`, w / 2, 18, 14, `#23314e`));
    });
    cell(`wash`, 60, 10, (q, w, h) => {
      ((q.fillStyle = `#30363a`), q.fillRect(0, 0, w, h), (q.fillStyle = `#7fd0a0`), q.fillRect(38, 3, 12, 4), (q.fillStyle = `#b8bcbc`));
      for (let i = 0; i < 4; i++) q.fillRect(6 + i * 7, 3, 4, 4);
    });
  }
  /* ---------- one cell ---------- */
  function cellRoom(o, u, v, b, n) {
    // o side, u centre z, v floor height
    let W = o * 22,
      F0 = o * 17,
      ry = o < 0 ? Math.PI / 2 : -Math.PI / 2,
      T = W - o * 1.15,
      E = u - 1.55,
      bt = 0x78838a,
      k = n + (v ? 5 : 0) + (o > 0 ? 10 : 0);
    // bunk: tube posts, pressed pan with a lip, ladder, thin mattress
    for (let a of [-0.55, 0.55]) for (let c of [-0.92, 0.92]) (bx(`paint`, T + a, v + 0.95, E + c, 0.05, 1.9, 0.05, bt, { b: 0.012 }), bx(`paint`, T + a, v + 0.006, E + c, 0.11, 0.012, 0.11, bt));
    for (let y of [0.42, 1.42]) {
      bx(`paint`, T, v + y, E, 1.06, 0.02, 1.8, bt);
      for (let a of [-0.55, 0.55]) bx(`paint`, T + a, v + y + 0.015, E, 0.04, 0.09, 1.82, bt, { b: 0.01 });
      for (let c of [-0.92, 0.92]) bx(`paint`, T, v + y + 0.015, E + c, 1.08, 0.09, 0.04, bt, { b: 0.01 });
      let made = (k * 7 + (y > 1 ? 3 : 0)) % 3,
        mt = 0x51677a,
        bl = [0x6e6a60, 0x7a6d58, 0x5f6770][(k + (y > 1 ? 1 : 0)) % 3];
      puff(`fabric`, T, v + y + 0.075, E, 1.0, 0.115, 1.78, mt, { e: 0.16 });
      puff(`fabric`, T + (made === 2 ? 0.06 : 0), v + y + 0.165, E - 0.68, 0.58, 0.12, 0.34, 0xcfcab9, { e: 0.4, ry: made * 0.12 });
      if (made === 0) (puff(`fabric`, T, v + y + 0.09, E + 0.22, 1.05, 0.1, 1.3, bl, { e: 0.14 }), cloth(`fabric`, T, v + y + 0.13, E + 0.24, 1.0, 1.24, 0.022, bl, { fold: 0.8, f: 5, n: 14 }), puff(`fabric`, T, v + y + 0.135, E - 0.36, 1.05, 0.07, 0.2, 0xc4bfae, { e: 0.2 }));
      else if (made === 1)
        for (let j = 0; j < 3; j++) puff(`fabric`, T, v + y + 0.15 + j * 0.055, E + 0.62, 0.5, 0.07, 0.36, j === 1 ? 0xc4bfae : bl, { e: 0.2, ry: j * 0.04 });
      else
        cloth(`fabric`, T - o * 0.03, v + y + 0.115, E + 0.3, 0.98, 1.1, 0.17, bl, { ry: 0.14 - (k % 4) * 0.08, n: 16, fold: 0.6 });
    }
    for (let a of [0.12, 0.46]) rod(`paint`, [T - o * a, v + 0.02, E + 0.975], [T - o * a, v + 1.75, E + 0.975], 0.013, bt, 6);
    for (let j = 0; j < 5; j++) rod(`paint`, [T - o * 0.12, v + 0.3 + j * 0.28, E + 0.975], [T - o * 0.46, v + 0.3 + j * 0.28, E + 0.975], 0.011, bt, 6);
    (shade(`r`, T, v, E, 1.0, 1.75, 0, 0.8), ocb(T - 0.55, T + 0.55, v + 0.4, v + 0.52, E - 0.9, E + 0.9), ocb(T - 0.55, T + 0.55, v + 1.4, v + 1.52, E - 0.9, E + 0.9));
    // a pair of slides and a property bag shoved underneath
    for (let s of [0, 1]) puff(`plastic`, T - o * 0.5, v + 0.025, E + 0.2 + s * 0.13 + (k % 3) * 0.1, 0.25, 0.05, 0.1, 0xb8572a, { e: 0.6 });
    k % 2 && puff(`fabric`, T, v + 0.16, E - 0.5, 0.5, 0.3, 0.4, 0x8a8674, { e: 0.6 });
    // stainless combination unit against the back wall
    let D = W - o * 0.62,
      O = u + 1.95;
    (bx(`steel`, D + o * 0.26, v + 0.5, O, 0.68, 1.0, 0.62, 0xc3c8ca, { b: 0.03 }),
      bx(`steel`, D + o * 0.5, v + 1.12, O, 0.2, 0.26, 0.62, 0xc3c8ca, { b: 0.03 }),
      rev(
        `steel`,
        D + o * 0.2,
        v + 0.905,
        O,
        [
          [0.215, 0.1],
          [0.2, 0.108],
          [0.18, 0.1],
          [0.14, 0.104],
          [0.0001, 0.1],
        ],
        16,
        0x767c7f,
      ),
      cy(`dark`, D + o * 0.2, v + 1.011, O, 0.022, 0.022, 0.004, 0x101010, { seg: 10 }));
    for (let s of [-1, 1]) cy(`steel`, D + o * 0.39, v + 1.13, O + s * 0.1, 0.018, 0.018, 0.02, 0xdadfe0, { rz: Math.PI / 2, seg: 10 });
    pipe(`steel`, [
      [D + o * 0.4, v + 1.2, O],
      [D + o * 0.3, v + 1.19, O],
      [D + o * 0.27, v + 1.15, O],
    ], 0.011, 0xdadfe0);
    rev(
      `steel`,
      D - o * 0.27,
      v,
      O,
      [
        [0.135, 0],
        [0.125, 0.06],
        [0.13, 0.2],
        [0.19, 0.33],
        [0.205, 0.41],
        [0.195, 0.425],
        [0.165, 0.42],
        [0.14, 0.38],
        [0.09, 0.28],
        [0.0001, 0.25],
      ],
      18,
      0xd0d5d7,
      { sx: 1.25 },
    );
    (cy(`dark`, D - o * 0.27, v + 0.29, O, 0.11, 0.11, 0.004, 0x28363a, { seg: 14 }), shade(`r`, D + o * 0.05, v, O, 1.0, 0.6, 0, 0.75), ocb(D - 0.32, D + 0.6, v, v + 0.95, O - 0.3, O + 0.3));
    (bx(`mirror`, W - o * 0.012, v + 1.62, O, 0.012, 0.42, 0.32, 0xdfe4e6, { b: 0.004 }), cy(`paper`, W - o * 0.1, v + 0.72, O - 0.42, 0.055, 0.055, 0.1, 0xd9d6cb, { rx: Math.PI / 2, seg: 12 }));
    // desk, swing stool, shelf
    let dz = u + 0.42;
    (bx(`steel`, W - o * 0.25, v + 0.76, dz, 0.48, 0.03, 0.8, 0x9aa1a4, { b: 0.01 }),
      bx(`paint`, W - o * 0.05, v + 0.66, dz, 0.08, 0.18, 0.7, bt),
      rod(`paint`, [W - o * 0.03, v + 0.4, dz], [W - o * 0.42, v + 0.74, dz], 0.018, bt, 6),
      rod(`paint`, [W - o * 0.03, v + 0.38, dz + 0.1], [W - o * 0.62, v + 0.38, dz + 0.1], 0.024, bt, 8),
      cy(`steel`, W - o * 0.64, v + 0.45, dz + 0.1, 0.15, 0.16, 0.03, 0x9aa1a4, { seg: 16 }),
      cy(`paint`, W - o * 0.64, v + 0.41, dz + 0.1, 0.03, 0.03, 0.07, bt, { seg: 8 }));
    shade(`r`, W - o * 0.25, v, dz, 0.4, 0.7, 0, 0.4);
    bx(`steel`, W - o * 0.12, v + 1.52, dz, 0.24, 0.02, 0.8, 0x9aa1a4);
    let q = -0.34;
    for (let j = 0; j < 3 + (k % 5); j++) {
      let w = 0.02 + rnd() * 0.035,
        h = 0.17 + rnd() * 0.06;
      (bx(`plastic`, W - o * 0.11, v + 1.53 + h / 2, dz + q + w / 2, 0.14, h, w, pick([0x5e2a24, 0x2c3f55, 0x37492f, 0x7d6a38, 0x8f8670, 0x23262a]), { b: 0.003 }), (q += w + 0.002));
    }
    (cy(`plastic`, W - o * 0.12, v + 1.58, dz + 0.28, 0.035, 0.03, 0.09, pick([0xc9c4b2, 0x9a4a2a, 0x3c5a6a]), { seg: 10 }),
      book(W - o * 0.28, v + 0.776, dz - 0.18, pick([0x5e2a24, 0x2c3f55, 0x7d6a38]), 0.3),
      bx(`paper`, W - o * 0.3, v + 0.778, dz + 0.14, 0.2, 0.003, 0.28, 0xd6d1bf, { ry: 0.25 * (k % 3) - 0.2, b: 0 }));
    k % 3 === 0 && (bx(`plastic`, W - o * 0.14, v + 0.85, dz + 0.3, 0.09, 0.14, 0.2, 0x2a2c2f, { b: 0.012 }), cy(`dark`, W - o * 0.19, v + 0.85, dz + 0.26, 0.035, 0.035, 0.006, 0x101112, { rz: Math.PI / 2, seg: 10 }));
    // wall things
    dec([`p5`, `p6`, `p2`, `p1`, `p5`][k % 5], W - o * 0.008, v + 1.72, u - 0.12 - (k % 2) * 0.12, 0.36, 0.5, ry, { rz: (k % 3) - 1 });
    for (let j = 0; j < 3; j++) dec(`ph` + ((k + j) % 4), W - o * 0.008, v + 2.0 + (j % 2) * 0.13, dz - 0.25 + j * 0.2, 0.15, 0.11, ry, { rz: (rnd() - 0.5) * 14 });
    if (k % 2) dec(`tally`, W - o * 0.007, v + 1.1, u - 0.35, 0.5, 0.25, ry);
    (vent(W - o * 0.012, v + 2.75, O - 0.1, ry, 0.5, 0.3), outlet(W - o * 0.006, v + 1.0, dz + 0.52, ry));
    // wall-pack light over the desk
    (bx(`paint`, W - o * 0.05, v + 2.62, dz - 0.05, 0.1, 0.2, 0.78, 0xb5b8b4, { b: 0.02 }), bx(`emis`, W - o * 0.1, v + 2.61, dz - 0.05, 0.05, 0.14, 0.68, k % 7 === 3 ? 0x8f8672 : 0xfff3dc, { b: 0.02 }));
    lampAt(W - o * 0.3, v + 2.6, dz - 0.05, 0, 0.3, k % 7 === 3 ? 0.16 : 0.42, [1, 0.9, 0.74], 6.5, 0.45);
    // narrow security window, wired glass
    (bx(`paint`, W - o * 0.01, v + 2.05, E, 0.05, 0.9, 0.26, 0x8d908c, { b: 0.012 }), bx(`steel`, W - o * 0.03, v + 2.05, E, 0.02, 0.8, 0.16, 0x2b3740, { b: 0 }));
    for (let s of [-0.04, 0.04]) rod(`paint`, [W - o * 0.045, v + 1.64, E + s], [W - o * 0.045, v + 2.46, E + s], 0.008, 0x6d706c, 5);
    // jumpsuit and towel on hooks at the partition
    let pz = u + 2.87;
    if (n < 4) {
      let cx = o * 18.6;
      (bx(`steel`, cx, v + 1.72, pz, 0.5, 0.04, 0.02, 0x8f9598), k % 2 ? (puff(`fabric`, cx - 0.1, v + 1.28, pz - 0.05, 0.34, 0.85, 0.12, 0xb8511c, { e: 0.6 }), puff(`fabric`, cx + 0.16, v + 1.42, pz - 0.04, 0.17, 0.56, 0.06, 0xc8c3b2, { e: 0.5 })) : puff(`fabric`, cx, v + 1.4, pz - 0.04, 0.26, 0.6, 0.07, 0xb9b4a4, { e: 0.5 }));
    }
    // ---- front: real round bars, flat cross-bars, food slot, lock box, sliding door parked open
    let bar = 0x6d777b,
      P = 3.0,
      grid = (x, a, c, y0, y1) => {
        let m = Math.round((c - a) / 0.118);
        for (let i = 0; i <= m; i++) rod(`paint`, [x, v + y0, a + ((c - a) * i) / m], [x, v + y1, a + ((c - a) * i) / m], 0.0125, bar, 7);
        for (let y of [y0 + 0.02, 1.0, 2.05, y1 - 0.02]) bx(`paint`, x, v + y, (a + c) / 2, 0.016, 0.055, c - a + 0.04, bar, { b: 0.004 });
      };
    for (let s of [-1, 1]) {
      let a = u + s * 2 - 0.93,
        c = u + s * 2 + 0.93;
      grid(F0, a, c, 0.02, P);
      for (let e of [a, c]) bx(`paint`, F0, v + P / 2, e, 0.07, P, 0.07, bar, { b: 0.012 });
    }
    (bx(`paint`, F0, v + 3.18, u, 0.16, 0.36, 6, bar, { b: 0.015 }), bx(`steel`, F0 + o * 0.12, v + 3.02, u + 0.95, 0.05, 0.09, 4.1, 0x7e8588, { b: 0.01 }), bx(`steel`, F0 + o * 0.12, v + 0.008, u + 0.95, 0.06, 0.014, 4.0, 0x6e7477, { b: 0.004 }));
    grid(F0 + o * 0.12, u + 0.98, u + 2.92, 0.05, 2.95);
    for (let z0 of [u + 0.98, u + 2.92]) bx(`paint`, F0 + o * 0.12, v + 1.5, z0, 0.045, 2.92, 0.06, 0x59646a, { b: 0.01 });
    for (let z0 of [u + 1.4, u + 2.5]) (cy(`steel`, F0 + o * 0.12, v + 3.04, z0, 0.045, 0.045, 0.02, 0xa9afb1, { rz: Math.PI / 2, seg: 12 }), bx(`paint`, F0 + o * 0.12, v + 2.98, z0, 0.02, 0.1, 0.05, bar));
    // lock box + food slot
    (bx(`paint`, F0 - o * 0.01, v + 1.12, u + 1.13, 0.1, 0.34, 0.2, 0x3e474b, { b: 0.012 }),
      cy(`steel`, F0 - o * 0.065, v + 1.17, u + 1.13, 0.028, 0.028, 0.014, 0xc9ced0, { rz: Math.PI / 2, seg: 12 }),
      bx(`dark`, F0 - o * 0.074, v + 1.17, u + 1.13, 0.004, 0.026, 0.007, 0x050505, { b: 0 }));
    (bx(`paint`, F0, v + 1.03, u - 2, 0.05, 0.24, 0.52, 0x3e474b, { b: 0.01 }), bx(`dark`, F0 - o * 0.027, v + 1.04, u - 2, 0.004, 0.13, 0.4, 0x070707, { b: 0 }), bx(`steel`, F0 - o * 0.09, v + 0.965, u - 2, 0.14, 0.014, 0.42, 0x9aa1a4), rod(`steel`, [F0 - o * 0.03, v + 0.96, u - 2.2], [F0 - o * 0.03, v + 0.96, u - 1.8], 0.009, 0x8a9093, 6));
    dec(b, F0 - o * 0.083, v + 3.18, u, 0.62, 0.27, -ry);
    dec(`caut`, F0 - o * 0.083, v + 2.985 + 0.04, u, 2.0, 0.045, -ry);
    drain(F0 + o * 1.6, u + 0.6, v);
  }
  /* ---------- the cell house ---------- */
  function hall() {
    Zc = `hall`;
    let up = 0xd8d3c4,
      lo = 0x788b90,
      TOP = 8.35,
      st = 0x667074;
    floorP(`conc`, -22, 22, -16, 16, 0, 0xb9b6ad, 0.36);
    ceilP(`ceil`, -22, 22, -16, 16, TOP, 0xa9aaa4, 1.1);
    for (let s of [-1, 1]) {
      face(`x`, s * 16, -s, -22, 22, 0, TOP, up, lo, [
        [-9, 2.6],
        [9, 2.6],
      ]);
      face(`z`, s * 22, -s, -16, 16, 0, 3.38, up, lo);
      face(`z`, s * 22, -s, -16, 16, 3.6, TOP, up, lo);
      for (let x of [-9, 9]) doorFrame(`x`, s * 16.25, x, 2.6, 0.5, 0x3f4c52);
      occ.push([-22, 0, s * 16.2 - 0.1, 22, 0, s * 16.2 + 0.1, 0]);
    }
    // precast ribs carry the roof
    for (let i = 0; i < 11; i++) {
      let z0 = -15 + i * 3;
      (bx(`ceil`, 0, TOP - 0.2, z0, 44, 0.4, 0.24, 0xa3a49e, { b: 0.03 }), 0);
    }
    for (let o of [-1, 1]) {
      let bk = o < 0 ? `A` : `B`,
        ac = o < 0 ? 0xc98a35 : 0x6a9ebb;
      // tier slab with a steel channel edge
      (floorP(`conc`, o < 0 ? -22 : 13.2, o < 0 ? -13.2 : 22, -16, 16, 3.6, 0xaeaca4, 0.6), ceilP(`ceil`, o < 0 ? -22 : 13.2, o < 0 ? -13.2 : 22, -16, 16, 3.38, 0xb4b3aa, 0.7));
      for (let k = 0; k < 8; k++) (bx(`paint`, o * 13.19, 3.49, -14 + k * 4, 0.05, 0.3, 4, st, { b: 0.01 }), bx(`paint`, o * 13.15, 3.35, -14 + k * 4, 0.12, 0.03, 4, st), bx(`paint`, o * 13.15, 3.63, -14 + k * 4, 0.12, 0.03, 4, st));
      ocb(o < 0 ? -22 : 13.2, o < 0 ? -13.2 : 22, 3.38, 3.6, -16, 16, 1);
      for (let k = 0; k < 9; k++) bx(`ceil`, o * 17.6, 3.32, -14.4 + k * 3.6, 8.7, 0.13, 0.16, 0xa9a89f, { b: 0.02 });
      // lid over the upper cells
      (ceilP(`ceil`, o < 0 ? -22 : 16.9, o < 0 ? -16.9 : 22, -16, 16, 6.95, 0xb4b3aa, 0.8), bx(`paint`, o * 16.92, 7.05, 0, 0.06, 0.24, 32, st));
      pat(`ceil`, [o < 0 ? -22 : 16.9, 7.15, 16], [5.1, 0, 0], [0, 0, -32], 4, 20, 0x77776f);
      ocb(o < 0 ? -22 : 16.9, o < 0 ? -16.9 : 22, 6.95, 7.15, -16, 16, 1);
      // block partitions between cells
      for (let v of [0, 3.6])
        for (let z0 of [-9, -3, 3, 9]) {
          let a = o < 0 ? -22 : 17,
            c = o < 0 ? -17 : 22;
          for (let s of [-1, 1]) face(`x`, z0 + s * 0.12, s, a, c, v, v + 3.35, 0xc2beae, 0x7d8a86, [], { st: 0x4a5557, nobase: 1 });
          (bx(`paint`, o * 17, v + 1.67, z0, 0.1, 3.34, 0.27, st, { b: 0.015 }), ocb(a, c, v, v + 3.35, z0 - 0.12, z0 + 0.12));
        }
      for (let t of [0, 1]) for (let n = 0; n < 5; n++) cellRoom(o, -12 + n * 6, t * 3.6, `n${bk}${t + 1}${n + 1}`, n);
      // columns with base plates and a caution wrap
      for (let z0 of [-14, -7, 0, 7, 14]) {
        (bx(`paint`, o * 13.2, 1.69, z0, 0.22, 3.38, 0.22, 0x59656a, { b: 0.025 }), bx(`paint`, o * 13.2, 0.012, z0, 0.42, 0.024, 0.42, 0x59656a), bolts(o * 13.2, 0.03, z0, 0.33, 0.33), shade(`r`, o * 13.2, 0, z0, 0.24, 0.24, 0, 0.75));
        for (let r0 = 0; r0 < 4; r0++) dec(`caut`, o * 13.2 + Math.sin(r0 * 1.5708) * 0.1125, 1.15, z0 + Math.cos(r0 * 1.5708) * 0.1125, 0.19, 0.12, r0 * 1.5708);
        ocb(o * 13.2 - 0.11, o * 13.2 + 0.11, 0, 3.4, z0 - 0.11, z0 + 0.11);
      }
      // guard rails: pipe with wire infill and toe board
      for (let [a, c] of [
        [-15.8, -2.45],
        [2.45, 6.2],
        [9.4, 15.8],
      ]) {
        let n = Math.max(1, Math.round((c - a) / 1.6));
        for (let i = 0; i <= n; i++) {
          let z0 = a + ((c - a) * i) / n;
          (rod(`paint`, [o * 13.2, 3.6, z0], [o * 13.2, 4.68, z0], 0.024, st, 8), bx(`paint`, o * 13.2, 3.645, z0, 0.1, 0.012, 0.1, st));
        }
        (rod(`paint`, [o * 13.2, 4.68, a], [o * 13.2, 4.68, c], 0.026, st, 8), rod(`paint`, [o * 13.2, 4.16, a], [o * 13.2, 4.16, c], 0.018, st, 8), bx(`paint`, o * 13.2, 3.71, (a + c) / 2, 0.012, 0.12, c - a, ac));
        pat(`mesh`, [o * 13.2, 3.76, a], [0, 0, c - a], [0, 0.9, 0], 4, 1, 0x8a9294);
      }
      // stairs
      let x = o * 11.8;
      for (let e = 0; e < 14; e++) {
        let t = (e + 0.5) / 14,
          y = t * 3.6,
          z0 = 14.6 + (7.4 - 14.6) * t;
        (bx(`dia`, x, y - 0.02, z0, 2.44, 0.04, 0.3, 0xa4a9ab, { b: 0.008 }), bx(`paint`, x, y - 0.012, z0 + 0.145, 2.44, 0.034, 0.03, 0xb98c22, { b: 0.006 }), bx(`paint`, x, y - 0.07, z0 - 0.13, 2.4, 0.07, 0.02, st));
        ocb(x - 1.22, x + 1.22, y - 0.04, y, z0 - 0.2, z0 + 0.2);
      }
      let sl = Math.atan2(3.6, 7.2),
        L0 = Math.hypot(7.2, 3.6);
      for (let s of [-1, 1]) {
        let X = x + s * 1.25;
        bx(`paint`, X, 1.72, 11, 0.06, 0.28, L0 + 0.2, st, { rx: sl, b: 0.012 });
        for (let q of [0.98, 0.5]) rod(`paint`, [X, q + 0.05, 14.5], [X, 3.6 + q + 0.03, 7.4], q > 0.6 ? 0.025 : 0.017, st, 8);
        for (let i = 0; i < 6; i++) {
          let t = i / 5;
          rod(`paint`, [X, 0.05 + t * 3.5, 14.45 - t * 7], [X, 1.05 + t * 3.55, 14.45 - t * 7], 0.02, st, 7);
        }
      }
      (bx(`dia`, x, 3.58, 6.84, 2.6, 0.04, 1.28, 0x9ea3a5), bx(`paint`, x, 3.44, 6.84, 2.6, 0.24, 1.24, st, { b: 0.01 }), ocb(x - 1.3, x + 1.3, 3.4, 3.6, 6.2, 7.5));
      for (let z0 of [6.24]) {
        rod(`paint`, [x - o * 1.3, 4.68, z0], [x + o * 1.3, 4.68, z0], 0.025, st, 8);
        rod(`paint`, [x - o * 1.3, 4.16, z0], [x + o * 1.3, 4.16, z0], 0.018, st, 8);
        for (let i = 0; i < 3; i++) rod(`paint`, [x - 1.3 + i * 1.3, 3.6, z0], [x - 1.3 + i * 1.3, 4.68, z0], 0.022, st, 8);
      }
      for (let q of [4.68, 4.16]) rod(`paint`, [x - o * 1.3, q, 6.24], [x - o * 1.3, q, 7.45], 0.022, st, 8);
      for (let z0 of [6.3, 7.4]) bx(`paint`, x - o * 1.18, 1.7, z0, 0.12, 3.4, 0.12, 0x59656a, { b: 0.015 });
      shade(`r`, x, 0, 12.6, 2.2, 3.4, 0, 0.55);
      // day-room tables (seat offsets follow where inmates sit)
      let seat = { "-9.5": o > 0 ? [0.5] : [], "-2.5": o < 0 ? [0] : [], 4.5: o < 0 ? [-0.5] : [0] };
      for (let z0 of [-9.5, -2.5, 4.5]) {
        let X = o * 8.2,
          inner = spread(seat[z0], 0.95),
          outer = spread([], 0.95);
        mess(X, z0, 2.8, 1.3, `z`, o < 0 ? [outer, inner] : [inner, outer], 1.05);
        // cards, cups, a checker board stencilled in the steel
        if (z0 === -2.5) for (let i = 0; i < 9; i++) bx(`paper`, X - 0.2 + rnd() * 0.4, 0.774, z0 - 0.3 + rnd() * 0.6, 0.062, 0.002, 0.09, 0xddd8c8, { ry: rnd() * 3, b: 0 });
        else for (let i = 0; i < 18; i++) bx(`plastic`, X - 0.18 + (i % 6) * 0.07, 0.774, z0 + 0.6 + Math.floor(i / 6) * 0.14 + (i & 1) * 0.07, 0.07, 0.002, 0.07, 0x2a2b2c, { b: 0 });
        cy(`plastic`, X + 0.42, 0.82, z0 - 0.7, 0.035, 0.03, 0.09, 0xc9c4b2, { seg: 10 });
      }
      // painted lines and stencils
      for (let k = 0; k < 8; k++) bx(`paint`, o * 16.15, 0.003, -14 + k * 4, 0.09, 0.006, 4, 0xb8952e, { b: 0 });
      (decF(`f_${bk}`, o * 11.2, 0.008, -12.6, 5.0, 1.4, 0), decF(`f_line`, o * 15.75, 0.008, -2, 3.0, 0.4, (-o * Math.PI) / 2), decF(`arrow`, o * 9, 0.008, 13.2, 0.7, 0.7, Math.PI), decF(`arrow`, o * 9, 0.008, -13.4, 0.7, 0.7, 0));
      for (let s of [-1, 1]) dec(`f_${bk}`, o * 9 + (s < 0 ? 0 : 0), 6.2, s * -15.985, 5.6, 1.55, s < 0 ? Math.PI : 0);
      (dec(`s_north`, o * 9, 3.18, -15.97, 1.9, 0.54, 0), dec(o < 0 ? `s_caf` : `s_yard`, o * 9, 3.18, 15.97, 1.9, 0.54, Math.PI));
      dec(`s_work`, o * 5.4, 1.95, -15.975, 1.3, 0.37, 0);
      // overhead services
      duct(o * 6.2, o * 6.2, 7.45, -15.9, 15.9, 0.3);
      (sprinkler(o * 14.6, -15.9, o * 14.6, 15.9, 7.75), sprinkler(o * 8.2, -15.9, o * 8.2, 15.9, 7.8), sprinkler(o * 15, -15.9, o * 15, 15.9, 3.14, 4));
      for (let k = 0; k < 3; k++) rod(`paint`, [o * (20.2 + k * 0.12), 8.02, -15.9], [o * (20.2 + k * 0.12), 8.02, 15.9], k ? 0.02 : 0.045, k ? 0x9b9d98 : 0x6f7f86, 8);
      for (let z0 of [-11.2, -3.6, 4, 11.6]) strip(o * 9.8, 7.72, z0, 2.4, `z`, 2.6, [1, 0.97, 0.9], { hang: 8, R: 13, up: 0.12 });
      for (let z0 of [-12, -6, 0, 6, 12]) strip(o * 15.1, 3.26, z0, 1.25, `z`, 0.5, [1, 0.95, 0.84], { R: 7 });
      for (let z0 of [-10, 0, 10]) strip(o * 15.1, 7.8, z0, 1.6, `z`, 1.05, [1, 0.97, 0.9], { hang: 8, R: 9 });
      // laundry cart at the work station
      let cx = o * 5.4;
      for (let a of [-1, 1]) for (let c of [-1, 1]) (rod(`steel`, [cx + a * 0.62, 0.12, -13.6 + c * 0.37], [cx + a * 0.62, 0.86, -13.6 + c * 0.37], 0.016, 0xb8bdbf, 7), cy(`rub`, cx + a * 0.62, 0.055, -13.6 + c * 0.37, 0.055, 0.055, 0.035, 0x1a1b1c, { rx: Math.PI / 2, seg: 12 }));
      (bx(`fabric`, cx, 0.52, -13.6, 1.24, 0.64, 0.74, 0x7d8a90, { b: 0.05 }), bx(`steel`, cx, 0.86, -13.6, 1.34, 0.03, 0.84, 0xb8bdbf, { b: 0.012 }), bx(`dark`, cx, 0.868, -13.6, 1.2, 0.02, 0.7, 0x3b4144, { b: 0 }));
      (cloth(`fabric`, cx - 0.1, 0.84, -13.6, 1.0, 0.68, 0.3, 0xb8511c, { fold: 0.6, f: 9, n: 18 }), cloth(`fabric`, cx + 0.33, 0.85, -13.55, 0.5, 0.62, 0.3, 0xc9c4b4, { fold: 0.65, f: 11, n: 14, ry: 0.4 }), cloth(`fabric`, cx - 0.36, 0.88, -13.7, 0.42, 0.4, 0.3, 0xc9c4b4, { fold: 0.7, f: 12, n: 12, ry: 1 }));
      (shade(`r`, cx, 0, -13.6, 1.2, 0.7, 0, 0.75), ocb(cx - 0.62, cx + 0.62, 0.15, 0.86, -13.97, -13.23));
      // fountain, notice board, cameras
      let wx = o * 21.985;
      (bx(`dark`, o * 5.2, 1.7, 15.975, 1.3, 0.85, 0.03, 0x7a6244, { b: 0 }), bx(`paint`, o * 5.2, 2.14, 15.965, 1.4, 0.05, 0.05, 0x8d8f8a), bx(`paint`, o * 5.2, 1.26, 15.965, 1.4, 0.05, 0.05, 0x8d8f8a));
      [`n1`, `n2`, `n3`, `n4`].forEach((s, i) => dec(s, o * 5.2 - 0.42 + i * 0.28, 1.72 + (i & 1) * 0.08, 15.955, 0.23, 0.31, Math.PI, { rz: (i - 1.5) * 2 }));
      (cam(o * 12.2, 7.2, -15.95, -o * 0.6), dome(o * 15.1, 3.32, -9), dome(o * 15.1, 3.32, 9));
      conduit([
        [o * 12.6, 0.3, -15.97],
        [o * 12.6, 7.4, -15.97],
        [o * 12.2, 7.4, -15.97],
      ]);
      (bx(`paint`, o * 12.6, 1.35, -15.95, 0.3, 0.44, 0.1, 0x8d9290), bx(`paint`, o * 12.6, 1.35, -15.895, 0.26, 0.4, 0.01, 0x9ba09d), conduit([
        [o * 14.2, 0, 15.97],
        [o * 14.2, 3.3, 15.97],
      ], 0.02));
      for (let i = 0; i < 5; i++) decF(`st` + (i % 3), o * (5 + rnd() * 10), 0.0075, -14 + rnd() * 26, 0.7 + rnd() * 1.3, 0.7 + rnd() * 1.3, rnd() * 6);
      (drain(o * 11, -5.6), drain(o * 5.4, 1), outlet(o * 5, 0.4, -15.98, 0), outlet(o * 14, 0.4, -15.98, 0));
      wx;
      // walls of the officers' hall
      for (let [a, c] of [
        [-16, -3],
        [3, 8.2],
        [13, 16],
      ]) {
        for (let s of [-1, 1]) face(`z`, o * 3 + s * 0.14, s, a, c, 0, TOP, up, lo);
        for (let e of [a, c]) if (Math.abs(e) < 15.9) bx(`paint`, o * 3, 4.1, e, 0.32, 8.2, 0.06, 0x59656a, { b: 0.02 });
        ocb(o * 3 - 0.14, o * 3 + 0.14, 0, TOP, a, c);
      }
      for (let s of [-1, 1]) face(`z`, o * 3 + s * 0.17, s, 8.2, 13, 2.9, 8.3, up, up, [], { nobase: 1, nostripe: 1 });
      (bx(`paint`, o * 3, 2.88, 10.6, 0.4, 0.08, 4.8, 0x59656a, { b: 0.02 }), bx(`paint`, o * 3, 7.6, 0, 0.36, 1.5, 6.2, st, { b: 0.02 }), ocb(o * 3 - 0.17, o * 3 + 0.17, 2.9, 8.3, 8.2, 13), ocb(o * 3 - 0.17, o * 3 + 0.17, 6.85, 8.3, -3.1, 3.1));
      for (let k = 0; k < 5; k++) for (let y of [7.05, 8.1]) cy(`steel`, o * 3.19, y, -2.7 + k * 1.35, 0.02, 0.02, 0.02, 0x6d7376, { rz: Math.PI / 2, seg: 6 });
      dec(`f_run`, o * 3.146, 2.2, 5.4, 2, 0.4, o < 0 ? -Math.PI / 2 : Math.PI / 2);
      for (let k = 0; k < 2; k++) dec([`p1`, `p3`, `p4`, `p2`][k + (o > 0 ? 2 : 0)], o * 3.148, 1.78, -5 - k * 1.3, 0.62, 0.85, o < 0 ? -Math.PI / 2 : Math.PI / 2);
    }
    // bridge
    (floorP(`conc`, -13.2, 13.2, -2.4, 2.4, 3.6, 0xaeaca4, 0.6), ceilP(`ceil`, -13.2, 13.2, -2.4, 2.4, 3.38, 0xa9a89f, 0.7), ocb(-13.2, 13.2, 3.38, 3.6, -2.4, 2.4, 1));
    for (let s of [-1, 1]) {
      for (let k = 0; k < 4; k++) bx(`paint`, -9.9 + k * 6.6, 3.48, s * 2.4, 6.6, 0.32, 0.06, st, { b: 0.01 });
      for (let q of [4.68, 4.16]) rod(`paint`, [-13.2, q, s * 2.4], [13.2, q, s * 2.4], q > 4.5 ? 0.026 : 0.018, st, 8);
      for (let i = 0; i <= 16; i++) rod(`paint`, [-13.2 + i * 1.65, 3.6, s * 2.4], [-13.2 + i * 1.65, 4.68, s * 2.4], 0.022, st, 8);
      (pat(`mesh`, [-13.2, 3.76, s * 2.4], [26.4, 0, 0], [0, 0.9, 0], 8, 1, 0x8a9294), bx(`paint`, 0, 3.71, s * 2.4, 26.4, 0.12, 0.012, 0xb8952e));
    }
    for (let x of [-6, 0, 6]) strip(x, 3.27, 0, 1.25, `x`, 0.55, [1, 0.95, 0.84], { R: 7 });
    (strip(0, 7.72, -8.2, 2.4, `z`, 2.0, [1, 0.97, 0.9], { hang: 8, R: 12 }), strip(0, 7.72, 8.6, 2.4, `z`, 2.0, [1, 0.97, 0.9], { hang: 8, R: 12 }), strip(0, 7.9, 0, 1.6, `z`, 0.9, [1, 0.97, 0.9], { R: 9 }));
    (dec(`s_jail`, 0, 5.95, -2.62, 3.4, 0.97, 0), dec(`s_jail`, 0, 5.95, 2.62, 3.4, 0.97, Math.PI));
    for (let s of [-1, 1]) (bx(`paint`, 0, 5.95, s * 2.6, 3.5, 1.05, 0.03, 0x33393c), rod(`steel`, [-1.4, 6.45, s * 2.6], [-1.4, 8.3, s * 2.6], 0.008, 0x8a8d90, 5), rod(`steel`, [1.4, 6.45, s * 2.6], [1.4, 8.3, s * 2.6], 0.008, 0x8a8d90, 5));
    dec(`s_jail`, 0, 5.95, 2.58, 0.01, 0.01, 0);
    // beacon housings on the ceiling
    for (let [x, z0] of [
      [-11, 0],
      [11, 0],
      [0, -5],
      [0, 8],
    ])
      (cy(`paint`, x, 8.27, z0, 0.17, 0.14, 0.12, 0x3a4246, { seg: 16 }), 0);
    booth();
    chow();
    for (let z0 of [-5.5, 6.5]) decF(`f_line`, 0, 0.008, z0, 2.6, 0.36, z0 < 0 ? 0 : Math.PI);
  }
  function booth() {
    // officers' control room: block base, laminated glass on steel mullions, lit consoles inside
    let x0 = -2.3,
      x1 = 2.3,
      z0 = -14.6,
      z1 = -9.4,
      st = 0x46525a,
      cz = -12;
    for (let s of [-1, 1]) {
      face(`z`, s * 2.3, s, z0, z1, 0, 1.06, 0x7d8a86, 0x5a7078, [], { dado: 3, nostripe: 1 });
      bx(`paint`, s * 2.28, 1.1, cz, 0.2, 0.07, 5.24, st, { b: 0.015 });
      bx(`glass`, s * 2.28, 1.95, cz, 0.03, 1.66, 5.1, 0xa8c4c4, { b: 0 });
      for (let k = 0; k < 5; k++) bx(`paint`, s * 2.28, 1.95, z0 + 0.05 + k * 1.275, 0.09, 1.7, 0.09, st, { b: 0.012 });
      face(`x`, s > 0 ? z1 : z0, s, x0, x1, 0, 1.06, 0x7d8a86, 0x5a7078, [], { dado: 3, nostripe: 1 });
      let z2 = s > 0 ? z1 - 0.02 : z0 + 0.02;
      (bx(`paint`, 0, 1.1, z2, 4.64, 0.07, 0.2, st, { b: 0.015 }), bx(`glass`, 0, 1.95, z2, 4.5, 1.66, 0.03, 0xa8c4c4, { b: 0 }));
      for (let k = 0; k < 5; k++) bx(`paint`, x0 + 0.04 + k * 1.13, 1.95, z2, 0.09, 1.7, 0.09, st, { b: 0.012 });
    }
    // solid front panel that carries the phones
    (bx(`paint`, 0, 1.9, z1 + 0.02, 1.7, 1.66, 0.1, 0x4d5a62, { b: 0.015 }), dec(`s_bail`, 0, 2.42, z1 + 0.078, 1.25, 0.36, 0));
    for (let x of [-0.38, 0.38]) phone(x, 1.45, z1 + 0.075, 0);
    bx(`paint`, 0, 2.86, cz, 4.8, 0.2, 5.4, st, { b: 0.03 });
    (bx(`ceil`, 0, 2.99, cz, 4.7, 0.08, 5.3, 0x8a8b86, { b: 0.02 }), bx(`act`, 0, 2.755, cz, 4.4, 0.01, 5, 0xffffff, { b: 0 }));
    ocb(-2.35, 2.35, 2.76, 3.02, -14.7, -9.3);
    ocb(-2.35, 2.35, 0, 1.08, -14.65, -9.35);
    for (let z2 of [-13.2, -10.8]) (bx(`emis`, 0, 2.74, z2, 1.1, 0.02, 0.28, 0xfff1d8), lampAt(0, 2.68, z2, 0.5, 0, 0.55, [1, 0.92, 0.78], 6, 0.3));
    // roof kit
    (bx(`galv`, 1.1, 3.35, -13, 1.1, 0.6, 1.0, 0xffffff, { b: 0.02 }), vent(1.1, 3.35, -12.49, 0, 0.8, 0.4), duct(0.6, 0.6, 3.3, -11.9, -10, 0.12));
    pipe(`paint`, [
      [-1.2, 3.03, -13.4],
      [-1.2, 8.3, -13.4],
    ], 0.05, 0x8d908c, 8);
    // desk run under the front and side glass, monitors, chair, mugs, radios
    for (let [a, b, c, d] of [
      [0, z1 - 0.45, 4.2, 0.62],
      [-1.95, cz - 0.3, 0.58, 3.4],
      [1.95, cz - 0.3, 0.58, 3.4],
    ])
      (bx(`wood`, a, 0.86, b, c, 0.04, d, 0x9a8468), bx(`paint`, a, 0.43, b, c - 0.1, 0.82, d - 0.14, 0x565f62));
    [-1.45, -0.72, 0.72, 1.45].forEach((x, i) => {
      (bx(`plastic`, x, 1.22, z1 - 0.52, 0.62, 0.4, 0.04, 0x17191b, { b: 0.01 }), bx(`plastic`, x, 0.95, z1 - 0.5, 0.05, 0.18, 0.05, 0x17191b), bx(`plastic`, x, 0.885, z1 - 0.5, 0.24, 0.012, 0.16, 0x17191b));
      (dec(`mon` + i, x, 1.22, z1 - 0.543, 0.58, 0.36, Math.PI, { m: `screen` }), bx(`plastic`, x, 0.89, z1 - 0.7, 0.4, 0.02, 0.13, 0x202326));
    });
    for (let s of [-1, 1]) {
      for (let k = 0; k < 2; k++) (bx(`plastic`, s * 2.02, 1.16, -12.9 + k * 0.8, 0.05, 0.36, 0.56, 0x17191b, { b: 0.01 }), dec(`mon` + ((k + (s > 0 ? 2 : 0)) % 4), s * 1.99, 1.16, -12.9 + k * 0.8, 0.52, 0.32, s > 0 ? -Math.PI / 2 : Math.PI / 2, { m: `screen` }));
      (bx(`plastic`, s * 1.85, 0.95, -11.4, 0.16, 0.14, 0.24, 0x23272a, { b: 0.012 }), cy(`plastic`, s * 1.8, 0.93, -11.8, 0.04, 0.036, 0.1, s > 0 ? 0x7a2c24 : 0xc9c4b2, { seg: 12 }), bx(`paper`, s * 1.85, 0.885, -13.9, 0.23, 0.012, 0.31, 0xd8d4c6, { ry: s * 0.2 }));
    }
    for (let x of [-0.8, 0.9]) {
      let z2 = z1 - 1.25;
      (puff(`fabric`, x, 0.5, z2, 0.5, 0.12, 0.5, 0x25282b, { e: 0.35 }), puff(`fabric`, x, 0.86, z2 - 0.24, 0.46, 0.55, 0.1, 0x25282b, { e: 0.4 }), rod(`steel`, [x, 0.08, z2], [x, 0.46, z2], 0.03, 0x8a8f92, 8));
      for (let i = 0; i < 5; i++) rod(`plastic`, [x, 0.12, z2], [x + Math.cos(i * 1.2566) * 0.28, 0.05, z2 + Math.sin(i * 1.2566) * 0.28], 0.018, 0x1b1d1f, 6);
    }
    (bx(`paint`, 0, 0.95, z0 + 0.4, 1.8, 1.8, 0.4, 0x6e7775, { b: 0.015 }), bx(`paint`, 0, 0.95, z0 + 0.61, 0.012, 1.7, 0.01, 0x30363a));
    [`n4`, `n1`, `n2`].forEach((s, i) => dec(s, -0.55 + i * 0.5, 1.45, z0 + 0.612, 0.22, 0.29, 0));
    floorP(`vct`, x0, x1, z0, z1, 0.012, 0xb8b4a4, 0.6);
    cam(-2.38, 2.7, z1 + 0.05, -0.7);
    cam(2.38, 2.7, z1 + 0.05, 0.7);
  }
  function phone(x, y, z0, ry) {
    let c = Math.cos(ry),
      s = Math.sin(ry),
      p = (a, b, d) => [x + a * c + d * s, y + b, z0 - a * s + d * c],
      put = (m, a, b, d, w, h, e, t, o) => bx(m, ...p(a, b, d), w, h, e, t, { ry, ...o });
    (put(`steel`, 0, 0, 0.05, 0.3, 0.5, 0.1, 0x9da4a7, { b: 0.02 }), put(`dark`, 0.05, 0.12, 0.103, 0.15, 0.06, 0.006, 0x15201c, { b: 0 }));
    for (let i = 0; i < 12; i++) put(`steel`, 0.0 + (i % 3) * 0.045, 0.03 - Math.floor(i / 3) * 0.045, 0.106, 0.032, 0.03, 0.012, 0xd8dcdd, { b: 0.004 });
    (put(`dark`, -0.1, 0.02, 0.13, 0.045, 0.23, 0.04, 0x141516, { b: 0.015 }), put(`dark`, -0.1, 0.12, 0.125, 0.055, 0.06, 0.07, 0x141516, { b: 0.02 }), put(`dark`, -0.1, -0.09, 0.125, 0.055, 0.06, 0.07, 0x141516, { b: 0.02 }));
    let q = [];
    for (let i = 0; i <= 8; i++) q.push(p(-0.1 + Math.sin((i / 8) * 3.14) * 0.05, -0.12 - Math.sin((i / 8) * 3.14) * 0.28, 0.11 - i * 0.006));
    pipe(`steel`, q, 0.007, 0x7b8184, 5);
    put(`steel`, 0.02, -0.2, 0.09, 0.22, 0.02, 0.12, 0x8f9699);
  }
  function chow() {
    // serving hatch cut in the south wall
    (bx(`steel`, 0, 1.0, 15.55, 3.2, 0.04, 0.78, 0xb3b9bb, { b: 0.012 }), bx(`paint`, 0, 0.5, 15.62, 3.1, 0.98, 0.6, 0x5c6a70, { b: 0.012 }));
    for (let k = 0; k < 3; k++) bx(`paint`, -1.02 + k * 1.02, 0.5, 15.31, 0.94, 0.8, 0.02, 0x66757b, { b: 0.006 });
    (bx(`dark`, 0, 1.75, 15.985, 2.5, 1.1, 0.02, 0x15140f, { b: 0 }), bx(`paint`, 0, 2.33, 15.9, 2.8, 0.1, 0.2, 0x47545a, { b: 0.012 }), bx(`paint`, 0, 1.16, 15.9, 2.8, 0.08, 0.2, 0x47545a));
    for (let s of [-1, 1]) bx(`paint`, s * 1.35, 1.75, 15.9, 0.1, 1.2, 0.2, 0x47545a, { b: 0.012 });
    for (let i = 0; i < 9; i++) bx(`galv`, 0, 2.27 - i * 0.055, 15.95, 2.56, 0.045, 0.03, 0xd8d8d4, { b: 0.008 });
    (bx(`emis`, 0, 2.2 - 0.46, 15.965, 2.2, 0.04, 0.02, 0xffd9a0), lampAt(0, 1.72, 15.8, 0.9, 0, 0.12, [1, 0.8, 0.55], 4, 1));
    for (let e = 0; e < 4; e++) tray(-0.8 + e * 0.52, 1.022, 15.48, 0.05 * (e - 1), e < 3 ? 1 : 0);
    for (let e = 0; e < 7; e++) tray(1.35, 1.022 + e * 0.02, 15.5, 0.02 * (e % 3), 0);
    (dec(`s_chow`, 0, 2.72, 15.97, 1.7, 0.49, Math.PI), dec(`n3`, -1.62, 1.7, 15.98, 0.32, 0.42, Math.PI, { rz: 2 }), shade(`r`, 0, 0, 15.55, 3, 0.7, 0, 0.7), ocb(-1.6, 1.6, 0, 1.02, 15.2, 16));
  }
  /* ---------- the wings ---------- */
  let H0 = 4.2,
    room4 = (x0, x1, z0, z1, up, lo, o = {}) => {
      face(`x`, z0, 1, x0, x1, 0, H0, up, lo, o.n ?? [], o);
      face(`x`, z1, -1, x0, x1, 0, H0, up, lo, o.s ?? [], o);
      face(`z`, x0, 1, z0, z1, 0, H0, up, lo, o.w ?? [], o);
      face(`z`, x1, -1, z0, z1, 0, H0, up, lo, o.e ?? [], o);
    };
  function deck(x0, x1, z0, z1, t = 0x9a9b95) {
    ceilP(`ceil`, x0, x1, z0, z1, H0, t, 0.8);
    let n = Math.round((x1 - x0) / 1.8);
    for (let i = 1; i < n; i++) {
      let x = x0 + ((x1 - x0) * i) / n;
      (bx(`paint`, x, H0 - 0.03, (z0 + z1) / 2, 0.14, 0.02, z1 - z0, t), bx(`paint`, x, H0 - 0.12, (z0 + z1) / 2, 0.02, 0.2, z1 - z0, t), bx(`paint`, x, H0 - 0.23, (z0 + z1) / 2, 0.14, 0.025, z1 - z0, t));
    }
  }
  function plates(x, y, z0, s, big = 3) {
    // iron plates on a bar running along x
    for (let k = 0; k < big; k++) {
      let r = 0.225 - k * 0.035;
      rev(
        `plastic`,
        x + s * (0.74 + k * 0.052),
        y,
        z0,
        [
          [0.02, -0.02],
          [0.05, -0.022],
          [0.055, -0.012],
          [r * 0.82, -0.012],
          [r * 0.86, -0.022],
          [r, -0.02],
          [r, 0.02],
          [r * 0.86, 0.022],
          [r * 0.82, 0.012],
          [0.055, 0.012],
          [0.05, 0.022],
          [0.02, 0.02],
        ],
        24,
        [0x1d1f21, 0x24272a, 0x1a1b1d][k],
        { rz: Math.PI / 2 },
      );
    }
    cy(`steel`, x + s * (0.74 + big * 0.052), y, z0, 0.03, 0.03, 0.03, 0xaab0b2, { rz: Math.PI / 2, seg: 10 });
  }
  function bench(x, z0, t = 0x6a2420) {
    let st = 0x2d3235;
    (bx(`fabric`, x, 0.45, z0 + 0.05, 0.3, 0.09, 1.25, t, { b: 0.03 }), bx(`plastic`, x, 0.4, z0 + 0.05, 0.26, 0.02, 1.2, 0x1a1a1a));
    (bx(`paint`, x, 0.34, z0 + 0.05, 0.07, 0.08, 1.2, st, { b: 0.01 }), bx(`paint`, x, 0.18, z0 + 0.5, 0.07, 0.34, 0.07, st, { b: 0.01 }), bx(`paint`, x, 0.025, z0 + 0.5, 0.6, 0.05, 0.07, st, { b: 0.01 }));
    for (let s of [-1, 1]) {
      (bx(`paint`, x + s * 0.52, 0.62, z0 - 0.55, 0.065, 1.24, 0.065, st, { b: 0.01 }),
        bx(`paint`, x + s * 0.52, 0.03, z0 - 0.45, 0.075, 0.06, 0.8, st, { b: 0.01 }),
        bx(`steel`, x + s * 0.52, 1.1, z0 - 0.495, 0.06, 0.03, 0.09, 0x9aa0a3),
        bx(`steel`, x + s * 0.52, 1.14, z0 - 0.455, 0.06, 0.1, 0.02, 0x9aa0a3));
      plates(x, 1.14, z0 - 0.52, s);
    }
    (bx(`paint`, x, 0.36, z0 - 0.55, 1.0, 0.06, 0.06, st, { b: 0.01 }), rod(`steel`, [x - 1.03, 1.14, z0 - 0.52], [x + 1.03, 1.14, z0 - 0.52], 0.0145, 0xc6cbcd, 10));
    (shade(`r`, x, 0, z0, 0.5, 1.4, 0, 0.7), shade(`r`, x, 0, z0 - 0.52, 1.6, 0.25, 0, 0.4), ocb(x - 0.15, x + 0.15, 0.35, 0.5, z0 - 0.6, z0 + 0.7));
  }
  function table(x, z0, w, d, t = 0xa58a68, h = 0.76) {
    (bx(`wood`, x, h, z0, w, 0.045, d, t, { b: 0.01 }), bx(`paint`, x, h - 0.06, z0, w - 0.1, 0.07, d - 0.1, 0x42494c, { b: 0.006 }));
    for (let a of [-1, 1]) for (let b of [-1, 1]) (bx(`paint`, x + a * (w / 2 - 0.08), h / 2, z0 + b * (d / 2 - 0.08), 0.05, h - 0.04, 0.05, 0x42494c, { b: 0.01 }), bx(`rub`, x + a * (w / 2 - 0.08), 0.01, z0 + b * (d / 2 - 0.08), 0.06, 0.02, 0.06, 0x151515));
    (shade(`r`, x, 0, z0, w * 0.9, d * 0.9, 0, 0.55), ocb(x - w / 2, x + w / 2, h - 0.03, h + 0.02, z0 - d / 2, z0 + d / 2));
  }
  function north() {
    Zc = `north`;
    let co = 0xc6c2b2;
    // corridor
    (floorP(`vct`, -22, 22, -20.32, -16.5, 0, 0xb0aca0, 0.4), deck(-22, 22, -20.32, -16.5, 0xa4a59f));
    (face(`x`, -16.5, -1, -22, 22, 0, H0, co, 0x73878d, [
      [-9, 2.6],
      [9, 2.6],
    ]),
      face(`x`, -20.32, 1, -22, 22, 0, H0, co, 0x73878d, [
        [-15, 2.2],
        [-2, 2.2],
        [9, 2.2],
        [18, 2.2],
      ]),
      face(`z`, -22, 1, -20.32, -16.5, 0, H0, co, 0x73878d),
      face(`z`, 22, -1, -20.32, -16.5, 0, H0, co, 0x73878d));
    for (let x of [-15, -2, 9, 18]) doorFrame(`x`, -20.5, x, 2.2, 0.36, 0x3f4c52);
    for (let x of [-18, -8, 2, 12]) strip(x, 3.86, -18.4, 1.5, `x`, 0.95, [1, 0.97, 0.9], { R: 9 });
    lampsAll.push();
    (sprinkler(-21.9, -19.6, 21.9, -19.6, 3.72, 4), duct(-21.9, 21.9, 3.66, -17.2, -17.2, 0.2));
    for (let [x, k] of [
      [-15, `s_gym`],
      [-2, `s_shop`],
      [9, `s_lib`],
      [18, `s_med`],
    ])
      dec(k, x, 3.12, -20.3, 1.6, 0.46, 0);
    [-19, -12, -6, 3, 13, 21].forEach((x, i) => dec(`p${(i % 6) + 1}`, x, 1.98, -20.31, 0.6, 0.82, 0, { rz: (i % 3) - 1 }));
    (dec(`n1`, 5.2, 1.85, -20.31, 0.3, 0.39, 0), dec(`n2`, 5.6, 1.8, -20.31, 0.3, 0.39, 0, { rz: -2 }), dec(`clock`, 0, 3.0, -16.515, 0.4, 0.4, Math.PI));
    for (let k = 0; k < 11; k++) bx(`paint`, -20 + k * 4, 0.003, -18.4, 4, 0.006, 0.09, 0xb8952e, { b: 0 });
    (decF(`f_run`, -4, 0.008, -17.4, 1.8, 0.36, Math.PI), cam(21.9, 3.5, -17, -2.1), cam(-21.9, 3.5, -19.8, 1.0), vent(-21.985, 3.3, -18.4, Math.PI / 2, 0.9, 0.45), vent(21.985, 3.3, -18.4, -Math.PI / 2, 0.9, 0.45));
    // extinguisher cabinet and fountain
    (bx(`paint`, 14, 1.35, -16.56, 0.36, 0.72, 0.12, 0x7e1f18), bx(`dark`, 14, 1.38, -16.624, 0.24, 0.5, 0.006, 0x1a1c1e, { b: 0 }), cy(`gloss`, 14, 1.33, -16.6, 0.07, 0.07, 0.4, 0x9a2018));
    (bx(`steel`, -13.5, 0.75, -16.68, 0.44, 0.42, 0.34, 0xb5bbbd, { b: 0.03 }), cy(`dark`, -13.5, 0.965, -16.7, 0.12, 0.12, 0.006, 0x5c6467, { seg: 14 }), pipe(`steel`, [
      [-13.35, 0.96, -16.6],
      [-13.35, 1.03, -16.62],
      [-13.42, 1.045, -16.7],
    ], 0.01, 0xd5dadc));
    for (let i = 0; i < 9; i++) decF(`st` + (i % 3), -20 + rnd() * 40, 0.0075, -19.6 + rnd() * 2.6, 0.5 + rnd(), 0.5 + rnd(), rnd() * 6);

    // ---- weight room
    let gu = 0xbdb5a4,
      gl = 0x8d6450;
    (room4(-22, -8.18, -36, -20.68, gu, gl, { s: [[-15, 2.2]] }), floorP(`rubf`, -22, -8.18, -36, -20.68, 0, 0xffffff, 0.45), deck(-22, -8.18, -36, -20.68, 0x7f817c));
    for (let x of [-18.6, -11.6]) for (let z0 of [-32.6, -28.3, -24]) strip(x, 3.72, z0, 1.6, `x`, 1.15, [1, 0.94, 0.82], { hang: 4.0, R: 9 });
    (duct(-15.1, -15.1, 3.72, -35.8, -20.9, 0.24), sprinkler(-21, -35.8, -21, -20.9, 3.8));
    (bench(-19, -31), bench(-15.5, -31, 0x24282c), bench(-12, -31));
    // mirror wall in three panels
    for (let k = 0; k < 3; k++) (bx(`mirror`, -17.35 + k * 2.35, 1.9, -35.97, 2.3, 1.9, 0.02, 0xe4eaec, { b: 0.006 }), 0);
    for (let k = 0; k < 4; k++) bx(`paint`, -18.525 + k * 2.35, 1.9, -35.955, 0.05, 1.96, 0.03, 0x3a4043);
    // dumbbell rack
    for (let z0 of [-28.4, -26, -23.6]) (bx(`paint`, -21.55, 0.6, z0, 0.06, 1.2, 0.06, 0x2d3235), bx(`paint`, -21.3, 0.03, z0, 0.6, 0.06, 0.07, 0x2d3235), bx(`paint`, -21.4, 0.62, z0, 0.4, 0.05, 0.05, 0x2d3235, { rz: 0.2 }));
    for (let j = 0; j < 2; j++) {
      for (let s of [-1, 1]) bx(`paint`, -21.3 + s * 0.12, 0.54 + j * 0.55, -26, 0.05, 0.05, 4.9, 0x2d3235);
      for (let k = 0; k < 9; k++) {
        let z0 = -28.1 + k * 0.52,
          y = 0.64 + j * 0.55,
          r = 0.058 + k * 0.004 + j * 0.006;
        rod(`steel`, [-21.42, y, z0], [-21.18, y, z0], 0.015, 0xb9bfc1, 8);
        for (let s of [-1, 1]) (cy(`plastic`, -21.3 + s * 0.13, y, z0, r, r, 0.09, 0x1e2022, { rz: Math.PI / 2, seg: 6 }), 0);
      }
    }
    (shade(`r`, -21.3, 0, -26, 0.5, 5, 0, 0.75), ocb(-21.6, -21.05, 0.2, 1.2, -28.5, -23.5));
    // heavy bags with chains and tape
    for (let x of [-10, -11.8]) {
      rev(
        `fabric`,
        x,
        1.75,
        -23.5,
        [
          [0.0001, -0.68],
          [0.16, -0.66],
          [0.2, -0.6],
          [0.215, -0.3],
          [0.2, 0.1],
          [0.195, 0.58],
          [0.17, 0.66],
          [0.0001, 0.67],
        ],
        22,
        0x4a1d18,
      );
      for (let y of [1.35, 1.9]) cy(`plastic`, x, y, -23.5, 0.212 - (y - 1.35) * 0.02, 0.212 - (y - 1.35) * 0.02, 0.07, 0x9a9a92, { seg: 22 });
      for (let k = 0; k < 4; k++) rod(`steel`, [x + Math.cos(k * 1.571) * 0.17, 2.4, -23.5 + Math.sin(k * 1.571) * 0.17], [x, 2.85, -23.5], 0.008, 0x9a9fa2, 5);
      (rod(`steel`, [x, 2.85, -23.5], [x, 3.96, -23.5], 0.013, 0x9a9fa2, 6), shade(`r`, x, 0, -23.5, 0.35, 0.35, 0, 0.45), ocb(x - 0.16, x + 0.16, 1.1, 2.4, -23.66, -23.34));
    }
    bx(`paint`, -10.9, 3.93, -23.5, 2.6, 0.08, 0.1, 0x2d3235);
    // pull-up station, plate tree, kettlebells, mats, towels
    (rod(`steel`, [-19.15, 2.55, -22.2], [-17.85, 2.55, -22.2], 0.018, 0xb9bfc1, 8), 0);
    for (let s of [-1, 1]) rod(`paint`, [-18.5 + s * 0.6, 2.55, -22.2], [-18.5 + s * 0.6, 3.97, -22.2], 0.025, 0x2d3235, 8);
    for (let k = 0; k < 4; k++) (rev(`plastic`, -8.7, 0, -34.6 + k * 0.42, [
      [0.0001, 0.005],
      [0.08, 0.005],
      [0.12, 0.06],
      [0.13, 0.12],
      [0.1, 0.2],
      [0.03, 0.235],
      [0.0001, 0.24],
    ], 14, 0x1c1e20), pipe(`plastic`, [
      [-8.7, 0.2, -34.68 + k * 0.42],
      [-8.7, 0.29, -34.66 + k * 0.42],
      [-8.7, 0.29, -34.54 + k * 0.42],
      [-8.7, 0.2, -34.52 + k * 0.42],
    ], 0.016, 0x1c1e20, 6), shade(`r`, -8.7, 0, -34.6 + k * 0.42, 0.18, 0.18, 0, 0.7));
    for (let k = 0; k < 3; k++) puff(`fabric`, -8.55, 0.06 + k * 0.05, -32, 0.6, 0.06, 1.3, [0x27435c, 0x5c2a24, 0x27435c][k], { e: 0.12 });
    (dec(`p6`, -8.2, 2.05, -28.5, 0.62, 0.85, -Math.PI / 2), dec(`p1`, -8.2, 2.05, -26.6, 0.62, 0.85, -Math.PI / 2), dec(`s_gym`, -21.985, 2.95, -32, 1.8, 0.51, Math.PI / 2), dec(`clock`, -10.4, 3.1, -35.985, 0.42, 0.42, 0), cam(-8.25, 3.6, -21, -2.4), bin(-21.5, -21.3), vent(-21.985, 3.3, -23, Math.PI / 2, 0.8, 0.4));

    // ---- laundry and workshop
    let wu = 0xb9b6a4,
      wl = 0x7a7c62;
    (room4(-7.82, 3.82, -36, -20.68, wu, wl, { s: [[-2, 2.2]] }), floorP(`conc`, -7.82, 3.82, -36, -20.68, 0, 0xaeaba2, 0.42), deck(-7.82, 3.82, -36, -20.68, 0x9a9b95));
    for (let x of [-5, 1]) for (let z0 of [-32.8, -28.6, -24.4]) strip(x, 3.72, z0, 1.6, `x`, 1.05, [1, 0.97, 0.9], { hang: 4.0, R: 9 });
    for (let k = 0; k < 5; k++) {
      let x = -7 + k * 1.25,
        z1 = -34.92;
      (bx(`paint`, x, 0.64, -35.42, 1.14, 1.24, 0.96, 0xb9beba, { b: 0.025 }), bx(`rub`, x, 0.03, -35.42, 1.1, 0.06, 0.9, 0x1b1c1d), bx(`dark`, x, 1.15, z1 + 0.005, 1.06, 0.13, 0.014, 0x24292c), dec(`wash`, x - 0.18, 1.15, z1 + 0.018, 0.6, 0.1, 0));
      cy(`steel`, x + 0.36, 1.15, z1 + 0.02, 0.035, 0.035, 0.03, 0xc9ced0, { rx: Math.PI / 2, seg: 12 });
      rev(
        `steel`,
        x,
        0.64,
        z1 + 0.0,
        [
          [0.36, 0],
          [0.37, 0.03],
          [0.34, 0.055],
          [0.28, 0.05],
          [0.27, 0.03],
        ],
        28,
        0xc3c9cb,
        { rx: Math.PI / 2 },
      );
      (rev(
        `plastic`,
        x,
        0.64,
        z1,
        [
          [0.28, 0.035],
          [0.2, 0.012],
          [0.0001, 0.004],
        ],
        22,
        0x0f1417,
        { rx: Math.PI / 2 },
      ),
        bx(`steel`, x + 0.32, 0.64, z1 + 0.07, 0.04, 0.16, 0.03, 0xaeb4b6));
      k % 2 && puff(`fabric`, x, 0.52, z1 - 0.0, 0.34, 0.2, 0.05, k === 1 ? 0xb8511c : 0xc9c4b4, { e: 0.8 });
      rod(`paint`, [x, 1.26, -35.8], [x, 3.3, -35.8], 0.05, 0x8f928e, 8);
    }
    (rod(`galv`, [-7.6, 3.3, -35.8], [-1.4, 3.3, -35.8], 0.13, 0xffffff, 14), shade(`r`, -4.5, 0, -35.42, 6.1, 0.9, 0, 0.75), ocb(-7.6, -1.4, 0, 1.26, -35.9, -34.95));
    // folding table with stacks
    (bx(`paint`, 1.9, 0.44, -35, 2.3, 0.84, 1.1, 0x5f686b, { b: 0.012 }), bx(`steel`, 1.9, 0.88, -35, 2.4, 0.04, 1.2, 0xa9afb1, { b: 0.01 }), shade(`r`, 1.9, 0, -35, 2.3, 1.1, 0, 0.7), ocb(0.7, 3.1, 0, 0.9, -35.6, -34.4));
    for (let k = 0; k < 6; k++) for (let j = 0; j < 3 + (k % 3); j++) puff(`fabric`, 1 + k * 0.35, 0.93 + j * 0.05, -35.05, 0.31, 0.06, 0.46, k % 2 ? 0xb8511c : 0xc9c4b4, { e: 0.18, ry: (rnd() - 0.5) * 0.1 });
    // workbenches
    for (let z0 of [-30.5, -27]) {
      (bx(`wood`, -4.6, 0.86, z0, 3.4, 0.08, 1.1, 0xb39a74, { b: 0.012 }), bx(`paint`, -4.6, 0.2, z0, 3.1, 0.03, 0.8, 0x4a5256));
      for (let a of [-1, 1]) for (let b of [-1, 1]) bx(`paint`, -4.6 + a * 1.5, 0.41, z0 + b * 0.42, 0.08, 0.82, 0.08, 0x4a5256, { b: 0.012 });
      (bx(`paint`, -3.5, 0.62, z0, 0.55, 0.4, 0.8, 0x5c2a22, { b: 0.012 }), bx(`paint`, -4.6, 0.77, z0, 3.1, 0.08, 0.9, 0x4a5256), shade(`r`, -4.6, 0, z0, 3.2, 0.9, 0, 0.7), ocb(-6.3, -2.9, 0.8, 0.9, z0 - 0.55, z0 + 0.55));
      for (let y of [0.52, 0.68]) bx(`steel`, -3.5, y, z0 + 0.41, 0.2, 0.015, 0.02, 0xaab0b2);
      for (let k = 0; k < 5; k++) for (let j = 0; j < 1 + (k % 3); j++) (bx(`steel`, -5.9 + k * 0.56, 0.907 + j * 0.006, z0 + 0.12, 0.34, 0.004, 0.17, 0xc9cdcc, { ry: (rnd() - 0.5) * 0.5, b: 0 }), 0);
      for (let k = 0; k < 5; k++) dec(`plateGA`, 0, -5, 0, 0.01, 0.01, 0);
      // vice
      (bx(`gloss`, -3.2, 0.96, z0 - 0.3, 0.16, 0.12, 0.2, 0x2c4a5a, { b: 0.02 }), bx(`steel`, -3.2, 1.05, z0 - 0.3, 0.18, 0.05, 0.08, 0xaab0b2), rod(`steel`, [-3.2, 0.96, z0 - 0.18], [-3.2, 0.96, z0 + 0.0], 0.014, 0xaab0b2, 8), rod(`steel`, [-3.3, 0.96, z0 - 0.01], [-3.1, 0.96, z0 - 0.01], 0.008, 0xaab0b2, 6));
      for (let k = 0; k < 4; k++) decPlate(-5.8 + k * 0.42, 0.915, z0 - 0.28, (rnd() - 0.5) * 0.7);
      (cy(`plastic`, -4.0, 0.97, z0 - 0.32, 0.045, 0.045, 0.14, 0x9a7a24, { seg: 10 }), 0);
    }
    // arbor press
    (bx(`gloss`, -6.0, 1.0, -30.75, 0.24, 0.2, 0.3, 0x35584a, { b: 0.02 }), bx(`gloss`, -6.0, 1.3, -30.85, 0.14, 0.56, 0.12, 0x35584a, { b: 0.02 }), bx(`gloss`, -6.0, 1.52, -30.72, 0.14, 0.12, 0.34, 0x35584a, { b: 0.02 }), rod(`steel`, [-5.9, 1.52, -30.7], [-5.6, 1.8, -30.7], 0.012, 0xb5bbbd, 7));
    // shadow board of tools
    (bx(`wood`, 3.74, 1.7, -28, 0.05, 1.5, 3.4, 0xa88c62, { b: 0.006 }), 0);
    for (let k = 0; k < 14; k++) {
      let z0 = -29.45 + (k % 7) * 0.48,
        y = 2.05 - Math.floor(k / 7) * 0.62;
      if (k % 3 === 0) (bx(`steel`, 3.69, y + 0.12, z0, 0.04, 0.05, 0.13, 0x9aa0a3), rod(`wood`, [3.69, y - 0.2, z0], [3.69, y + 0.1, z0], 0.014, 0x9a6a3a, 6));
      else if (k % 3 === 1) (rod(`steel`, [3.69, y - 0.04, z0], [3.69, y + 0.16, z0], 0.007, 0xb5bbbd, 6), rod(`gloss`, [3.69, y - 0.16, z0], [3.69, y - 0.04, z0], 0.016, [0x9a2018, 0x2c4a6a, 0xb08a24][k % 3], 7));
      else (bx(`steel`, 3.69, y, z0, 0.012, 0.34, 0.03, 0xb5bbbd), bx(`steel`, 3.69, y + 0.17, z0, 0.014, 0.05, 0.07, 0xb5bbbd));
    }
    for (let k = 0; k < 3; k++) (bx(`paint`, 3.5, 0.5, -29.3 + k * 1.3, 0.5, 1.0, 1.1, 0x59656a, { b: 0.015 }), shade(`r`, 3.5, 0, -29.3 + k * 1.3, 0.5, 1.1, 0, 0.6));
    for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) (bx(`paint`, 3.24, 0.16 + j * 0.23, -29.3 + k * 1.3, 0.02, 0.2, 1.0, 0x64727a, { b: 0.005 }), bx(`steel`, 3.22, 0.2 + j * 0.23, -29.3 + k * 1.3, 0.02, 0.02, 0.3, 0xaab0b2));
    (dec(`s_work`, -7.8, 2.6, -28.8, 1.8, 0.51, Math.PI / 2), dec(`p3`, -7.8, 1.95, -25.5, 0.62, 0.85, Math.PI / 2), dec(`n4`, -7.8, 1.9, -24.6, 0.32, 0.42, Math.PI / 2), dec(`clock`, 3.8, 3.1, -25, 0.42, 0.42, -Math.PI / 2), bin(3.3, -21.4, 0x3c5a48), cam(-7.7, 3.6, -21, 2.4));
    bx(`paint`, -4.6, 0.003, -28.75, 5, 0.006, 0.08, 0xb8952e, { b: 0 });
    for (let i = 0; i < 6; i++) decF(`st` + (i % 3), -7 + rnd() * 10, 0.0075, -34 + rnd() * 12, 0.8 + rnd(), 0.8 + rnd(), rnd() * 6);

    // ---- library
    let lu = 0xc6bda4,
      ll = 0x657a69;
    (room4(4.18, 13.82, -36, -20.68, lu, ll, { s: [[9, 2.2]] }), floorP(`carpet`, 4.18, 13.82, -36, -20.68, 0, 0x4d5b52, 0.45), ceilP(`act`, 4.18, 13.82, -36, -20.68, 3.4, 0xe6e2d6, 0.8));
    for (let x of [6.6, 11.4]) for (let z0 of [-33.6, -29.4, -25.2]) troffer(x, 3.4, z0, 0.78, [1, 0.92, 0.78]);
    let bc = [0x54322c, 0x3a4652, 0x424c3c, 0x746648, 0x4a4048, 0x8c8470, 0x2c2e30, 0x5e4a3c],
      shelf = (x, z0, a) => {
        let c = Math.cos(a),
          s = Math.sin(a),
          p = (u, d) => [x + u * c + d * s, z0 - u * s + d * c],
          put = (m, u, y, d, w, h, e, t, o) => {
            let [X, Z] = p(u, d);
            bx(m, X, y, Z, w, h, e, t, { ry: a, ...o });
          };
        (put(`wood`, 0, 1.1, -0.17, 2.3, 2.2, 0.03, 0x7a5a3c), put(`wood`, 0, 2.22, 0, 2.4, 0.05, 0.42, 0x8a6846, { b: 0.012 }), put(`wood`, 0, 0.06, 0.02, 2.3, 0.12, 0.34, 0x6a4c32));
        for (let q of [-1.15, 0, 1.15]) put(`wood`, q, 1.1, 0, 0.04, 2.2, 0.37, 0x8a6846, { uw: 1 });
        for (let j = 0; j < 5; j++) {
          put(`wood`, 0, 0.13 + j * 0.42, 0, 2.28, 0.03, 0.35, 0x8a6846);
          for (let side of [-1.12, 0.03]) {
            let u = side;
            while (u < side + 1.0) {
              if (rnd() < 0.05) {
                u += 0.1 + rnd() * 0.18;
                continue;
              }
              let w = 0.022 + rnd() * 0.04,
                h = 0.22 + rnd() * 0.12,
                t = pick(bc);
              (put(`plastic`, u + w / 2, 0.148 + j * 0.42 + h / 2, 0.04 + rnd() * 0.02, w, h, 0.2, t, { b: 0.004, rz: rnd() < 0.06 ? 0.12 : 0 }), rnd() < 0.4 && put(`plastic`, u + w / 2, 0.148 + j * 0.42 + h * 0.78, 0.148, w * 0.9, 0.014, 0.012, 0xb09a5a, { b: 0 }), (u += w + 0.002));
            }
          }
        }
        let [X, Z] = p(0, 0);
        (shade(`r`, X, 0, Z, Math.abs(c) > 0.5 ? 2.3 : 0.4, Math.abs(c) > 0.5 ? 0.4 : 2.3, 0, 0.7), ocb(X - (Math.abs(c) > 0.5 ? 1.15 : 0.18), X + (Math.abs(c) > 0.5 ? 1.15 : 0.18), 0, 2.2, Z - (Math.abs(c) > 0.5 ? 0.18 : 1.15), Z + (Math.abs(c) > 0.5 ? 0.18 : 1.15)));
      };
    (shelf(5.6, -35.75, 0), shelf(8, -35.75, 0), shelf(10.4, -35.75, 0), shelf(12.65, -35.75, 0), shelf(13.6, -31.5, -Math.PI / 2), shelf(13.6, -28.8, -Math.PI / 2));
    (table(7, -30.5, 2.4, 1.1), table(7, -26, 2.4, 1.1), table(11, -25, 1.6, 0.8));
    for (let z0 of [-30.5, -26]) for (let s of [-1, 1]) for (let u of [-0.6, 0.6]) stool(7 + u, z0 + s * 0.85, 0x7c8488);
    (book(6.5, 0.785, -30.4, 0x5a2620, 0.3), book(6.5, 0.815, -30.38, 0x27405a, 0.1), book(7.7, 0.785, -30.7, 0x35492e, -0.4));
    for (let s of [-1, 1]) bx(`paper`, 7.5 + s * 0.105, 0.795, -26.1, 0.2, 0.02, 0.28, 0xd9d3c0, { rz: s * -0.06, b: 0.004 });
    for (let k = 0; k < 4; k++) bx(`paper`, 6.3 + k * 0.05, 0.786 + k * 0.001, -25.8 + k * 0.03, 0.21, 0.001, 0.29, 0xd6d2c4, { ry: k * 0.3, b: 0 });
    (rod(`plastic`, [6.75, 0.792, -25.7], [6.9, 0.792, -25.62], 0.004, 0xb08a24, 5), 0);
    // law terminal
    (bx(`plastic`, 11, 1.08, -25.18, 0.52, 0.36, 0.05, 0x1a1c1e, { b: 0.012 }), dec(`mon2`, 11, 1.09, -25.152, 0.46, 0.29, 0, { m: `screen` }), bx(`plastic`, 11, 0.85, -25.2, 0.06, 0.14, 0.05, 0x1a1c1e), bx(`plastic`, 11, 0.79, -25.2, 0.24, 0.014, 0.18, 0x1a1c1e), bx(`plastic`, 11, 0.796, -24.88, 0.42, 0.022, 0.15, 0x26292c), bx(`plastic`, 11.34, 0.795, -24.88, 0.06, 0.025, 0.1, 0x26292c, { b: 0.01 }), bx(`plastic`, 10.4, 0.98, -25.05, 0.18, 0.4, 0.4, 0x2a2d30, { b: 0.012 }));
    // book cart
    for (let y of [0.25, 0.7]) {
      bx(`paint`, 4.75, y, -33, 0.42, 0.025, 0.85, 0x5c6a70);
      for (let k = 0; k < 9; k++) bx(`plastic`, 4.75, y + 0.13, -33.35 + k * 0.07, 0.2, 0.22, 0.045, bc[(k * 3 + 1) % 8], { b: 0.004 });
    }
    for (let a of [-1, 1]) for (let b of [-1, 1]) rod(`paint`, [4.75 + a * 0.2, 0.06, -33 + b * 0.42], [4.75 + a * 0.2, 0.95, -33 + b * 0.42], 0.013, 0x5c6a70, 6);
    shade(`r`, 4.75, 0, -33, 0.4, 0.8, 0, 0.6);
    (dec(`p2`, 4.2, 1.98, -30.6, 0.62, 0.85, Math.PI / 2), dec(`p5`, 4.2, 1.98, -28.2, 0.5, 0.69, Math.PI / 2), dec(`n1`, 4.2, 1.9, -27.2, 0.32, 0.42, Math.PI / 2), dec(`clock`, 4.2, 2.8, -24, 0.42, 0.42, Math.PI / 2), dome(9, 3.4, -28), bin(13.4, -21.2));

    // ---- infirmary
    let mu = 0xcfd3cc,
      ml = 0x7fa3a2;
    (room4(14.18, 22, -36, -20.68, mu, ml, { s: [[18, 2.2]] }), floorP(`vct`, 14.18, 22, -36, -20.68, 0, 0xc4ccc8, 0.42), ceilP(`act`, 14.18, 22, -36, -20.68, 3.4, 0xe9e9e4, 0.8));
    for (let x of [16.2, 19.9]) for (let z0 of [-33.6, -29.4, -25.2]) troffer(x, 3.4, z0, 0.62, [0.95, 0.99, 1]);
    for (let z0 of [-34, -31, -28]) {
      // hospital bed
      (bx(`paint`, 20.6, 0.4, z0, 2.0, 0.05, 0.84, 0xb9bfbe, { b: 0.012 }), puff(`fabric`, 20.6, 0.55, z0, 1.98, 0.18, 0.86, 0xd4d6cf, { e: 0.14 }), puff(`fabric`, 20.15, 0.6, z0, 1.1, 0.14, 0.92, 0x7ea0a2, { e: 0.16 }), puff(`fabric`, 21.32, 0.68, z0, 0.38, 0.14, 0.58, 0xdfe0d8, { e: 0.4 }));
      for (let e of [19.58, 21.64]) (bx(`plastic`, e, 0.72, z0, 0.035, 0.42, 0.86, 0xc9b896, { b: 0.015 }), 0);
      for (let s of [-1, 1]) {
        for (let y of [0.72, 0.85]) rod(`steel`, [20.3, y, z0 + s * 0.47], [21.2, y, z0 + s * 0.47], 0.011, 0xd3d8da, 7);
        for (let x of [20.3, 20.75, 21.2]) rod(`steel`, [x, 0.42, z0 + s * 0.47], [x, 0.85, z0 + s * 0.47], 0.009, 0xd3d8da, 6);
        for (let x of [19.75, 21.45]) (rod(`paint`, [x, 0.1, z0 + s * 0.36], [x, 0.4, z0 + s * 0.36], 0.02, 0xb9bfbe, 7), cy(`rub`, x, 0.055, z0 + s * 0.36, 0.055, 0.055, 0.03, 0x1b1c1d, { rx: Math.PI / 2, seg: 10 }));
      }
      (shade(`r`, 20.6, 0, z0, 2, 0.85, 0, 0.7), ocb(19.6, 21.6, 0.38, 0.62, z0 - 0.44, z0 + 0.44));
      // curtain on a ceiling track, hung in folds
      rod(`steel`, [19.4, 2.35, z0 + 1.4], [21.98, 2.35, z0 + 1.4], 0.013, 0xc9ced0, 6);
      for (let k = 0; k < 15; k++) {
        let x = 19.55 + k * 0.165;
        rev(`fabric`, x, 0.42, z0 + 1.4 + (k & 1 ? 0.03 : -0.03), [
          [0.085, 0],
          [0.09, 0.05],
          [0.075, 1.2],
          [0.06, 1.88],
        ], 8, 0x86aeb0, { sz: 0.55 });
        rod(`steel`, [x, 2.3, z0 + 1.4], [x, 2.36, z0 + 1.4], 0.004, 0xc9ced0, 4);
      }
      // drip stand
      rod(`steel`, [19.4, 0.06, z0 - 0.45], [19.4, 2.05, z0 - 0.45], 0.011, 0xd3d8da, 7);
      for (let k = 0; k < 5; k++) rod(`steel`, [19.4, 0.09, z0 - 0.45], [19.4 + Math.cos(k * 1.2566) * 0.24, 0.045, z0 - 0.45 + Math.sin(k * 1.2566) * 0.24], 0.01, 0xd3d8da, 5);
      (rod(`steel`, [19.28, 2.04, z0 - 0.45], [19.52, 2.04, z0 - 0.45], 0.007, 0xd3d8da, 5), puff(`plastic`, 19.5, 1.86, z0 - 0.45, 0.12, 0.24, 0.05, 0xd8dcd2, { e: 0.5 }), rod(`plastic`, [19.5, 1.75, z0 - 0.45], [19.9, 0.85, z0 - 0.4], 0.004, 0xcfd6d2, 4));
      // monitor on an arm, headwall panel
      (bx(`plastic`, 21.95, 1.35, z0, 0.06, 0.2, 0.8, 0xc2c6be, { b: 0.012 }), outlet(21.915, 1.35, z0 + 0.2, -Math.PI / 2), rod(`paint`, [21.98, 1.75, z0 - 0.35], [21.7, 1.75, z0 - 0.35], 0.016, 0xb9bfbe, 7), bx(`plastic`, 21.66, 1.78, z0 - 0.35, 0.06, 0.26, 0.34, 0x26292c, { b: 0.012 }), dec(`mon3`, 21.625, 1.79, z0 - 0.35, 0.29, 0.2, -Math.PI / 2, { m: `screen` }));
    }
    // glass-front medicine cabinet
    (bx(`paint`, 14.4, 1.2, -31, 0.36, 2.2, 3, 0xc9cfcc, { b: 0.015 }), bx(`dark`, 14.585, 1.5, -31, 0.01, 1.45, 2.8, 0x59625f, { b: 0 }), shade(`r`, 14.5, 0, -31, 0.6, 3, 0, 0.7), ocb(14.2, 14.95, 0, 2.3, -32.5, -29.5));
    for (let k = 0; k < 4; k++) (bx(`paint`, 14.62, 1.5, -32.44 + k * 0.96, 0.06, 1.5, 0.05, 0xc9cfcc), 0);
    for (let j = 0; j < 4; j++) (bx(`steel`, 14.72, 0.8 + j * 0.37, -31, 0.26, 0.014, 2.9, 0xc9ced0, { b: 0 }), 0);
    (bx(`paint`, 14.72, 0.42, -31, 0.4, 0.74, 3, 0xc9cfcc, { b: 0.015 }), bx(`paint`, 14.72, 2.28, -31, 0.4, 0.05, 3, 0xc9cfcc));
    for (let k = 0; k < 42; k++) {
      let j = k % 3,
        z0 = -32.35 + Math.floor(k / 3) * 0.2,
        h = 0.09 + rnd() * 0.09;
      rnd() < 0.7 ? cy(`plastic`, 14.76, 0.81 + j * 0.37 + h / 2, z0, 0.035, 0.035, h, pick([0x8c3a24, 0xc9c5b4, 0x2f5f7a, 0x9a6a24, 0xcfd2cc]), { seg: 9 }) : bx(`plastic`, 14.76, 0.81 + j * 0.37 + h / 2, z0, 0.09, h, 0.12, pick([0xcfd2cc, 0x9a3a30, 0x4a7a8a]));
    }
    // nurse's desk
    table(16, -24.5, 1.8, 0.9, 0xb9bcb0);
    (bx(`plastic`, 15.5, 0.98, -24.7, 0.42, 0.3, 0.045, 0x1a1c1e, { b: 0.01, ry: 0.3 }), bx(`plastic`, 15.5, 0.82, -24.7, 0.05, 0.1, 0.05, 0x1a1c1e), bx(`gloss`, 16.4, 0.87, -24.5, 0.38, 0.17, 0.26, 0x9a2620, { b: 0.02 }), bx(`plastic`, 16.4, 0.965, -24.5, 0.1, 0.03, 0.02, 0x222222), bx(`plastic`, 16.4, 0.88, -24.366, 0.1, 0.03, 0.004, 0xe4e4dc, { b: 0 }), bx(`plastic`, 16.4, 0.88, -24.365, 0.03, 0.1, 0.004, 0xe4e4dc, { b: 0 }), bx(`wood`, 15.98, 0.79, -24.35, 0.23, 0.008, 0.31, 0x8a6846, { ry: 0.2 }), bx(`paper`, 15.98, 0.796, -24.36, 0.21, 0.003, 0.28, 0xaeab9e, { ry: 0.2, b: 0 }));
    // sink, scale, eye chart substitute, bins
    (bx(`paint`, 21.7, 0.44, -23.6, 0.56, 0.86, 1.4, 0xb9bfbc, { b: 0.012 }), bx(`steel`, 21.68, 0.89, -23.6, 0.62, 0.035, 1.44, 0xc3c9cb, { b: 0.01 }), bx(`dark`, 21.68, 0.91, -23.6, 0.36, 0.006, 0.46, 0x525b5e, { b: 0 }), pipe(`steel`, [
      [21.92, 0.9, -23.6],
      [21.92, 1.2, -23.6],
      [21.75, 1.24, -23.6],
      [21.7, 1.17, -23.6],
    ], 0.012, 0xd3d8da), bx(`plastic`, 21.93, 1.5, -23.1, 0.1, 0.24, 0.14, 0xd5d8d2, { b: 0.015 }), bx(`paint`, 21.85, 2.0, -23.6, 0.3, 0.6, 1.4, 0xc9cfcc, { b: 0.012 }), shade(`r`, 21.7, 0, -23.6, 0.55, 1.4, 0, 0.65));
    (dec(`p4`, 14.2, 1.95, -27.2, 0.62, 0.85, Math.PI / 2), dec(`n2`, 14.2, 1.9, -26.4, 0.32, 0.42, Math.PI / 2), dec(`clock`, 14.2, 2.8, -23.2, 0.42, 0.42, Math.PI / 2), dome(18, 3.4, -30), bin(15, -21.3, 0xa8231c), dec(`s_med`, 18, 2.6, -35.985, 1.6, 0.46, 0));
  }
  function decPlate(x, y, z0, a) {
    (bx(`plastic`, x, y - 0.004, z0, 0.32, 0.006, 0.165, 0xd4d3c8, { ry: a, b: 0.002 }), decF(`plateGA`, x, y + 0.001, z0, 0.31, 0.155, a));
  }
  function south() {
    Zc = `south`;
    // ---- cafeteria
    let cu = 0xcabf9f,
      cl = 0x96704f;
    (room4(-22, 1.82, 16.5, 31.82, cu, cl, { n: [[-9, 2.6]], s: [[-10, 2.6]], e: [[25, 2.4]] }), floorP(`vct`, -22, 1.82, 16.5, 31.82, 0, 0xc2b494, 0.45), ceilP(`act`, -22, 1.82, 16.5, 31.82, 3.9, 0xe0dccd, 0.9));
    (doorFrame(`x`, 32, -10, 2.6, 0.36, 0x4a4038), doorFrame(`z`, 2, 25, 2.4, 0.36, 0x4a4038));
    for (let x of [-18.6, -13.2, -7.8, -2.4]) for (let z0 of [19, 24.2, 29.4]) troffer(x, 3.9, z0, 1.15, [1, 0.93, 0.8], 10);
    let seats = { "-18.5,21": [[], [-0.7, 0.7], 1], "-14,25": [[], [], 1], "-18.5,29": [[], [0]], "-4.5,21": [[], [0]], "-4.5,29": [[-0.6], []], "-14,21": [[], [0.4]] };
    seats[`-18.5,21`] = [[0.7], [-0.7]];
    seats[`-14,25`] = [[0.6], [-0.6]];
    for (let x of [-18.5, -14, -4.5])
      for (let z0 of [21, 25, 29]) {
        if (x === -4.5 && z0 === 25) continue;
        let s = seats[x + `,` + z0] ?? [[], []];
        (mess(x, z0, 2.8, 0.95, `x`, [spread(s[0], 0.95), spread(s[1], 0.95)], 0.8, 0x9b9486), tray(x - 0.6, 0.773, z0 - 0.2, Math.PI), tray(x + 0.62, 0.773, z0 + 0.2, 0.06));
        (cy(`plastic`, x + 0.1, 0.83, z0, 0.03, 0.03, 0.11, 0xb8352a, { seg: 9 }), cy(`plastic`, x + 0.02, 0.83, z0 + 0.05, 0.03, 0.03, 0.11, 0xc9a02c, { seg: 9 }), bx(`paper`, x - 0.05, 0.8, z0 - 0.1, 0.12, 0.06, 0.12, 0xdad6c8, { ry: 0.4 }));
      }
    // serving line
    (bx(`steel`, -21.3, 0.46, 24.5, 0.98, 0.9, 9, 0xaeb4b6, { b: 0.015 }), bx(`steel`, -21.3, 0.93, 24.5, 1.06, 0.04, 9.1, 0xbcc2c4, { b: 0.012 }));
    for (let k = 0; k < 3; k++) rod(`steel`, [-20.68 + k * 0.09, 0.84, 20], [-20.68 + k * 0.09, 0.84, 29], 0.013, 0xc9ced0, 7);
    for (let k = 0; k < 6; k++) (bx(`steel`, -20.6, 0.8, 20.5 + k * 1.6, 0.3, 0.03, 0.03, 0xaeb4b6), bx(`paint`, -20.81, 0.45, 20.9 + k * 1.5, 0.01, 0.62, 1.3, 0x8a9092));
    for (let k = 0; k < 7; k++) {
      let z0 = 21 + k * 1.15,
        t = [0x7a4a20, 0xb8923c, 0x4c6428, 0xc9bb94, 0x7a2a1c, 0x9a6434, 0xd0c8b0][k];
      for (let s of [-1, 1]) (bx(`steel`, -21.3 + s * 0.3, 0.955, z0, 0.03, 0.03, 0.9, 0xd3d8da), bx(`steel`, -21.3, 0.955, z0 + s * 0.44, 0.6, 0.03, 0.03, 0xd3d8da));
      bx(`dark`, -21.3, 0.951, z0, 0.56, 0.004, 0.84, 0x1c1a16, { b: 0 });
      cloth(`plastic`, -21.3, 0.945, z0, 0.57, 0.85, 0.06, t, { fold: 0.5, f: 24 + (k % 3) * 16, n: 18 });
      rod(`steel`, [-21.2, 0.98, z0 + 0.2], [-20.95, 1.12, z0 + 0.32], 0.008, 0xd3d8da, 6);
    }
    for (let k = 0; k < 6; k++) rod(`steel`, [-21.55, 0.95, 20.2 + k * 1.72], [-21.55, 1.6, 20.2 + k * 1.72], 0.014, 0xc9ced0, 7);
    (bx(`steel`, -21.35, 1.62, 24.5, 0.55, 0.025, 8.8, 0xc3c9cb), bx(`glass`, -21.08, 1.42, 24.5, 0.012, 0.4, 8.6, 0xb8d0d0, { b: 0, rz: 0.25 }), bx(`emis`, -21.35, 1.6, 24.5, 0.06, 0.02, 8.2, 0xffd9a0), 0);
    for (let k = 0; k < 4; k++) lampAt(-21.3, 1.55, 21.4 + k * 2.1, 0, 0.9, 0.1, [1, 0.75, 0.45], 3.5, 0.0);
    (shade(`r`, -21.2, 0, 24.5, 1.1, 9, 0, 0.75), ocb(-21.85, -20.75, 0, 0.95, 20, 29));
    // kitchen kit behind: hood, urns, tray stacks, menu board
    (bx(`steel`, -21.72, 2.72, 24.5, 0.5, 0.5, 6, 0xaeb4b6, { b: 0.02 }), 0);
    for (let k = 0; k < 2; k++) (cy(`steel`, -21.3, 1.2, 28 + k * 0.44, 0.17, 0.17, 0.5, 0xc3c9cb, { seg: 18 }), cy(`dark`, -21.1, 1.03, 28 + k * 0.44, 0.015, 0.015, 0.06, 0x151515, { rz: Math.PI / 2, seg: 8 }));
    for (let e = 0; e < 14; e++) tray(-21.3, 0.952 + e * 0.02, 20.35, Math.PI / 2 + (rnd() - 0.5) * 0.05, 0);
    for (let k = 0; k < 3; k++) dec(`n3`, -21.985, 2.1, 22 + k * 2.5, 0.42, 0.55, Math.PI / 2);
    // commissary cage
    (bx(`paint`, -2, 0.5, 31.45, 3, 1.0, 0.7, 0x5a4a3a, { b: 0.015 }), bx(`steel`, -2, 1.02, 31.36, 3.1, 0.04, 0.86, 0xaab0b2, { b: 0.01 }), bx(`paint`, -2, 2.36, 31.45, 3.05, 0.16, 0.74, 0x46525a, { b: 0.015 }), bx(`dark`, -2, 1.7, 31.79, 2.9, 1.3, 0.02, 0x2e2a24, { b: 0 }));
    for (let s of [-1, 1]) bx(`paint`, -2 + s * 1.48, 1.7, 31.45, 0.08, 1.35, 0.7, 0x46525a);
    pat(`mesh`, [-0.55, 1.12, 31.12], [-2.9, 0, 0], [0, 1.18, 0], 3, 1, 0xa9b0b2);
    for (let j = 0; j < 3; j++) {
      bx(`steel`, -2, 1.12 + j * 0.4, 31.6, 2.86, 0.015, 0.32, 0x9aa1a4, { b: 0 });
      for (let k = 0; k < 14; k++) {
        let x = -3.32 + k * 0.2,
          t = pick([0x8c4238, 0xa08648, 0x445c6c, 0x566648, 0xb4b0a2, 0x5e4858, 0x9a6a44]),
          h = 0.13 + rnd() * 0.13;
        k % 4 === 2 ? cy(`plastic`, x, 1.13 + j * 0.4 + h / 2, 31.52, 0.05, 0.05, h, t, { seg: 10 }) : bx(`plastic`, x, 1.13 + j * 0.4 + h / 2, 31.52, 0.15, h, 0.1, t, { b: 0.008, ry: (rnd() - 0.5) * 0.2 });
      }
    }
    (bx(`emis`, -2, 2.27, 31.3, 2.4, 0.02, 0.05, 0xfff0d0), lampAt(-2, 2.24, 31.2, 1, 0, 0.2, [1, 0.9, 0.7], 4), dec(`s_store`, -2, 2.68, 31.8, 1.9, 0.54, Math.PI), shade(`r`, -2, 0, 31.45, 3, 0.7, 0, 0.75), ocb(-3.5, -0.5, 0, 1.04, 31, 31.82));
    (dec(`s_rec`, -10, 3.12, 31.8, 1.7, 0.49, Math.PI), dec(`s_yard`, 1.8, 3.12, 25, 1.7, 0.49, -Math.PI / 2), dec(`clock`, -6, 3.0, 31.8, 0.5, 0.5, Math.PI), dec(`p4`, -14.5, 2, 31.8, 0.62, 0.85, Math.PI), dec(`p1`, -16, 2, 31.8, 0.62, 0.85, Math.PI), dec(`p3`, 1.8, 2, 21, 0.62, 0.85, -Math.PI / 2), dec(`p6`, 1.8, 2, 19.4, 0.62, 0.85, -Math.PI / 2), dec(`p2`, -5, 2, 16.52, 0.62, 0.85, 0));
    (cam(1.7, 3.5, 17, -0.8), cam(-21.8, 3.5, 31, 2.4), bin(1.35, 27.2), bin(1.35, 27.9, 0x2f5a48), bin(-7, 16.95), vent(-16, 3.3, 16.52, 0, 0.9, 0.45), vent(-14, 3.3, 31.79, Math.PI, 0.9, 0.45), drain(-16.2, 23), dome(-8, 3.9, 24));
    for (let k = 0; k < 5; k++) bx(`paint`, -20.1, 0.003, 21 + k * 1.8, 0.09, 0.006, 1.8, 0xb8952e, { b: 0 });
    for (let i = 0; i < 9; i++) decF(`st` + (i % 3), -20 + rnd() * 21, 0.0075, 17.5 + rnd() * 13, 0.5 + rnd(), 0.5 + rnd(), rnd() * 6);

    // ---- rec room
    let ru = 0xbdb6b4,
      rl = 0x706c84;
    (room4(-22, 1.82, 32.18, 45, ru, rl, { n: [[-10, 2.6]] }), floorP(`vct`, -22, 1.82, 32.18, 45, 0, 0x8f7f72, 0.45), deck(-22, 1.82, 32.18, 45, 0x8b8c88));
    for (let x of [-19, -12.6, -6.2, -0.6]) for (let z0 of [35.4, 41.8]) strip(x, 3.72, z0, 1.6, `x`, 0.95, [1, 0.92, 0.78], { hang: 4.0, R: 9 });
    (duct(-21.8, 1.6, 3.66, 38.6, 38.6, 0.24), sprinkler(-21.8, 44, 1.6, 44, 3.78, 4));
    // pool table under its own lamp
    (bx(`wood`, -16, 0.72, 39, 2.62, 0.2, 1.42, 0x7a4a2c, { b: 0.02 }), bx(`fabric`, -16, 0.835, 39, 2.36, 0.02, 1.16, 0x1d5a3a, { b: 0 }));
    for (let s of [-1, 1]) (bx(`wood`, -16, 0.86, 39 + s * 0.65, 2.7, 0.07, 0.13, 0x8a5634, { b: 0.02 }), bx(`wood`, -16 + s * 1.28, 0.86, 39, 0.13, 0.07, 1.42, 0x8a5634, { b: 0.02 }), bx(`fabric`, -16, 0.865, 39 + s * 0.565, 2.3, 0.045, 0.05, 0x1d5a3a, { b: 0.015 }), bx(`fabric`, -16 + s * 1.19, 0.865, 39, 0.05, 0.045, 1.08, 0x1d5a3a, { b: 0.015 }));
    for (let a of [-1, 0, 1]) for (let b of [-1, 1]) cy(`dark`, -16 + a * 1.18, 0.862, 39 + b * 0.57, 0.062, 0.062, 0.074, 0x0b0b0b, { seg: 14 });
    for (let a of [-1, 1]) for (let b of [-1, 1]) (rev(`wood`, -16 + a * 1.1, 0, 39 + b * 0.52, [
      [0.055, 0],
      [0.065, 0.05],
      [0.05, 0.12],
      [0.085, 0.45],
      [0.075, 0.64],
    ], 12, 0x7a4a2c), 0);
    [0xb8921c, 0x1c3a8a, 0xa02020, 0x4a1f62, 0xb85a1c, 0x155c36, 0xdcd6c6, 0x141414].forEach((t, k) => ball(`gloss`, -15.35 + (k % 4) * 0.075 - (k > 3 ? 0.62 : 0), 0.875, 38.86 + ((k * 5) % 4) * 0.09, 0.029, t));
    (rod(`wood`, [-15.3, 0.89, 39.25], [-14.1, 0.92, 38.75], 0.01, 0xb08a5a, 6), shade(`r`, -16, 0, 39, 2.5, 1.3, 0, 0.75), ocb(-17.35, -14.65, 0.62, 0.88, 38.3, 39.7));
    (rev(`gloss`, -16, 2.25, 39, [
      [0.34, 0],
      [0.32, 0.05],
      [0.1, 0.22],
      [0.03, 0.26],
    ], 20, 0x1f4a34, { sx: 2.2 }), rod(`steel`, [-16, 2.5, 39], [-16, 3.98, 39], 0.008, 0x8a8f92, 5), bx(`emis`, -16, 2.28, 39, 0.9, 0.02, 0.3, 0xffe2b0), lampAt(-16, 2.24, 39, 0.4, 0, 0.75, [1, 0.85, 0.6], 5, 0));
    // cue rack
    (bx(`wood`, -21.96, 1.4, 37, 0.05, 1.2, 0.8, 0x7a4a2c), 0);
    for (let k = 0; k < 5; k++) rod(`wood`, [-21.9, 0.75, 36.7 + k * 0.15], [-21.9, 2.1, 36.7 + k * 0.15], 0.011, 0xb08a5a, 6);
    for (let [x, z0] of [
      [-9, 37],
      [-5, 40.5],
    ]) {
      (bx(`steel`, x, 0.76, z0, 1.3, 0.035, 1.3, 0x8d959a, { b: 0.012 }), bx(`paint`, x, 0.38, z0, 0.12, 0.74, 0.12, 0x4b5257, { b: 0.012 }), bx(`paint`, x, 0.012, z0, 0.34, 0.024, 0.34, 0x4b5257), bolts(x, 0.03, z0, 0.26, 0.26), shade(`r`, x, 0, z0, 1.1, 1.1, 0, 0.6), ocb(x - 0.65, x + 0.65, 0.73, 0.78, z0 - 0.65, z0 + 0.65));
      for (let k = 0; k < 4; k++) (stool(x + Math.sin(k * 1.571), z0 + Math.cos(k * 1.571)), k < 2 && bx(`paint`, x, 0.2, z0, k ? 2 : 0.06, 0.06, k ? 0.06 : 2, 0x4b5257));
      for (let k = 0; k < 14; k++) bx(`paper`, x - 0.4 + rnd() * 0.8, 0.78 + k * 0.0006, z0 - 0.4 + rnd() * 0.8, 0.062, 0.0015, 0.09, k % 3 ? 0xddd8c8 : 0x8a2a24, { ry: rnd() * 3, b: 0 });
      for (let k = 0; k < 8; k++) cy(`plastic`, x + 0.3 + (k % 2) * 0.05, 0.785 + (k >> 1) * 0.008, z0 + 0.35, 0.02, 0.02, 0.007, [0xa02424, 0x24407a][k % 2], { seg: 10 });
      cy(`plastic`, x - 0.45, 0.82, z0 + 0.4, 0.035, 0.03, 0.09, 0xc9c4b2, { seg: 10 });
    }
    // television in a wire guard
    (bx(`plastic`, -10, 2.2, 44.86, 2.05, 1.2, 0.07, 0x121314, { b: 0.015 }), dec(`tv`, -10, 2.2, 44.82, 1.95, 1.09, Math.PI, { m: `screen` }), bx(`paint`, -10, 2.2, 44.95, 0.5, 0.5, 0.1, 0x33393c), lampAt(-10, 2.2, 44.5, 0.6, 0, 0.12, [0.7, 0.85, 1], 6, 1));
    for (let s of [-1, 1]) (rod(`paint`, [-10 + s * 1.12, 1.52, 44.72], [-10 + s * 1.12, 2.88, 44.72], 0.012, 0x59656a, 6), rod(`paint`, [-11.12, 2.2 + s * 0.68, 44.72], [-8.88, 2.2 + s * 0.68, 44.72], 0.012, 0x59656a, 6));
    // benches facing it
    for (let z0 of [42, 43.2])
      for (let x of [-12, -10, -8]) {
        (bx(`plastic`, x, 0.445, z0, 1.5, 0.05, 0.4, 0x355468, { b: 0.02 }), shade(`r`, x, 0, z0, 1.4, 0.3, 0, 0.55), ocb(x - 0.75, x + 0.75, 0.42, 0.47, z0 - 0.2, z0 + 0.2));
        for (let s of [-1, 1]) (bx(`paint`, x + s * 0.55, 0.21, z0, 0.05, 0.42, 0.3, 0x3a4246), bx(`paint`, x + s * 0.55, 0.012, z0, 0.12, 0.024, 0.38, 0x3a4246));
      }
    // phone bank with privacy fins
    for (let k = 0; k < 3; k++) {
      let z0 = 35 + k * 1.6;
      (phone(1.8, 1.45, z0, -Math.PI / 2), bx(`steel`, 1.55, 1.35, z0 + 0.8, 0.54, 1.5, 0.03, 0x8b9396, { b: 0.012 }));
    }
    (bx(`steel`, 1.55, 1.35, 34.2, 0.54, 1.5, 0.03, 0x8b9396, { b: 0.012 }), dec(`s_bail`, 1.8, 2.45, 36.6, 1.5, 0.43, -Math.PI / 2));
    // tattoo corner, posters, shelf of games
    (bx(`wood`, -21.3, 0.78, 43.6, 0.9, 0.045, 1.5, 0x9a7a54), bx(`paint`, -21.65, 0.39, 43.6, 0.05, 0.76, 1.3, 0x3a4246), bx(`paint`, -20.95, 0.39, 44.25, 0.05, 0.76, 0.05, 0x3a4246), bx(`paint`, -20.95, 0.39, 42.95, 0.05, 0.76, 0.05, 0x3a4246), bx(`plastic`, -21.3, 0.83, 43.4, 0.16, 0.05, 0.1, 0x17181a, { b: 0.012 }), rod(`steel`, [-21.25, 0.84, 43.4], [-21.05, 0.82, 43.3], 0.006, 0xb5bbbd, 6), stool(-20.6, 44.3), shade(`r`, -21.3, 0, 43.6, 0.8, 1.4, 0, 0.6));
    for (let k = 0; k < 4; k++) cy(`plastic`, -21.5, 0.82, 43.9 + k * 0.07, 0.022, 0.022, 0.045, [0x14161a, 0x1c3a6a, 0x7a1f1c, 0x1f4a2c][k], { seg: 8 });
    for (let k = 0; k < 3; k++) dec(`tally`, -21.985, 1.7 + (k & 1) * 0.3, 43 + k * 0.5, 0.42, 0.26, Math.PI / 2, { rz: 3 - k * 3 });
    (bx(`wood`, -6.2, 0.55, 32.4, 1.6, 1.1, 0.36, 0x8a6846, { b: 0.012 }), bx(`dark`, -6.2, 0.6, 32.585, 1.5, 0.92, 0.01, 0x241a12, { b: 0 }), bx(`wood`, -6.2, 0.6, 32.6, 1.5, 0.025, 0.04, 0x8a6846), shade(`r`, -6.2, 0, 32.4, 1.6, 0.36, 0, 0.6));
    for (let k = 0; k < 10; k++) bx(`plastic`, -6.85 + (k % 5) * 0.32, 0.2 + (k > 4 ? 0.48 : 0), 32.61, 0.26, 0.06 + rnd() * 0.12, 0.08, pick([0x7a2a24, 0x27405a, 0xb0852c, 0x3c5a34]), { b: 0.006 });
    (dec(`p6`, -14, 2, 44.98, 0.7, 0.96, Math.PI), dec(`p5`, -6.4, 1.95, 44.98, 0.6, 0.82, Math.PI), dec(`p2`, -17, 2, 32.2, 0.62, 0.85, 0), dec(`p3`, -3, 2, 32.2, 0.62, 0.85, 0), dec(`clock`, -2, 3, 44.98, 0.45, 0.45, Math.PI), cam(1.7, 3.5, 44.6, -2.4), cam(-21.8, 3.5, 32.6, 0.8), bin(-1.6, 32.7), vent(-21.985, 3.3, 40, Math.PI / 2, 0.8, 0.4));
    for (let i = 0; i < 7; i++) decF(`st` + (i % 3), -20 + rnd() * 20, 0.0075, 33.5 + rnd() * 10, 0.5 + rnd(), 0.5 + rnd(), rnd() * 6);
  }
  function yard() {
    Zc = `yard`;
    let cw = 0x9a9890,
      cl = 0x8b8982,
      ch = 6,
      o = { nostripe: 1, nobase: 1, dado: 1.42 };
    (floorP(`asph`, 2.18, 36.02, 16.5, 52.02, 0, 0x8f8f8e, 1.0), 0);
    // tilt-up concrete perimeter with panel joints, buttresses and a steel cap; the jail's own block walls on the west and north
    (face(`x`, 16.5, 1, 2.18, 22.5, 0, 8.9, 0xa8a498, 0x78807e, [[9, 2.6]], { ...o, nostripe: 0 }), face(`x`, 16.58, 1, 22.5, 36.02, 0, ch, cw, cl, [], { ...o, m: `conc` }));
    (face(`x`, 52.02, -1, 2.18, 36.02, 0, ch, cw, cl, [], { ...o, m: `conc` }), face(`z`, 36.02, -1, 16.5, 52.02, 0, ch, cw, cl, [], { ...o, m: `conc` }));
    (face(`z`, 2.18, 1, 16.5, 45, 0, 6.1, 0xa8a498, 0x78807e, [[25, 2.4]], { ...o, nostripe: 0 }), face(`z`, 2.18, 1, 45, 52.02, 0, ch, cw, cl, [], { ...o, m: `conc` }));
    (bx(`conc`, 22.45, 4.45, 16.33, 0.2, 8.9, 0.52, 0x9d9b92, { b: 0.02 }), 0);
    bx(`paint`, 12.4, 8.95, 16.3, 20.6, 0.08, 0.6, 0x5a6266);
    for (let k = 0; k < 6; k++) (bx(`conc`, 5.5 + k * 5.6, 3, 51.9, 0.3, 6, 0.24, 0x8f8d86, { b: 0.03 }), bx(`conc`, 35.9, 3, 19 + k * 6, 0.24, 6, 0.3, 0x8f8d86, { b: 0.03 }));
    (bx(`conc`, 19.1, 6.06, 52.1, 34.2, 0.14, 0.5, 0x8f8d86, { b: 0.03 }), bx(`conc`, 36.1, 6.06, 34.3, 0.5, 0.14, 35.8, 0x8f8d86, { b: 0.03 }), bx(`conc`, 29.3, 6.06, 16.4, 13.6, 0.14, 0.5, 0x8f8d86, { b: 0.03 }), bx(`paint`, 2, 6.12, 30.7, 0.5, 0.08, 29, 0x5a6266), bx(`conc`, 2, 6.06, 48.6, 0.5, 0.14, 7, 0x8f8d86));
    for (let [x, z0, w, a] of [
      [19, 51.95, 34, 0],
      [35.95, 34.3, 35.4, 1],
      [29.2, 16.5, 13.4, 0],
      [2.05, 34, 35.5, 1],
    ]) {
      let P = (l, y, q = 0) => (a ? [x + q, y, z0 + l] : [x + l, y, z0 + q]),
        n = Math.round(w / 3),
        inw = a ? (x > 10 ? -1 : 1) : z0 > 30 ? -1 : 1;
      for (let i = 0; i <= n; i++) (rod(`galv`, P(-w / 2 + (w * i) / n, 6.1), P(-w / 2 + (w * i) / n, 7.6), 0.03, 0xffffff, 8), rod(`galv`, P(-w / 2 + (w * i) / n, 7.6), P(-w / 2 + (w * i) / n, 7.95, inw * 0.42), 0.02, 0xffffff, 6));
      (rod(`galv`, P(-w / 2, 7.55), P(w / 2, 7.55), 0.02, 0xffffff, 6), rod(`galv`, P(-w / 2, 6.2), P(w / 2, 6.2), 0.014, 0xffffff, 6));
      let p0 = P(-w / 2, 6.15),
        p1 = P(w / 2, 6.15);
      pat(`mesh`, p0, [p1[0] - p0[0], 0, p1[2] - p0[2]], [0, 1.42, 0], 10, 1, 0x9aa1a3);
      // razor coil: two crossed helices with flat barbs
      for (let c of [0, 1]) {
        let R0 = 0.3,
          m = Math.round(w * 3.2),
          q = [];
        for (let i = 0; i <= m * 3; i++) {
          let A = (i / 3) * 1.5708 * 1.33 * 1 + c * 3.14;
          q.push(P(-w / 2 + (w * i) / (m * 3), 7.92 + Math.sin(A) * R0, inw * 0.18 + Math.cos(A) * R0));
        }
        for (let i = 0; i < q.length - 1; i++) {
          rod(`steel`, q[i], q[i + 1], 0.0065, 0xb5bbbd, 3);
          i % 2 || bx(`steel`, q[i][0], q[i][1], q[i][2], a ? 0.05 : 0.012, 0.012, a ? 0.012 : 0.05, 0xd3d8da, { b: 0, rx: i, rz: i * 0.7 });
        }
      }
    }
    // court paint, worn through
    let ln = (x, z0, w, d) => {
      let n = Math.max(1, Math.round(Math.max(w, d) / 1.6));
      for (let i = 0; i < n; i++) (w > d ? bx(`paint`, x - w / 2 + ((i + 0.5) * w) / n, 0.003, z0, w / n, 0.006, d, 0xbdb7a4, { b: 0 }) : bx(`paint`, x, 0.003, z0 - d / 2 + ((i + 0.5) * d) / n, w, 0.006, d / n, 0xbdb7a4, { b: 0 }), 0);
    };
    pat(`paint`, [15.2, 0.0045, 23.4], [3.6, 0, 0], [0, 0, -5.6], 5, 6, 0x35566a);
    for (let q of [
      [17, 17.8, 14, 0.08],
      [17, 31, 14, 0.08],
      [10, 24.4, 0.08, 13.2],
      [24, 24.4, 0.08, 13.2],
      [15.2, 20.6, 0.08, 5.6],
      [18.8, 20.6, 0.08, 5.6],
      [17, 23.4, 3.6, 0.08],
    ])
      ln(...q);
    let arc = (R0, a0, a1, n) => {
      for (let i = 0; i < n; i++) {
        let a = a0 + ((i + 0.5) * (a1 - a0)) / n;
        bx(`paint`, 17 + Math.cos(a) * R0, 0.004, (R0 > 3 ? 18.6 : 23.4) + Math.sin(a) * R0, 0.08, 0.008, (Math.abs(a1 - a0) / n) * R0 + 0.01, 0xbdb7a4, { b: 0, ry: -a });
      }
    };
    (arc(1.8, 0, Math.PI, 18), arc(6.4, 0.06, Math.PI - 0.06, 40));
    // track lane between the cones
    for (let i = 0; i < z6pLap.length; i++) {
      let [a, b] = z6pLap[i],
        [c, d] = z6pLap[(i + 1) % z6pLap.length],
        l = Math.hypot(c - a, d - b);
      for (let k = 0; k < l / 1.4 - 0.6; k++) {
        let f = ((k + 0.5) * 1.4) / l;
        bx(`paint`, a + (c - a) * f, 0.003, b + (d - b) * f, 0.07, 0.006, 0.7, 0xb8952e, { b: 0, ry: Math.atan2(c - a, d - b) });
      }
      (rev(`plastic`, a, 0, b, [
        [0.0001, 0.006],
        [0.19, 0.006],
        [0.19, 0.03],
        [0.14, 0.04],
        [0.03, 0.44],
        [0.0001, 0.45],
      ], 16, 0xb84a14), cy(`plastic`, a, 0.27, b, 0.092, 0.07, 0.08, 0xd6d2c4, { seg: 16 }), shade(`r`, a, 0, b, 0.3, 0.3, 0, 0.6));
    }
    // hoop
    (cy(`paint`, 17, 1.75, 16.9, 0.09, 0.075, 3.5, 0x4a5256, { seg: 14 }), rod(`paint`, [17, 3.3, 16.9], [17, 3.35, 17.46], 0.05, 0x4a5256, 8), rod(`paint`, [17, 2.7, 16.9], [17, 3.1, 17.46], 0.035, 0x4a5256, 8), bx(`paint`, 17, 3.35, 17.48, 1.84, 1.14, 0.04, 0x5a6266, { b: 0.01 }), dec(`bb`, 17, 3.35, 17.506, 1.8, 1.1, 0), shade(`r`, 17, 0, 16.9, 0.3, 0.3, 0, 0.7));
    {
      let q = [],
        N0 = [];
      for (let i = 0; i <= 20; i++) q.push([17 + Math.cos(i * 0.31416) * 0.23, 3.02, 17.82 + Math.sin(i * 0.31416) * 0.23]);
      for (let i = 0; i < 20; i++) rod(`gloss`, q[i], q[i + 1], 0.011, 0xb0441a, 6);
      bx(`gloss`, 17, 3.02, 17.55, 0.14, 0.05, 0.1, 0xb0441a);
      for (let i = 0; i < 12; i++)
        for (let s of [-1, 1]) {
          let p = (y, r, a) => [17 + Math.cos(a) * r, y, 17.82 + Math.sin(a) * r],
            a = i * 0.5236;
          for (let j = 0; j < 3; j++) rod(`steel`, p(3.01 - j * 0.13, 0.225 - j * 0.03, a + s * j * 0.26), p(2.88 - j * 0.13, 0.195 - j * 0.03, a + s * (j + 1) * 0.26), 0.003, 0xc3c9cb, 3);
        }
      N0;
    }
    // bleachers
    for (let k = 0; k < 3; k++) {
      for (let j = 0; j < 2; j++) bx(`galv`, 33.45 + k * 0.75 + j * 0.3, 0.32 + k * 0.35, 30, 0.27, 0.045, 9, 0xffffff, { b: 0.012 });
      k && bx(`galv`, 33.25 + k * 0.75, 0.1 + k * 0.3, 30, 0.25, 0.03, 9, 0xdddddd);
    }
    for (let k = 0; k < 6; k++) {
      let z0 = 25.8 + k * 1.68;
      (rod(`galv`, [33.3, 0.04, z0], [35.6, 0.04, z0], 0.025, 0xffffff, 6), rod(`galv`, [33.4, 0.28, z0], [35.4, 0.98, z0], 0.025, 0xffffff, 6));
      for (let j = 0; j < 3; j++) rod(`galv`, [33.6 + j * 0.75, 0.04, z0], [33.6 + j * 0.75, 0.3 + j * 0.35, z0], 0.022, 0xffffff, 6);
    }
    (shade(`r`, 34.5, 0, 30, 2.3, 9, 0, 0.7), bench(27, 46, 0x24282c), bench(30, 46), 0);
    // concrete picnic tables
    for (let z0 of [40, 47]) {
      (bx(`conc`, 6, 0.74, z0, 1.9, 0.09, 1.0, 0xb3b1a8, { b: 0.02 }), bx(`conc`, 6, 0.35, z0, 0.3, 0.7, 0.6, 0xa5a39a, { b: 0.03 }), shade(`r`, 6, 0, z0, 1.7, 1.7, 0, 0.55), ocb(5.05, 6.95, 0.7, 0.78, z0 - 0.5, z0 + 0.5));
      for (let s of [-1, 1]) {
        bx(`conc`, 6, 0.435, z0 + s * 0.85, 1.8, 0.07, 0.34, 0xb3b1a8, { b: 0.02 });
        for (let e of [-0.6, 0.6]) bx(`conc`, 6 + e, 0.2, z0 + s * 0.85, 0.14, 0.4, 0.26, 0xa5a39a, { b: 0.02 });
      }
    }
    // guard tower
    let tx = 33.8,
      tz = 49.8,
      ts = 0x59625f;
    for (let a of [-1, 1]) for (let b of [-1, 1]) (bx(`paint`, tx + a * 1.35, 2.6, tz + b * 1.35, 0.18, 5.2, 0.18, ts, { b: 0.02 }), bx(`conc`, tx + a * 1.35, 0.15, tz + b * 1.35, 0.5, 0.3, 0.5, 0xa5a39a, { b: 0.03 }), bx(`paint`, tx + a * 1.35, 6.0, tz + b * 1.35, 0.1, 1.5, 0.1, ts), shade(`r`, tx + a * 1.35, 0, tz + b * 1.35, 0.5, 0.5, 0, 0.6));
    for (let e of [0, 1]) for (let s of [-1, 1]) for (let j = 0; j < 2; j++) {
      let p = (l, y) => (e ? [tx + s * 1.35, y, tz + l] : [tx + l, y, tz + s * 1.35]);
      (rod(`paint`, p(-1.35, 0.4 + j * 2.3), p(1.35, 2.6 + j * 2.3), 0.025, ts, 6), rod(`paint`, p(1.35, 0.4 + j * 2.3), p(-1.35, 2.6 + j * 2.3), 0.025, ts, 6));
    }
    (bx(`paint`, tx, 5.2, tz, 3.2, 0.14, 3.2, ts, { b: 0.02 }), bx(`galv`, tx, 6.85, tz, 3.7, 0.1, 3.7, 0xc9cccb, { b: 0.02 }), bx(`paint`, tx, 7.05, tz, 2.6, 0.3, 2.6, ts, { b: 0.1 }), bx(`emis`, tx, 6.78, tz, 0.8, 0.02, 0.16, 0x9a7a4a));
    for (let s of [-1, 1]) (bx(`paint`, tx + s * 1.4, 5.55, tz, 0.05, 0.6, 2.7, ts), bx(`paint`, tx, 5.55, tz + s * 1.4, 2.7, 0.6, 0.05, ts), bx(`glass`, tx + s * 1.4, 6.3, tz, 0.02, 0.92, 2.6, 0x7a98a0, { b: 0 }), bx(`glass`, tx, 6.3, tz + s * 1.4, 2.6, 0.92, 0.02, 0x7a98a0, { b: 0 }));
    for (let k = 0; k < 17; k++) rod(`paint`, [tx - 0.22, 0.3 + k * 0.29, tz - 1.5], [tx + 0.22, 0.3 + k * 0.29, tz - 1.5], 0.012, ts, 5);
    for (let s of [-0.22, 0.22]) rod(`paint`, [tx + s, 0.05, tz - 1.5], [tx + s, 5.3, tz - 1.5], 0.018, ts, 6);
    (cy(`paint`, tx - 1.75, 6.75, tz - 1.75, 0.2, 0.26, 0.34, 0x2d3335, { rx: -1.1, ry: 0.78, seg: 14 }), ball(`emis`, tx - 1.87, 6.68, tz - 1.87, 0.19, 0xfff0d0, 0.8));
    lampAt(tx - 2.1, 6.6, tz - 2.1, 0.3, 0, 11, [1, 0.9, 0.74], 40, 0.12, [-0.6, -0.5, -0.62]);
    // flood poles
    for (let [x, z0, s] of [
      [4, 50, -1],
      [24, 17.4, 1],
    ]) {
      (cy(`galv`, x, 3.6, z0, 0.12, 0.075, 7.2, 0xffffff, { seg: 12 }), bx(`conc`, x, 0.12, z0, 0.55, 0.24, 0.55, 0xa5a39a, { b: 0.03 }), bx(`paint`, x, 7.15, z0, 1.7, 0.08, 0.08, 0x4a5256), shade(`r`, x, 0, z0, 0.5, 0.5, 0, 0.6));
      for (let e of [-0.55, 0.55]) (bx(`paint`, x + e, 7.3, z0 + s * 0.1, 0.55, 0.42, 0.2, 0x3a4246, { rx: s * 0.75, b: 0.03 }), bx(`emis`, x + e, 7.23, z0 + s * 0.185, 0.47, 0.34, 0.02, 0xfff0d0, { rx: s * 0.75, b: 0 }));
      lampAt(x, 7.1, z0 + s * 0.4, 0.6, 0, 13, [1, 0.9, 0.72], 44, 0.15, [0, -0.6, s * 0.8]);
    }
    lampAt(20, 8.4, 17.2, 1, 0, 7, [1, 0.88, 0.68], 34, 0.1, [0, -0.5, 0.85]);
    (bx(`paint`, 20, 8.4, 16.75, 1.2, 0.3, 0.3, 0x3a4246, { rx: 0.6, b: 0.03 }), bx(`emis`, 20, 8.33, 16.92, 1.05, 0.02, 0.22, 0xfff0d0, { rx: 0.9, b: 0 }), rod(`paint`, [20, 8.45, 16.5], [20, 8.45, 16.75], 0.03, 0x3a4246, 6));
    for (let [x, z0, a] of [
      [6.5, 16.52, 0],
      [2.2, 21.5, 1],
      [2.2, 33, 1],
    ]) (bx(`paint`, x + (a ? 0.06 : 0), 3.5, z0 + (a ? 0 : 0.06), a ? 0.14 : 0.4, 0.24, a ? 0.4 : 0.14, 0x3a4246, { b: 0.03 }), bx(`emis`, x + (a ? 0.1 : 0), 3.37, z0 + (a ? 0 : 0.1), a ? 0.1 : 0.34, 0.02, a ? 0.34 : 0.1, 0xffd08a), lampAt(x + (a ? 0.35 : 0), 3.3, z0 + (a ? 0 : 0.35), 0, 0, 0.6, [1, 0.76, 0.42], 9, 0));
    // the fence section that can be cut: a steel gate frame with mesh over a service recess
    (bx(`dark`, 35.985, 1.25, 40, 0.02, 2.3, 1.7, 0x16181a, { b: 0 }), pat(`mesh`, [35.93, 0.1, 40.9], [0, 0, -1.8], [0, 2.3, 0], 2, 1, 0xa9b0b2));
    for (let s of [-1, 1]) (rod(`galv`, [35.93, 0.05, 40 + s * 0.92], [35.93, 2.45, 40 + s * 0.92], 0.028, 0xffffff, 8), rod(`galv`, [35.93, 1.25 + s * 1.18, 39.08], [35.93, 1.25 + s * 1.18, 40.92], 0.024, 0xffffff, 8));
    (dec(`keep`, 35.99, 2.0, 37.4, 1.1, 0.8, -Math.PI / 2), dec(`keep`, 14, 2.6, 52.0, 1.1, 0.8, Math.PI), dec(`keep`, 26, 2.6, 52.0, 1.1, 0.8, Math.PI), dec(`s_yard`, 9, 3.15, 16.525, 1.7, 0.49, 0), dec(`s_caf`, 2.2, 3.15, 25, 1.7, 0.49, Math.PI / 2), dec(`f_run`, 13.4, 2.1, 16.52, 2.2, 0.44, 0));
    (doorFrame(`x`, 16.25, 9, 2.6, 0.5, 0x3f4c52), 0);
    pipe(`galv`, [
      [2.24, 0.1, 29],
      [2.24, 5.9, 29],
    ], 0.05, 0xdddddd, 8);
    (bin(3.2, 27.4, 0x3a4a42), bx(`galv`, 2.4, 0.7, 35.5, 0.4, 1.3, 0.8, 0xffffff, { b: 0.02 }), shade(`r`, 2.4, 0, 35.5, 0.4, 0.8, 0, 0.6), cam(22, 5.6, 16.6, -0.3), cam(35.9, 5.4, 51, -2.3));
    for (let i = 0; i < 14; i++) decF(`st` + (i % 3), 4 + rnd() * 30, 0.0075, 18 + rnd() * 32, 1 + rnd() * 2, 1 + rnd() * 2, rnd() * 6);
    // weeds along the wall and in the joints
    for (let i = 0; i < 46; i++) {
      let w = i % 3,
        x = w === 0 ? 3 + rnd() * 32 : w === 1 ? 35.85 : 2.3 + rnd() * 0.1,
        z0 = w === 0 ? 51.85 : 18 + rnd() * 33;
      if (w && z0 > 23 && z0 < 27.5) continue;
      for (let k = 0; k < 6; k++) {
        let a = rnd() * 6.28,
          h = 0.08 + rnd() * 0.2;
        rod(`plastic`, [x, 0, z0], [x + Math.cos(a) * h * 0.5, h, z0 + Math.sin(a) * h * 0.5], 0.005, pick([0x4c5a2a, 0x6a6a34, 0x3c4a24]), 3);
      }
    }
  }
  /* ---------- lighting bake ---------- */
  const RB = [
      // name, x0,x1,y1,z0,z1, ambient rgb
      [`hall`, -22, 22, 8.35, -16, 16, 0.1, 0.099, 0.092],
      [`north`, -22, 22, 4.2, -20.5, -16.4, 0.109, 0.107, 0.100],
      [`north`, -22, -8, 4.2, -36, -20.5, 0.102, 0.091, 0.078],
      [`north`, -8, 4, 4.2, -36, -20.5, 0.109, 0.106, 0.097],
      [`north`, 4, 14, 3.4, -36, -20.5, 0.116, 0.106, 0.087],
      [`north`, 14, 22, 3.4, -36, -20.5, 0.131, 0.139, 0.141],
      [`south`, -22, 2, 3.9, 16.4, 32, 0.113, 0.103, 0.084],
      [`south`, -22, 2, 4.2, 32, 45, 0.096, 0.088, 0.081],
      [`yard`, 2, 36, 40, 16.4, 52.2, 0.006, 0.007, 0.01],
    ],
    roomAt = (zn, x, z0) => {
      for (let i = 0; i < RB.length; i++) {
        let r = RB[i];
        if (r[0] === zn && x > r[1] - 0.25 && x < r[2] + 0.25 && z0 > r[4] - 0.25 && z0 < r[5] + 0.25) return i;
      }
      return zn === `hall` ? 0 : zn === `north` ? 1 : zn === `south` ? 6 : 8;
    };
  function prepLights() {
    let by = RB.map(() => []);
    for (let l of lampsAll) {
      // same test as for vertices, so light never crosses a wall
      let zn = Math.abs(l.z) < 16.2 ? `hall` : l.z < 0 ? `north` : l.x > 2 ? `yard` : `south`,
        r = roomAt(zn, l.x, l.z);
      l.oc = occ
        .filter((b) => b[4] > b[1] && b[3] > l.x - l.R && b[0] < l.x + l.R && b[5] > l.z - l.R && b[2] < l.z + l.R && !(l.x > b[0] && l.x < b[3] && l.y > b[1] && l.y < b[4] && l.z > b[2] && l.z < b[5]))
        .flat();
      by[r].push(l);
    }
    return by;
  }
  function hit(o, x, y, z0, dx, dy, dz) {
    // does the segment p + t d (0..1) cross any box? o is a flat list of 7 numbers per box
    let ix = 1 / (dx || 1e-9),
      iy = 1 / (dy || 1e-9),
      iz = 1 / (dz || 1e-9);
    for (let i = 0; i < o.length; i += 7) {
      let a = (o[i] - x) * ix,
        b = (o[i + 3] - x) * ix,
        n = a < b ? a : b,
        f = a < b ? b : a;
      ((a = (o[i + 1] - y) * iy), (b = (o[i + 4] - y) * iy));
      (a < b ? (a > n && (n = a), b < f && (f = b)) : (b > n && (n = b), a < f && (f = a)));
      if (n > f) continue;
      ((a = (o[i + 2] - z0) * iz), (b = (o[i + 5] - z0) * iz));
      (a < b ? (a > n && (n = a), b < f && (f = b)) : (b > n && (n = b), a < f && (f = a)));
      if (n <= f && f > 0.0 && n < 0.985) return !0;
    }
    return !1;
  }
  function bakeB(b, by) {
    let P = b.P,
      N = b.N,
      n = P.length / 3,
      C = new Uint8Array(n * 4),
      D = new Int8Array(n * 3),
      out = b.z === `yard`,
      ao = (d, k, s) => 1 - k * Math.exp(-(d > 0 ? d : 0) / s);
    for (let i = 0; i < n; i++) {
      let nx = N[i * 3],
        ny = N[i * 3 + 1],
        nz = N[i * 3 + 2],
        x = P[i * 3] + nx * 0.035,
        y = P[i * 3 + 1] + ny * 0.035,
        z0 = P[i * 3 + 2] + nz * 0.035,
        ri = roomAt(b.z, x + nx * 0.3, z0 + nz * 0.3),
        r = RB[ri],
        up2 = ri === 0 && y > 3.55 && (Math.abs(x) > 13.1 || Math.abs(z0) < 2.5),
        fy = up2 ? 3.6 : 0,
        under = ri === 0 && y < 3.5 && Math.abs(x) > 13.2,
        top = under ? 3.38 : r[3],
        a = 1;
      ny < 0.9 && (a *= ao(y - fy, 0.42, 0.3));
      ny > -0.9 && (a *= ao(top - y, 0.3, 0.4));
      nx < 0.9 && (a *= ao(x - r[1], 0.36, 0.4));
      nx > -0.9 && (a *= ao(r[2] - x, 0.36, 0.4));
      nz < 0.9 && (a *= ao(z0 - r[4], 0.36, 0.4));
      nz > -0.9 && (a *= ao(r[5] - z0, 0.36, 0.4));
      if (ri === 0 && Math.abs(x) > 17) {
        let q = Math.abs(((((z0 + 15) % 6) + 6) % 6) - 0);
        ((q = Math.min(q, 6 - q) - 0.12), Math.abs(z0) < 14.9 && Math.abs(nz) < 0.9 && (a *= ao(q, 0.36, 0.35)));
      }
      let am = (out ? 1 : 0.52) * (0.78 + 0.22 * (ny < 0 ? 0.6 * -ny + 0.4 : 1)) * a * (under ? 0.6 : 1),
        R0 = r[6] * am,
        G0 = r[7] * am,
        B1 = r[8] * am,
        dx = nx * 0.05,
        dy = ny * 0.05 + 0.02,
        dz = nz * 0.05;
      for (let l of by[ri]) {
        let ex = l.x - x,
          ey = l.y - y,
          ez = l.z - z0,
          d2 = ex * ex + ey * ey + ez * ez;
        if (d2 > l.R * l.R) continue;
        let ns = l.dx + l.dz > 0.1 ? 2 : 1,
          sum = 0;
        for (let s = 0; s < ns; s++) {
          let o = ns > 1 ? (s ? 0.6 : -0.6) : 0,
            vx = ex + l.dx * o,
            vy = ey,
            vz = ez + l.dz * o,
            q2 = vx * vx + vy * vy + vz * vz,
            d = Math.sqrt(q2),
            c = (nx * vx + ny * vy + nz * vz) / d;
          c = (c + 0.08) / 1.08;
          if (c <= 0) continue;
          let e = l.dir ? -(vx * l.dir[0] + vy * l.dir[1] + vz * l.dir[2]) / d : vy / d;
          e = l.up + (1 - l.up) * (e > 0 ? e : 0);
          let w = 1 - d2 / (l.R * l.R),
            k = (c * e * w * w) / (0.6 + q2 * (out ? 0.09 : 0.35));
          if (k * l.I < 0.004) continue;
          if (k * l.I > 0.012 && l.oc.length && hit(l.oc, x, y, z0, vx, vy, vz)) k *= 0.06;
          sum += k;
        }
        sum *= (l.I / ns) * a;
        out && (sum /= 1 + sum * 1.1);
        ((R0 += sum * l.c[0]), (G0 += sum * l.c[1]), (B1 += sum * l.c[2]));
        let id = sum / Math.sqrt(d2);
        ((dx += ex * id), (dy += ey * id), (dz += ez * id));
      }
      ((C[i * 4] = clamp(Math.sqrt(R0 / 4) * 255 + 0.5, 0, 255)), (C[i * 4 + 1] = clamp(Math.sqrt(G0 / 4) * 255 + 0.5, 0, 255)), (C[i * 4 + 2] = clamp(Math.sqrt(B1 / 4) * 255 + 0.5, 0, 255)));
      if (out) {
        // how much sky this point sees, less near the walls
        let sk = (ny > 0 ? 0.55 + 0.45 * ny : 0.55 + 0.4 * ny) * a;
        ny > -0.9 && (sk *= 0.7 + 0.3 * clamp(Math.min(x - 2, 36 - x, z0 - 16.4, 52 - z0) / 5 + y / 7, 0, 1));
        C[i * 4 + 3] = clamp(sk * 255, 12, 255);
      }
      let dl = 126 / (Math.hypot(dx, dy, dz) || 1);
      ((D[i * 3] = dx * dl), (D[i * 3 + 1] = dy * dl), (D[i * 3 + 2] = dz * dl));
    }
    return [C, D];
  }
  /* small room with light strips: what metal and gloss paint reflect indoors */
  function envMap(G) {
    let s = new Un(),
      add = (w, h, d, x, y, z0, c, side = 0) => {
        let m = new z(new B(w, h, d), new hi({ color: new Bn(...c), side }));
        (m.position.set(x, y, z0), s.add(m));
      };
    add(20, 9, 20, 0, 1.5, 0, [0.42, 0.41, 0.38], 1);
    add(20, 0.1, 20, 0, -2.9, 0, [0.26, 0.255, 0.24]);
    for (let x of [-5, 0, 5]) for (let z0 of [-5, 3]) add(0.7, 0.1, 3.4, x, 5.6, z0, [5, 4.8, 4.4]);
    (add(0.1, 3, 9, -9.8, 0, 0, [0.07, 0.09, 0.1]), add(9, 3, 0.1, 0, 0, 9.8, [0.07, 0.09, 0.1]), add(0.1, 4.5, 1.6, 9.8, 0, 3, [0.02, 0.02, 0.02]), add(3, 4.5, 0.1, -3, 0, -9.8, [0.03, 0.03, 0.03]));
    let g = new Pc(G.renderer),
      t = g.fromScene(s, 0.03).texture;
    return (g.dispose(), s.children.forEach((m) => (m.geometry.dispose(), m.material.dispose())), t);
  }
  function build(G) {
    if (live) return;
    let t0 = performance.now(),
      pr = G.prison.root;
    ((seed = 7), (B0 = {}), (occ = []), (lampsAll = []), (AT = {}), (ax0 = ay0 = ah = 0), (actx = null));
    art();
    (hall(), north(), south(), yard());
    let t1 = performance.now();
    U.uSkyC.value ??= new Bn(0.05, 0.05, 0.05);
    materials();
    env ??= envMap(G);
    let t2 = performance.now(),
      by = prepLights();
    root = new R();
    ((root.name = `z6jail`), root.position.set(600, 0, 0));
    let nv = 0,
      nt = 0,
      M = {};
    for (let b of Object.values(B0)) {
      let k = b.z + `|` + (ALIAS[b.m] ?? b.m);
      let m = M[k];
      if (!m) M[k] = { m: ALIAS[b.m] ?? b.m, z: b.z, P: b.P, N: b.N, U: b.U, T: b.T, I: b.I };
      else {
        let o = m.P.length / 3;
        for (let a of [`P`, `N`, `U`, `T`]) for (let v of b[a]) m[a].push(v);
        for (let v of b.I) m.I.push(v + o);
      }
    }
    for (let b of Object.values(M)) {
      let n = b.P.length / 3,
        g = new Lr(),
        T = new Uint8Array(n * 3);
      for (let i = 0; i < n; i++) ((T[i * 3] = b.T[i] >> 16), (T[i * 3 + 1] = (b.T[i] >> 8) & 255), (T[i * 3 + 2] = b.T[i] & 255));
      g.setAttribute(`position`, new Sr(new Float32Array(b.P), 3));
      g.setAttribute(`normal`, new Sr(new Float32Array(b.N), 3));
      g.setAttribute(`uv`, new Sr(new Float32Array(b.U), 2));
      g.setAttribute(`aT`, new Sr(T, 3, !0));
      if (b.m !== `emis` && b.m !== `screen` && b.m !== `shade`) {
        let [C, D] = bakeB(b, by);
        (g.setAttribute(`aB`, new Sr(C, 4, !0)), g.setAttribute(`aD`, new Sr(D, 3, !0)));
      }
      g.setIndex(new Sr(n > 65535 ? new Uint32Array(b.I) : new Uint16Array(b.I), 1));
      g.computeBoundingSphere();
      let m = mats[b.m],
        q = new z(g, m);
      m.envMap !== void 0 && b.m !== `emis` && b.m !== `screen` && (m.envMap = env);
      ((q.name = `jail_` + b.z + `_` + b.m), (q.receiveShadow = b.z === `yard`), (q.castShadow = b.z === `yard` && [`conc`, `wall`, `paint`, `galv`, `plastic`].includes(b.m)));
      m.transparent && (q.renderOrder = b.m === `shade` ? 1 : b.m === `decal` ? 2 : 3);
      ((q.matrixAutoUpdate = !1), root.add(q), (nv += n), (nt += b.I.length / 3));
    }
    // the old boxes leave; pickups and the alarm beacons stay
    let keep = new Set(G.prison.lockdownBeaconMats),
      gone = [];
    pr.traverse((o) => {
      if (!o.isMesh || keep.has(o.material)) return;
      for (let q = o; q && q !== pr; q = q.parent) if (q.userData.live) return;
      gone.push(o);
    });
    for (let o of gone) (o.parent.remove(o), o.geometry.dispose());
    (pr.add(root), root.updateMatrixWorld(!0));
    root.traverse((o) => {
      o.isMesh && (o.updateMatrix(), o.updateMatrixWorld(!0));
    });
    (occ = []), (lampsAll = []), (B0 = {});
    live = { ms: [t1 - t0, t2 - t1, performance.now() - t2].map(Math.round), verts: nv, tris: nt, draws: root.children.length };
    return live;
  }
  let city = null;
  /* the city can't be seen from inside: skip drawing it until you step into the yard */
  function hideCity(G, off) {
    if (off && !city) {
      city = [];
      for (let c of G.scene.children) if (c.visible && [`StaticCityBatched`, `ExpandedOuterDistricts16x`, `PeachtreeTrafficCircle`, `OrganicBeltLineAndHills`, `DemoCityElevatedHighway`, `DemoCityHighwayTraffic`, `UrbanPropsPack`].includes(c.name)) (city.push(c), (c.visible = !1));
    } else if (!off && city) {
      for (let c of city) c.visible = !0;
      city = null;
    }
  }
  const SKY = {
    midnight: [0.028, 0.036, 0.06, 1, 0x0b0f16],
    dusk: [0.11, 0.11, 0.17, 0.75, 0x2c2c3c],
    sunset: [0.2, 0.155, 0.16, 0.25, 0x7a5c50],
    sunrise: [0.2, 0.19, 0.2, 0.15, 0x8f8078],
    overcast: [0.19, 0.215, 0.26, 0.04, 0x93a0ac],
  };
  let wasOut = null;
  /* once a frame, after the city's weather uniforms were written */
  function frame(G) {
    if (!G.inPrison) return;
    try {
      live || build(G);
    } catch (e) {
      (console.error(`jail visuals`, e), (live = { failed: !0 }));
    }
    let out = z6pRoom(G.playerX, G.playerZ) === `The Yard`,
      S = SKY[G.timeOfDay] ?? SKY.overcast,
      wx = G.weather === `storm` ? 0.5 : G.weather === `rain` ? 0.7 : 1,
      P = G.postPipeline,
      a = P?.atmospherePass;
    if (out !== wasOut) (P?.applyAtmosphereParams(), (wasOut = out), hideCity(G, !out));
    (U.uSkyC.value.setRGB(S[0] * wx, S[1] * wx, S[2] * wx), (U.uNightL.value = S[3]), (U.uLock.value = G.prisonRegime === `lockdown` ? 0.55 + 0.45 * Math.sin(G.breatheTime * 9.5) : 0));
    env && G.scene.environment !== env && !out && (G.scene.environment = env);
    out && G.scene.environment === env && (G.scene.environment = G.getUrbanEnvMap(G.timeOfDay));
    if (G.scene.fog) (G.scene.fog.color.setHex(out ? S[4] : 0x1a1b1a), (G.scene.fog.density = out ? 0.0035 : 0.0035));
    if (!out) (G.hemiLight.color.setHex(0xe6e0d2), G.hemiLight.groundColor.setHex(0x6e685c));
    else (G.hemiLight.color.setHex(0xb8c8d8), G.hemiLight.groundColor.setHex(0x5e5a54));
    // the city's sky update is skipped in here, so carry the dome along
    G.skyDomeMesh.position.set(G.camera.position.x, 0, G.camera.position.z);
    G.skyDomeMesh.visible = out || Math.abs(G.playerZ - 16.4) < 16;
    if (a) {
      let u = a.material.uniforms;
      u.uRain.value = u.uWet.value = 0;
      if (!out) ((u.uFogDensity.value = 0.0012), (u.uFogMax.value = 0.12), (u.uSunHaze.value = 0), (u.uFogSplit.value = 0), u.uFogColor.value.setHex(0x8a8a80), (a.volume.uniforms.uLampGain.value = 0));
    }
  }
  function exit(G) {
    (hideCity(G, !1), (wasOut = null), (G.scene.environment = G.getUrbanEnvMap(G.timeOfDay)), G.postPipeline?.applyAtmosphereParams());
  }
  function reset(G) {
    // development helper: throw the built meshes away so frame() makes them again
    (root?.parent?.remove(root), root?.children.forEach((q) => q.geometry.dispose()), (live = null), mats && Object.values(mats).forEach((m) => (m.map?.dispose(), m.normalMap?.dispose(), m.dispose())), env?.dispose());
  }
  return { frame, exit, reset, build, info: () => live, U, mats: () => mats, city: () => city };
})();
