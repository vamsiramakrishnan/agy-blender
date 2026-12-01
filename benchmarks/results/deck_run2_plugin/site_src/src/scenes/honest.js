// honest.js: Station 6 — Receipts Before Promises.
// Beat 0: DeepSWE 8-task Haiku 60-turn (177 vs 54 committed tests) + Task Ledger typed recovery ($0.48 vs $0.84, -43%).
// Beat 1: Honest boundary — 3-task live canary ($0.67 native vs $0.92 wrapped): small bounded tasks can stay native.
export default {
  id: 'honest',
  world: 'bench',
  ambient: true,
  beats: [
    { dur: 4.2, hold: 6 },
    { dur: 4.2, hold: 6 },
  ],
  create(kit, w) {
    const from = kit.view(), to = kit.view();
    return {
      update(s) {
        w.rig.cover(80, 1.5, 0, 16);
        w.busShader.uniforms.uTime.value = s.t;

        const pDeep = s.k(0, 0.2, 2.8);
        const pCanary = s.k(1, 0.3, 3.0);
        w.busShader.uniforms.uProgress.value = 0.90 + 0.08 * pCanary;

        // Pair 1 & Pair 2 rise in Beat 0
        w.barPlain.set(s.k(0, 0.15, 1.6));
        w.barWrapped.set(s.k(0, 0.65, 2.4));
        w.barFixed.set(s.k(0, 1.1, 2.5));
        w.barLedger.set(s.k(0, 1.5, 2.9));

        // Pair 3 (honest canary boundary) rises in Beat 1
        w.barCanaryNative.set(s.k(1, 0.25, 2.1));
        w.barCanarySj.set(s.k(1, 0.85, 2.8));

        w.setTicket(80.0, 5, 0.04 * Math.sin(s.t * 2.4));

        w.views.honest(from, s.aspect);
        w.views.honest(to, s.aspect);
        to.aim.x += 1.0 * pCanary;
        to.eye.x += 1.2 * pCanary;
        kit.move(w.camera, from, to, pCanary * 0.85 + pDeep * 0.15);
        w.camera.position.x += s.pointer.x * 0.28;
        w.camera.position.y -= s.pointer.y * 0.14;
      },
    };
  },
};
