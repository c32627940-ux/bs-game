/* tailored fit: pull the simulated cloth in toward the body and calm the folds.
   Puffers, cargos and anything labelled baggy keep their full cut. */
function z6fitAt(T, y) {
  if (y <= T[0][0]) return T[0];
  for (let i = 1; i < T.length; i++)
    if (y <= T[i][0]) {
      let a = T[i - 1],
        b = T[i],
        w = Yf(y, a[0], b[0]);
      return a.map((v, k) => v + (b[k] - v) * w);
    }
  return T[T.length - 1];
}
// y, half width, half depth, strength
// (a function, not a var: the crowd garments are built before this file's vars exist)
function z6fitTab() {
  return {
    hoodieTorso: [
      [-0.13, 0.2, 0.146, 0.6],
      [-0.05, 0.195, 0.143, 1],
      [0.06, 0.178, 0.133, 1],
      [0.16, 0.17, 0.128, 1],
      [0.28, 0.192, 0.137, 1],
      [0.38, 0.212, 0.142, 1],
      [0.45, 0.216, 0.138, 0.8],
      [0.52, 0.212, 0.125, 0],
    ],
    teeTorso: [
      [-0.14, 0.209, 0.158, 1],
      [-0.05, 0.202, 0.149, 1],
      [0.06, 0.181, 0.134, 1],
      [0.16, 0.171, 0.127, 1],
      [0.28, 0.193, 0.136, 1],
      [0.38, 0.213, 0.142, 1],
      [0.45, 0.217, 0.139, 0.8],
      [0.52, 0.214, 0.126, 0],
    ],
  };
}
function z6fit(name, p, nu, nv, id) {
  let T = z6fitTab()[name],
    arm = name === `hoodieArm` || name === `teeArm`,
    leg = name === `slim`;
  if (!T && !arm && !leg) return;
  let R = new Float32Array(nu * nv),
    S = new Float32Array(nu * nv),
    cx = [],
    cz = [];
  for (let j = 0; j < nv; j++) {
    let x = 0,
      z = 0;
    for (let i = 0; i < nu; i++) ((x += p[id(i, j)] / nu), (z += p[id(i, j) + 2] / nu));
    (cx.push(T ? 0 : x), cz.push(T ? 0 : z));
  }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) R[j * nu + i] = Math.hypot(p[id(i, j)] - cx[j], p[id(i, j) + 2] - cz[j]);
  // the broad shape without its folds
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      let s = 0,
        n = 0;
      for (let b = -8; b <= 8; b += 2)
        for (let a = -6; a <= 6; a += 2) {
          let J = Math.max(0, Math.min(nv - 1, j + b));
          ((s += R[J * nu + ((i + a + nu) % nu)]), n++);
        }
      S[j * nu + i] = s / n;
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      let q = id(i, j),
        k = j * nu + i,
        r = R[k],
        s = S[k],
        y = p[q + 1],
        x = p[q] - cx[j],
        z = p[q + 2] - cz[j],
        t = r,
        w = 1;
      if (r < 1e-5) continue;
      if (T) {
        let [, a, b, g] = z6fitAt(T, y),
          e = 1 / Math.pow(Math.pow(Math.abs(x / r) / a, 2.3) + Math.pow(Math.abs(z / r) / b, 2.3), 1 / 2.3);
        ((t = Math.min(s, e) + (r - s) * 0.42), (w = g));
      } else if (arm) {
        ((t = s * (name === `teeArm` ? 0.93 : 0.9) + (r - s) * 0.45), (w = Yf(-y, 0.05, 0.14) * (name === `teeArm` ? 1 : 1 - Yf(-y, 0.4, 0.44))));
      } else ((t = s * 0.93 + (r - s) * 0.5), (w = Yf(-y, 0.01, 0.12) * (1 - 0.6 * Yf(-y, 0.7, 0.78))));
      let m = 1 + (Math.min(t / r, 1.02) - 1) * w;
      ((p[q] = cx[j] + x * m), (p[q + 2] = cz[j] + z * m));
    }
}
