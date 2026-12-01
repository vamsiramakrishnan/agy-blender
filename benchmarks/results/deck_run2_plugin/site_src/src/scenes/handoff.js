// handoff.js: Station 5 — Multi-Harness Collaboration via the Append-Only Task Ledger.
// Beat 0: Three harness booths (Claude, Codex, Antigravity + 4 more ACP); forwarded conversation wall collapses.
// Beat 1: Glowing address tickets (run:, L6:7@anchor, verified:) glide along the shared Task Ledger rail.
// Beat 2 (swap): Deterministic Steward gate rises while each harness raises its own Model/Auth/Tools shield.
export default {
  id: 'handoff',
  world: 'bench',
  ambient: true,
  beats: [
    { dur: 4.0, hold: 5 },
    { dur: 4.4, hold: 5 },
    { dur: 4.4, hold: 6 },
  ],
  create(kit, w) {
    const from = kit.view(), to = kit.view();
    return {
      update(s) {
        w.rig.cover(64, 1.5, 0, 16);
        w.busShader.uniforms.uTime.value = s.t;

        const pBreak = s.k(0, 0.8, 3.2);
        const pGlide = s.k(1, 0.2, 3.4);
        const pSteward = s.k(2, 0.25, 3.2);

        w.busShader.uniforms.uProgress.value = 0.74 + 0.10 * pGlide + 0.04 * pSteward;

        // Beat 0: Chaotic forwarded conversation bridge drops & collapses out of the way
        w.chatBridge.visible = pBreak < 0.96;
        w.chatBridge.position.y = 1.45 - 1.3 * pBreak * pBreak;
        w.chatBridge.rotation.z = -0.14 * pBreak;
        w.chatBridge.scale.setScalar(Math.max(0.01, 1 - pBreak));

        // Beat 1+: Glowing blue address tickets glide smoothly along the Task Ledger rail
        w.ledgerStream.group.visible = s.beat >= 1;
        w.ledgerStream.flow(s.t, pGlide);

        w.handoffTickets.forEach((t, i) => {
          t.visible = s.beat >= 1 && pGlide > 0.08;
          // Periodic glide along [-3.3, +3.3] driven purely by s.t + pGlide
          const phase = ((s.t * 0.22 + i / 3) % 1);
          const xPos = -3.4 + 6.8 * phase;
          const edge = Math.min(1, Math.min(phase, 1 - phase) / 0.12);
          t.position.set(xPos, 0.04 * Math.sin(s.t * 3 + i), 0);
          t.scale.setScalar(Math.max(0.01, pGlide * edge));
        });

        // Beat 2: Deterministic Steward monolith rises + each harness displays its OWN MODEL / AUTH / TOOLS shield
        w.stewardGroup.visible = s.beat >= 2 && pSteward > 0.05;
        w.stewardGroup.scale.set(1, Math.max(0.01, pSteward), 1);
        w.shields.forEach((sh, i) => {
          const sp = s.k(2, 0.5 + i * 0.35, 2.2 + i * 0.35);
          sh.visible = sp > 0.05;
          sh.scale.setScalar(Math.max(0.01, sp));
        });

        w.setTicket(67.8, s.beat >= 2 ? 5 : 4, 0.04 * Math.sin(s.t * 2.5));

        w.views.handoff(from, s.aspect);
        w.views.handoff(to, s.aspect);
        to.eye.lerp(to.aim, 0.08);
        to.aim.y += 0.25 * pSteward;
        kit.move(w.camera, from, to, pGlide * 0.5 + pSteward * 0.5);
        w.camera.position.x += s.pointer.x * 0.3;
        w.camera.position.y -= s.pointer.y * 0.15;
      },
    };
  },
};
