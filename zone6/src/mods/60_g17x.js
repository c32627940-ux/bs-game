/* Glock 17X: peanut butter tan frame and slide, red binary trigger */
var z6tanC = new Map();
function z6tan(f) {
  let k = z6tanC.get(f);
  if (k) return k;
  let c = (m, hex, o) => {
      let n = m.clone();
      return (n.color.setHex(hex), Object.assign(n, o), n);
    },
    red = c(f.gangAnodized, 0xc0201c, { metalness: 0.55, roughness: 0.36 });
  red.userData = { preserveSkin: !0 };
  k = {
    ...f,
    darkPolymer: c(f.darkPolymer, 0x9c8462, { roughness: 0.82, envMapIntensity: 0.3 }),
    bluedSteel: c(f.bluedSteel, 0xb39c7a, { metalness: 0.28, roughness: 0.52, envMapIntensity: 0.5 }),
    redTrig: red,
  };
  z6tanC.set(f, k);
  return k;
}
