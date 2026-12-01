// start.js — Scene 8: Return to the opening Prompt Desk — now completely clear, flood archived in the Vault, one Evidence Capsule linked by a quiet rail.
import * as THREE from 'three';
import { DESK_Y } from '../worlds/desk.js';

export default {
  id: 'start',
  world: 'desk',
  ambient: true,
  beats: [
    { dur: 2.8, hold: 5.5 },
    { dur: 2.4, hold: 6.5 },
  ],
  create(kit, w) {
    const v0 = kit.view(), v1 = kit.view();
    return {
      update(s) {
        const settle = s.k(0, 0.2, 2.4);
        const pulse = s.k(1, 0.15, 2.0);

        // Full 20,001-line log stays safely archived in the Vault behind the desk
        w.floodField.morph('vaulted', 'vaulted', 1);

        // Clean Prompt Desk: only the Evidence Capsule & Amber Clue sit on Turn 1
        w.placeCapsule(-4.2, DESK_Y, -0.35, -0.22 + 0.05 * Math.sin(s.t * 0.6), 1);
        w.placeClue(-4.2, DESK_Y + 0.86 + 0.03 * Math.sin(s.t * 1.6), -0.35, 0, -0.22, 0, 0.92);

        // Quiet pulse along the Address Rail proving omission stays reversible
        w.railMat.uniforms.uTime.value = s.t;
        w.railMat.uniforms.uFlow.value = 0.35 + 0.65 * pulse;
        w.railMat.uniforms.uDir.value = 1;

        w.views.finale(v0, s.aspect);
        w.views.finale(v1, s.aspect);
        v1.eye.lerp(v1.aim, 0.1);
        kit.move(w.camera, v0, v1, 0.35 * settle + 0.65 * pulse);
        w.camera.position.x += s.pointer.x * 0.5 + 0.14 * Math.sin(s.t * 0.35);
        w.camera.position.y -= s.pointer.y * 0.24 - 0.06 * Math.sin(s.t * 0.3);

        w.rig.cover(2, 2, -2, 22);
      },
    };
  },
};
