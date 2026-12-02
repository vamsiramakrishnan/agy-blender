// trap.js — Scene 2: Head+tail truncation drops L14,238; loud ERRORs survive; 5-strategy comparison bars.
import * as THREE from 'three';
import { DESK_Y } from '../worlds/desk.js';

const lerp = THREE.MathUtils.lerp;

export default {
  id: 'trap',
  world: 'desk',
  ambient: true,
  beats: [
    { dur: 2.5, hold: 5.5 },
    { dur: 2.6, hold: 5.5 },
    { dur: 2.8, hold: 6.0 },
  ],
  create(kit, w) {
    const v0 = kit.view(), v1 = kit.view();
    return {
      update(s) {
        const trunc = s.k(0, 0.2, 2.2);
        const loud = s.k(1, 0.2, 2.2);
        const showBars = s.k(2, 0.2, 2.4);

        w.addressRail.visible = false;
        w.trapGroup.visible = showBars < 0.35;
        w.floodField.morph('turn1', 'truncated', trunc);
        w.floodField.mesh.visible = showBars < 0.35;

        // Shear gates clamp inward around Turn 1 head & tail
        w.headGate.position.set(-5.0, DESK_Y + 1.3, lerp(-2.2, -1.05, trunc));
        w.tailGate.position.set(-5.0, DESK_Y + 1.3, lerp(2.2, 1.05, trunc));

        // Two loud ERROR towers shoot up in Beat 2
        w.loudErrors.visible = loud > 0.01;
        w.loudErrors.scale.set(1, Math.max(0.01, loud), 1);

        // Beat 3: 5 bounded strategy bars rise on the right of the desk
        w.trapBars.group.visible = showBars > 0.01;
        w.trapBars.grow(showBars);
        w.dropMarks.visible = showBars > 0.45;
        for (let i = 0; i < 4; i++) {
          const topY = w.trapBars.tops[i];
          w.dropMarks.children[i * 2].position.y = topY + 0.12;
          w.dropMarks.children[i * 2 + 1].position.y = topY + 0.12;
        }

        // The Quiet Amber Clue (L14,238):
        // Beat 1: drops out of the truncated middle; Beat 2: lies abandoned below; Beat 3: sits ONLY atop Straitjacket's bar!
        if (s.beat < 2) {
          const dropY = lerp(DESK_Y + 2.4, DESK_Y + 0.22, trunc);
          const driftZ = lerp(0.1, 2.15, loud);
          w.placeClue(-4.85, dropY, driftZ, trunc * 0.35, 0.4 + 0.15 * Math.sin(s.t * 0.9), 0, 1);
        } else {
          // Straitjacket bar is index 4: local x = 4 * 0.68 * 1.55 + 0.34 = 4.556
          const sjX = 0.2 + 4 * 0.68 * 1.55 + 0.34;
          const sjTop = DESK_Y + w.trapBars.tops[4] + 0.24 + 0.05 * Math.sin(s.t * 2.1);
          w.placeClue(lerp(-4.85, sjX, showBars), lerp(DESK_Y + 0.22, sjTop, showBars), lerp(2.15, 0.15, showBars), 0, 0.2 * Math.sin(s.t * 0.7), 0, 1);
        }

        w.views.trap(v0, s.aspect);
        w.views.trapBars(v1, s.aspect);
        kit.move(w.camera, v0, v1, showBars);
        w.camera.position.x += s.pointer.x * 0.45 + 0.12 * Math.sin(s.t * 0.45);
        w.camera.position.y -= s.pointer.y * 0.24;

        w.rig.cover(lerp(-2, 2, showBars), 2, 0, 14);
      },
    };
  },
};
