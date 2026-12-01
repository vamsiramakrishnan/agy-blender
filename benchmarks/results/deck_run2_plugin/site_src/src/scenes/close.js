// close.js: Final slide — returns to the Evidence Bench vista, now ordered and illuminated
// along the full glowing blue Address Bus Rail, with the raw flood stowed neatly inside the Vault.
export default {
  id: 'close',
  world: 'bench',
  ambient: true,
  travel: 2.0,
  beats: [{ dur: 5, hold: 6 }],
  create(kit, w) {
    const from = kit.view(), to = kit.view();
    return {
      update(s) {
        w.rig.cover(18, 2, 0, 42);
        w.busShader.uniforms.uProgress.value = 1.0;
        w.busShader.uniforms.uTime.value = s.t;

        // Answer to the opening picture: the chaotic flood tower is fully stowed inside the Vault,
        // and the Address Ticket glides steadily down the illuminated Evidence Bus Rail!
        w.floodStack.group.visible = false;
        w.floodTag.visible = false;
        w.vaultTag.visible = false;
        w.rawMonolith.scale.y = 0.15;
        w.rawMonolith.position.y = 2.3 * 0.15;
        w.rawCap.visible = false;
        w.chutePlane.visible = true;
        w.chuteShader.uniforms.uActive.value = 0.65 + 0.18 * Math.sin(s.t * 2.2);
        w.chuteShader.uniforms.uTime.value = s.t;

        const glideX = 1.85 + 2.4 * ((s.t * 0.22) % 1);
        w.setTicket(glideX, 0, 0.05 * Math.sin(s.t * 2.5));

        w.views.close(from, s.aspect);
        w.views.close(to, s.aspect);
        to.eye.lerp(to.aim, 0.08);
        kit.move(w.camera, from, to, s.k(0, 0, 5));
        w.camera.position.x += s.pointer.x * 0.5;
        w.camera.position.y -= s.pointer.y * 0.2;
      },
    };
  },
};
