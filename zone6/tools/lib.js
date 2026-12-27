// loaded into page: helpers
window.T={
 g(){return window.__z6},
 start(gang='westend',tod='midnight'){const g=T.g();const s=__x('z6Shop.store');s.chars[gang]=JSON.parse(JSON.stringify(__x('z6L')));g.startGame(gang,tod);T.adv(1);for(let i=0;i<6&&g.activeCutscene;i++){g.skipCutscene();T.adv(.3)} g.deploySwoopTimer=0;return g.phase},
 adv(s){const g=T.g();for(let t=0;t<s;t+=.05)g.update(.05)},
 // freeze sim and place camera
 look(x,y,z,tx,ty,tz,fov=60){const g=T.g();g.__upd??=g.update;g.update=()=>{};g.camera.position.set(x,y,z);g.camera.fov=fov;g.camera.updateProjectionMatrix();g.camera.up.set(0,1,0);g.camera.lookAt(tx,ty,tz);g.camera.updateMatrixWorld(true);},
 live(){const g=T.g();delete g.update},
};
