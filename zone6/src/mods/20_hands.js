/* ===== hands, wrists and sleeves ===== */
var z6hRig = { make: null, fps: null };
/* the simulated sleeves were ballooning over the hand: relax the forearm and close the cuff on the wrist */
function z6hTaper(name, p) {
  if (name !== `hoodieArm` && name !== `puffArm`) return;
  let S = F.smoothstep;
  for (let q = 0; q < p.length; q += 3) {
    let y = -p[q + 1],
      k = 1 - 0.13 * S(y, 0.17, 0.33) - 0.07 * S(y, 0.33, 0.44) + 0.04 * S(y, 0.462, 0.482);
    ((p[q] *= k), (p[q + 2] = -0.003 * S(y, 0.4, 0.5) + p[q + 2] * k));
  }
}
/* first-person arm: the shoulder-to-wrist meshes of the third-person body, same scale as the hand,
   turned so the wrist is the origin and the forearm runs along +z; two bones, forearm and upper arm */
var z6hFore = 0.2,
  z6hUp = 0.3;
function z6hArmGeo(name) {
  let key = `z6h` + name,
    g = z6cC.get(key);
  if (g) return g;
  g = (name === `skin` ? z6lArmGeo() : z6cGeo(name, 1)).clone();
  let p = g.getAttribute(`position`),
    n = g.getAttribute(`normal`),
    c = 0.8,
    r = name === `teeArm` ? 0.71 : c,
    si = new Uint8Array(p.count * 4),
    sw = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    let y = p.getY(i),
      z = (y + 0.502) * c,
      e = 0.242 * c;
    z = z < e ? (z / e) * z6hFore : z6hFore + ((z - e) / (0.44 * c - e)) * z6hUp;
    (p.setXYZ(i, p.getX(i) * r, -p.getZ(i) * r, z), n.setXYZ(i, n.getX(i), -n.getZ(i), n.getY(i)));
    let w = F.smoothstep(z, z6hFore - 0.045, z6hFore + 0.045);
    ((si[i * 4 + 1] = 1), (sw[i * 4] = 1 - w), (sw[i * 4 + 1] = w));
  }
  g.setAttribute(`skinIndex`, new Tr(si, 4));
  g.setAttribute(`skinWeight`, new Tr(sw, 4));
  g.boundingSphere = null;
  return (z6cC.set(key, g), g);
}
/* a joint at the wrist bone: hand and forearm bend apart instead of moving as one stick */
function z6hWrist(t, h, n) {
  let wr = new R();
  (wr.position.copy(h.position), t.add(wr));
  h.traverse((o) => {
    let b = o.isMesh && o.userData.blend;
    b && b.length < 3 && o.geometry.getAttribute(`aFx`) && b.push({ node: wr, w: (x, y) => F.smoothstep(y, -0.012, 0.02) });
  });
  return wr;
}
function z6hSleeve(wr, sd, jail) {
  let el = new R();
  (el.position.set(0, 0, z6hFore), wr.add(el), (wr.userData.el = el));
  let sk = new Hi([wr, el], [new on(), new on().makeTranslation(0, 0, -z6hFore)]),
    mk = (name, mat) => {
      let m = new Li(z6hArmGeo(name), mat);
      ((m.scale.x = sd), m.updateMatrix(), m.bind(sk, m.matrix.clone()), (m.frustumCulled = !1), (m.receiveShadow = !0), (m.userData.sd = sd), wr.add(m));
      return m;
    },
    m = mk(`skin`, z6lArmMat(sd));
  /* short sleeve on the upper arm: jail issue orange, or the tee being worn */
  m.userData.tee = mk(`teeArm`, jail ? z6hJumpMat() : z6cFpsMat());
  return m;
}
/* the player's current top decides what covers the forearm; called whenever clothes change */
function z6hDress() {
  let r = z6hRig.fps;
  if (!r || r.busy) return;
  r.busy = !0;
  let k = z6lTop(z6L.top),
    bare = k.kind === `tee` || k.kind === `jersey`,
    M = z6cLast && z6cLast[0],
    puff = !!k.puff;
  for (let m of [r.w, r.fe]) {
    if (bare) {
      let q = m.userData;
      ((m.geometry = z6hArmGeo(`skin`)), (m.material = z6lArmMat(q.sd)), M && (q.tee.material = M.teeS));
    } else ((m.geometry = z6hArmGeo(puff ? `puffArm` : `hoodieArm`)), (m.material = puff && M ? M.puff : z6cFpsMat()));
    m.userData.tee.visible = bare;
  }
  /* jewellery hugs the wrist: on skin above the wrist bone, or just peeking out of the cuff */
  (r.D.scale.setScalar(0.6), r.ie.scale.setScalar(0.62));
  let zz = bare ? 0.014 : -0.009;
  (r.D.position.set(0, 0, zz), r.ie.position.set(0, 0, zz));
  r.busy = !1;
}
/* seat the palm on the outside of the grip so the fingers wrap round it, not through it */
function z6hGrip() {
  return (z6hRig.grip ??= new L(0.012, 0.002, -0.015));
}
var z6hv = { M: new on(), W: new L(), S: new L(), P: new L(), u: new L(), d: new L(), Z: new L(0, 0, 1), q: new It(), p: new L(), s: new L() };
/* two-bone reach from an off-screen shoulder to each wrist; the forearm points at the elbow */
function z6hAim(A, cam) {
  let { M, W, S, P, u, d, Z, q, p, s } = z6hv;
  for (let k = 0; k < 2; k++) {
    let wr = A.wrists[k],
      sd = k ? 1 : -1;
    M.identity();
    for (let o = wr.parent; o && o !== cam; o = o.parent) (o.updateMatrix(), M.premultiply(o.matrix));
    W.copy(wr.position).applyMatrix4(M);
    S.set(sd * 0.2, -0.44, 0.04);
    let a = z6hFore,
      b = z6hUp,
      D = Math.max(0.12, u.copy(S).sub(W).length()),
      c0 = Math.min(0.9, (a * a - b * b + D * D) / (2 * a * D));
    u.normalize();
    (P.set(sd * 0.5, -1, 0.05), P.addScaledVector(u, -P.dot(u)).normalize());
    d.copy(u)
      .multiplyScalar(c0)
      .addScaledVector(P, Math.sqrt(1 - c0 * c0));
    (M.decompose(p, q, s), d.applyQuaternion(q.invert()));
    /* a wrist only folds so far */
    let c = Math.acos(F.clamp(d.z, -1, 1)),
      m = 0.95;
    if (c > m) {
      let l = Math.hypot(d.x, d.y) || 1;
      (d.set((d.x / l) * Math.sin(m), (d.y / l) * Math.sin(m), Math.cos(m)));
    }
    wr.quaternion.setFromUnitVectors(Z, d);
    /* upper arm from the elbow back to the shoulder, off screen, as long as it needs to be */
    let el = wr.userData.el;
    (wr.updateMatrix(), M.multiply(wr.matrix), u.copy(S).applyMatrix4(M.invert()).sub(el.position));
    ((el.scale.z = Math.max(0.7, u.length() / z6hUp)), el.quaternion.setFromUnitVectors(Z, u.normalize()));
  }
}
/* polished metal held 30 cm from the lens caught the sun and bloomed like a bulb: broader highlight, rolled off below the bloom knee */
function z6hMetal(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (let m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m.isMeshStandardMaterial || m.userData.z6h || (m.metalness < 0.3 && !(m.clearcoat > 0.3))) continue;
      m.userData = { ...m.userData, z6h: !0, __rm: !0 };
      m.roughness = Math.max(m.roughness, m.metalness > 0.3 ? 0.3 : 0.14);
      m.envMapIntensity = Math.min(m.envMapIntensity, 1);
      m.clearcoat !== void 0 && (m.clearcoat = Math.min(m.clearcoat, 0.5));
      let f = m.onBeforeCompile,
        k = m.customProgramCacheKey();
      m.onBeforeCompile = function (e, r) {
        f.call(this, e, r);
        e.fragmentShader = e.fragmentShader.replace(
          `#include <opaque_fragment>`,
          `{ vec3 z6e=totalEmissiveRadiance,z6c=outgoingLight-z6e; float z6l=max(z6c.r,max(z6c.g,z6c.b)); if(z6l>.55) z6c*=(.55+.4*(1.-exp(-(z6l-.55)*.8)))/z6l; outgoingLight=z6c+z6e; }
#include <opaque_fragment>`,
        );
      };
      m.customProgramCacheKey = () => k + `|z6h`;
      m.needsUpdate = !0;
    }
  });
}
/* third-person watch: wraps the wrist it is on instead of floating round the sleeve */
function z6hWatch(el, n, et, hero, long, gold) {
  let bare = hero ? [`tee`, `jersey`].includes(z6lTop(z6L.top).kind) : !long,
    y = bare ? -0.222 : -0.246,
    a = bare ? 0.0315 : 0.0245,
    c = bare ? 0.0375 : 0.0305,
    b = new z(new V(1, 1, 0.017, 28), gold),
    f = new z(new V(0.0175, 0.0175, 0.01, 18), new es({ color: 1054244, roughness: 0.16, metalness: 0.24, clearcoat: 0.9, envMapIntensity: 0.7 })),
    r = new z(new V(0.0195, 0.0195, 0.007, 20), gold);
  (b.scale.set(a * et, 1, c * et), b.position.set(0, y, -0.001));
  f.rotation.z = r.rotation.z = Math.PI / 2;
  (f.position.set(n * (a + 0.0025) * et, y, -0.003), r.position.set(n * (a + 0.0005) * et, y, -0.003));
  el.add(b, f, r);
}
/* ---- jail: same hands, bare forearms, a proper short jumpsuit sleeve ---- */
var z6hJM = null;
function z6hJumpMat() {
  return (z6hJM ??= z6cMat(`twill`, { a: 0xc4490d, b: 0xc4490d, rough: 1, ns: 0.8, sheen: 0.25, fuzz: 0.25, side: 2, wear: 0.4 }));
}
function z6hJail(G) {
  let A = z6hRig.make(G.playerGang, G.textures.fabricNormal, G.textures.skinNormal, G.textures.fabricRoughness, !0),
    root = new R(),
    mk = (arm) => {
      let g = new R();
      (arm.position.set(0, 0.008, -0.16), arm.rotation.set(0, 0, 0), g.add(arm), root.add(g));
      return g;
    },
    L0 = mk(A.leftArm),
    R0 = mk(A.rightArm),
    k = L_(0.95);
  (k.position.set(0.008, -0.006, -0.02), k.rotation.set(-0.1, 0.1, 0), (k.visible = !1), A.rightHand.add(k));
  A.applyGripPose(`fist`);
  root.visible = !1;
  return { root, wrists: A.wrists, leftArm: L0, rightArm: R0, shankMesh: k, cashProp: A.cashProp, applyHandPose: A.applyGripPose };
}
