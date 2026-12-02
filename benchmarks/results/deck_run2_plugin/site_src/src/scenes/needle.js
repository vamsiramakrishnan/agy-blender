// needle.js: Station 2 — Bounded Without Loss (Field-Needle eval receipt).
// Beat 0: Compare 302,628-token flood vs Head+Tail (1,219 LOST) vs Headroom (357 LOST) vs ctx run (531 KEPT + ADDRESS).
// Beat 1: Omission stays reversible — blue tether lights up to Disk Store and lifts a 21-line ctx get slice.
export default {
  id: 'needle',
  world: 'bench',
  ambient: true,
  beats: [
    { dur: 4.2, hold: 6 },
    { dur: 4.0, hold: 5 },
  ],
  create(kit, w) {
    const from = kit.view(), to = kit.view();
    return {
      update(s) {
        w.rig.cover(16, 1.5, 0, 15);
        w.busShader.uniforms.uTime.value = s.t;

        const pRise = s.k(0, 0.15, 3.0);
        const pGet = s.k(1, 0.3, 3.2);
        w.busShader.uniforms.uProgress.value = 0.28 + 0.08 * pGet;

        // Raw monolith and comparison pedestals rise cleanly in order
        const hRaw = Math.max(0.05, kit.ease(s.k(0, 0.1, 1.5)));
        w.rawMonolith.scale.y = hRaw;
        w.rawMonolith.position.y = 2.3 * hRaw;
        w.rawCap.visible = hRaw > 0.5;

        w.pedTrunc.scale.setScalar(Math.max(0.01, kit.ease(s.k(0, 0.6, 1.9))));
        w.pedHeadroom.scale.setScalar(Math.max(0.01, kit.ease(s.k(0, 1.1, 2.3))));
        w.sjGroup.scale.setScalar(Math.max(0.01, kit.ease(s.k(0, 1.6, 2.9))));

        // Beat 1: Tether activates and bounded 21-line ctx get slice rises from the store
        w.tether.visible = s.beat >= 1 && pGet > 0.05;
        w.tether.scale.z = Math.max(0.05, pGet);
        w.sliceCard.group.visible = s.beat >= 1 && pGet > 0.2;
        w.sliceCard.grow(s.k(1, 0.6, 3.0));
        w.sliceCard.mark([1], s.k(1, 1.8, 3.2));
        w.sliceCard.group.position.y = 3.55 + 0.55 * pGet + 0.03 * Math.sin(s.t * 2.2);

        // Motif ticket sits at Station 2
        w.setTicket(16.2 + 2.4 * pGet, 1, 0.04 * Math.sin(s.t * 2.5));

        w.views.needle(from, s.aspect);
        w.views.needle(to, s.aspect);
        to.aim.x += 0.9 * pGet;
        to.aim.y += 0.35 * pGet;
        to.eye.x += 1.1 * pGet;
        kit.move(w.camera, from, to, pGet * 0.85 + pRise * 0.15);
        w.camera.position.x += s.pointer.x * 0.28;
        w.camera.position.y -= s.pointer.y * 0.14;
      },
    };
  },
};
