// intro.js: Title slide — the Evidence Bench vista: overflowing 302,628-token raw log tower
// beside the compact Evidence Vault and the glowing Address Ticket on the rail.
export default {
  id: 'intro',
  world: 'bench',
  ambient: true,
  beats: [{ dur: 5, hold: 5 }],
  create(kit, w) {
    const from = kit.view(), to = kit.view();
    return {
      update(s) {
        w.rig.cover(0, 1.5, 0, 16);
        w.busShader.uniforms.uProgress.value = 0.14;
        w.busShader.uniforms.uTime.value = s.t;

        // Subtle living hover on the Address Ticket + faint vault intake glow
        w.vaultTag.visible = true;
        w.chutePlane.visible = true;
        w.chuteShader.uniforms.uActive.value = 0.35 + 0.15 * Math.sin(s.t * 2.1);
        w.chuteShader.uniforms.uTime.value = s.t;
        w.setTicket(0.2 + 0.35 * Math.sin(s.t * 0.9), 0, 0.04 * Math.sin(s.t * 2.4));

        // Slow architectural push into the bench vista
        w.views.intro(from, s.aspect);
        w.views.intro(to, s.aspect);
        to.eye.lerp(to.aim, 0.12);
        kit.move(w.camera, from, to, s.k(0, 0, 5));
        w.camera.position.x += s.pointer.x * 0.35;
        w.camera.position.y -= s.pointer.y * 0.16;
      },
    };
  },
};
