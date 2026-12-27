/* indoors is dry: the jail sits outside the rain map, so street puddles must be switched off by hand.
   Runs every frame from the jail update (the city's own weather update does not run in there); z6J.exit() gives them back on release */
function z6dry(G) {
  if (!G.inPrison) return;
  f0.uRain.value = 0;
  let u = G.postPipeline?.atmospherePass?.material.uniforms;
  u && (u.uWet.value = u.uRain.value = 0);
  if (G.postPipeline?.gradePass) G.postPipeline.gradePass.uniforms.uWetReflectBoost.value = 0;
  z6J.frame(G);
}
