// separate.js — Scene 3: Separate evidence from the prompt -> 20,001 lines file into Vault -> 531-token Capsule & handle.
import * as THREE from 'three';
import { DESK_Y } from '../worlds/desk.js';

const lerp = THREE.MathUtils.lerp;

export default {
  id: 'separate',
  world: 'desk',
  ambient: true,
  beats: [
    { dur: 2.8, hold: 5.5 },
    { dur: 2.6, hold: 5.5 },
    { dur: 2.4, hold: 5.5 },
  ],
  create(kit, w) {
    const vVault = kit.view(), vClose = kit.view();
    return {
      update(s) {
        const archive = s.k(0, 0.15, 2.5);
        const capIn = s.k(1, 0.2, 2.2);
        const handleOn = s.k(2, 0.15, 2.1);

        // Beat 1: the chaotic 302k-token flood lifts off the Prompt Desk and files neatly onto the 5 Vault shelves
        w.floodField.morph('resident', 'vaulted', archive);

        // Beat 2: the precision Evidence Capsule descends cleanly onto Turn 1 with the Amber Clue locked inside
        const capScale = Math.max(0.001, capIn);
        w.placeCapsule(-4.2, DESK_Y + (1 - capIn) * 1.4, -0.35, -0.25 + 0.06 * Math.sin(s.t * 0.7), capScale);

        // The Amber Clue rises out of the flood and seats right beside/atop the Capsule receipt window
        const clueX = lerp(-1.0, -4.2, archive);
        const clueY = lerp(DESK_Y + 2.3, DESK_Y + 0.88 + 0.04 * Math.sin(s.t * 1.8), Math.max(archive, capIn));
        const clueZ = lerp(1.5, -0.35, archive);
        w.placeClue(clueX, clueY, clueZ, 0, -0.25, 0, 1);

        // Beat 3: Address Rail lights up with GLSL pulse & Vault ruler ticks out to prove reversible omission
        w.railMat.uniforms.uTime.value = s.t;
        w.railMat.uniforms.uFlow.value = Math.max(0.15 * capIn, handleOn);
        w.railMat.uniforms.uDir.value = 1;

        w.vaultRuler.mesh.visible = handleOn > 0.01;
        w.vaultRuler.grow(handleOn);

        w.views.vault(vVault, s.aspect);
        w.views.capsuleClose(vClose, s.aspect);
        // Push closer to the Capsule on Beat 2, pull slightly back to take in Vault + Rail + Capsule on Beat 3
        const camP = capIn * 0.65 - handleOn * 0.35;
        kit.move(w.camera, vVault, vClose, Math.max(0, camP));
        w.camera.position.x += s.pointer.x * 0.55 + 0.14 * Math.sin(s.t * 0.42);
        w.camera.position.y -= s.pointer.y * 0.25;

        w.rig.cover(4, 3, -5, 19);
      },
    };
  },
};
