// flood.js — Scene 1: Clean Prompt Desk -> 20,001-line burst -> 302,628 tokens riding every turn.
import * as THREE from 'three';
import { DESK_Y } from '../worlds/desk.js';

const lerp = THREE.MathUtils.lerp;

export default {
  id: 'flood',
  world: 'desk',
  ambient: true,
  beats: [
    { dur: 2.4, hold: 5.5 },
    { dur: 2.8, hold: 5.5 },
    { dur: 2.8, hold: 6.0 },
  ],
  create(kit, w) {
    const v0 = kit.view(), v1 = kit.view();
    return {
      update(s) {
        const burst = s.k(1, 0.25, 2.5);
        const clone = s.k(2, 0.25, 2.5);

        if (s.beat === 0) {
          w.floodField.morph('hidden', 'hidden', 0);
          // Quiet single cue pulsing gently on Turn 1 before pytest explodes
          const pulse = 0.85 + 0.15 * Math.sin(s.t * 2.2);
          w.placeClue(-5.0, DESK_Y + 0.12 + 0.04 * Math.sin(s.t * 1.8), 0, 0, s.t * 0.2, 0, pulse);
        } else if (s.beat === 1) {
          w.floodField.morph('hidden', 'turn1', burst);
          // The quiet amber clue emerges halfway up the Turn-1 pile (L14,238)
          w.placeClue(-4.15, DESK_Y + lerp(0.12, 2.55, burst), 1.38, 0.12 * burst, 0.28, 0, 1);
        } else {
          w.floodField.morph('turn1', 'resident', clone);
          // The clue remains trapped in the middle of the massive 6-turn flood
          w.placeClue(lerp(-4.15, -1.0, clone), lerp(DESK_Y + 2.55, DESK_Y + 2.3, clone), lerp(1.38, 1.55, clone), 0.1, 0.2, 0, 1);
        }

        // Camera glides gently from opening vista to slightly wider flood framing
        w.views.vista(v0, s.aspect);
        w.views.floodWide(v1, s.aspect);
        const camMix = s.beat < 2 ? 0.12 * s.k(0, 0, 2.4) + 0.25 * burst : 0.37 + 0.63 * clone;
        kit.move(w.camera, v0, v1, camMix);
        w.camera.position.x += s.pointer.x * 0.65 + 0.18 * Math.sin(s.t * 0.4);
        w.camera.position.y -= s.pointer.y * 0.32 - 0.08 * Math.sin(s.t * 0.32);

        w.rig.cover(2, 2, -2, 22);
      },
    };
  },
};
