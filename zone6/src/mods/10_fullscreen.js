/* fullscreen: let Escape reach the game's menus where the browser allows it (hold Escape to leave) */
async function z6esc() {
  try {
    document.fullscreenElement && (await navigator.keyboard?.lock?.([`Escape`]));
  } catch {}
}
/* big screens: lower the render resolution a step when the frame rate stays low */
var z6slow = 0;
function z6adapt(G, fps) {
  if (G.isSoftwareGl || G.phase !== `playing` || document.hidden || fps < 4) return void (z6slow = 0);
  z6slow = fps < 38 ? z6slow + 1 : 0;
  let k = G.z6res ?? 1;
  if (z6slow < 9 || k <= 0.56) return;
  z6slow = -6;
  G.z6res = Math.max(0.55, k * 0.86);
  G.handleResize();
}
