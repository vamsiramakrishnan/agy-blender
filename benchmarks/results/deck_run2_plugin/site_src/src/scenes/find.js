// find.js: Station 3 — Find Code Fast (Trigram & symbol index).
// Beat 0: 868-file repo matrix synced by custom GLSL trigram scan plane in 45 ms.
// Beat 1: Matrix collapses to 6 candidate files + real ctx def output for parse_ref with live anchor.
export default {
  id: 'find',
  world: 'bench',
  ambient: true,
  beats: [
    { dur: 4.2, hold: 5 },
    { dur: 4.5, hold: 5 },
  ],
  create(kit, w) {
    const from = kit.view(), to = kit.view();
    return {
      update(s) {
        w.rig.cover(32, 1.5, 0, 14);
        w.busShader.uniforms.uTime.value = s.t;

        const pScan = s.k(0, 0.2, 3.6);
        const pDef = s.k(1, 0.2, 3.5);
        w.busShader.uniforms.uProgress.value = 0.44 + 0.08 * pDef;

        // Beat 0: 868-file matrix sweeps with luminous GLSL trigram scan plane
        w.repoField.show(Math.max(0.05, s.k(0, 0.0, 1.4)));
        w.repoField.morph('repo', 'hits', pDef);

        w.scanPlane.visible = true;
        const sweep = s.beat === 0
          ? -3.4 + 5.6 * ((s.t * 0.45) % 1)
          : -3.4 + 5.6 * pScan;
        w.scanPlane.position.x = sweep;
        w.scanShader.uniforms.uOpacity.value = s.beat === 0 ? 0.9 : (1 - pDef) * 0.9;
        w.scanShader.uniforms.uTime.value = s.t;

        // Beat 1: 6 blue candidate tiles lock into place + ctx def card grows cleanly above
        w.hitTiles.visible = s.beat >= 1 && pDef > 0.4;
        w.hitTiles.scale.setScalar(Math.max(0.01, s.k(1, 1.2, 2.5)));
        w.candTag.visible = s.beat >= 1 && pDef > 0.55;

        w.defLines.group.visible = s.beat >= 1 && pDef > 0.25;
        w.defLines.grow(s.k(1, 0.8, 3.3));
        w.defLines.mark([1, 3], s.k(1, 2.0, 3.5));

        w.setTicket(31.2 + 0.5 * pDef, 2, 0.04 * Math.sin(s.t * 2.4));

        w.views.find(from, s.aspect);
        w.views.find(to, s.aspect);
        to.eye.lerp(to.aim, 0.1);
        kit.move(w.camera, from, to, s.beat === 0 ? pScan * 0.4 : 0.4 + 0.6 * pDef);
        w.camera.position.x += s.pointer.x * 0.25;
        w.camera.position.y -= s.pointer.y * 0.14;
      },
    };
  },
};
