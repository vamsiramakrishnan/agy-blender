// flood.js: Station 1 — Capture Once.
// Beat 0: 20,001-line failing test log floods in; crimson residency tower swells.
// Beat 1: Head-and-tail truncation drops the middle rows, losing the quiet clue at L14,238.
// Beat 2: ctx run captures full log into the Evidence Vault and emits a 531-token digest + address ticket.
export default {
  id: 'flood',
  world: 'bench',
  ambient: true,
  beats: [
    { dur: 4.2, hold: 5 },
    { dur: 4.2, hold: 5 },
    { dur: 4.5, hold: 5 },
  ],
  create(kit, w) {
    const from = kit.view(), to = kit.view();
    return {
      update(s) {
        w.rig.cover(0, 1.5, 0, 14);
        w.busShader.uniforms.uTime.value = s.t;

        const pFlood = s.k(0, 0.2, 3.2);
        const pTrunc = s.k(1, 0.4, 3.0);
        const pVault = s.k(2, 0.3, 3.4);

        w.busShader.uniforms.uProgress.value = 0.14 + 0.10 * pVault;

        // Beat 0: log lines grow in & residency tower swells; fade out cleanly as Vault captures them in Beat 2
        w.logLines.group.visible = pVault < 0.85;
        w.logLines.grow(pFlood);
        // Highlight L14238 (index 4) during Beat 1 before/as it drops
        w.logLines.mark([4], s.beat >= 1 ? 1 : 0);
        w.logLines.drop([2, 3, 4, 5], s.beat === 1 ? pTrunc : s.beat >= 2 ? 1 : 0);

        // Residency stack rises in Beat 0, shrinks down into the Vault in Beat 2
        const stackShare = pFlood * (1 - 0.82 * pVault);
        w.floodStack.grow(Math.max(0.08, stackShare));
        w.floodTag.visible = pVault < 0.5;
        w.vaultTag.visible = true;

        // Truncation warning appears on Beat 1 and clears on Beat 2
        w.truncWarn.visible = s.beat === 1 && pTrunc > 0.45;

        // Beat 2: Vault intake energizes, digest card grows, address ticket slides onto rail
        w.chutePlane.visible = s.beat >= 2;
        w.chuteShader.uniforms.uActive.value = pVault * (0.75 + 0.2 * Math.sin(s.t * 3.0));
        w.chuteShader.uniforms.uTime.value = s.t;

        w.digestLines.group.visible = s.beat >= 2 && pVault > 0.15;
        w.digestLines.grow(s.k(2, 0.8, 3.2));
        w.digestLines.mark([0, 1], s.k(2, 1.6, 3.2));

        // Address ticket shifts from Vault face onto the bus rail
        w.setTicket(2.45 * (1 - pVault) + 1.4 * pVault, 0, 0.04 * Math.sin(s.t * 2.5));

        // Camera subtly reframes from the log flood toward the Vault
        w.views.flood(from, s.aspect);
        w.views.flood(to, s.aspect);
        to.aim.x += 0.75 * pVault;
        to.eye.x += 0.9 * pVault;
        to.eye.z -= 0.45 * pTrunc;
        kit.move(w.camera, from, to, Math.max(pTrunc * 0.4, pVault));
        w.camera.position.x += s.pointer.x * 0.28;
        w.camera.position.y -= s.pointer.y * 0.14;
      },
    };
  },
};
