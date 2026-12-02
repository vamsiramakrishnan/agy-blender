// anchors.js — Scene 5: Mutable source stack shifts under edits -> bare coordinate fails silently -> content anchor relocates or refuses cleanly.
import * as THREE from 'three';
import { SOURCE_POS } from '../worlds/desk.js';

export default {
  id: 'anchors',
  world: 'desk',
  ambient: true,
  beats: [
    { dur: 2.5, hold: 5.5 },
    { dur: 2.6, hold: 6.0 },
    { dur: 2.8, hold: 6.0 },
  ],
  create(kit, w) {
    const v0 = kit.view(), v1 = kit.view();
    return {
      update(s) {
        const shift = s.k(0, 0.2, 2.2);
        const bare = s.k(1, 0.15, 2.1);
        const anchor = s.k(2, 0.15, 2.3);

        // Keep Vault filled in background for continuity
        w.floodField.morph('vaulted', 'vaulted', 1);

        // Beat 1: 3 lines insert at top, pushing the amber target slab down 3 slots
        // Beat 2: bare unanchored pointer stays at old coordinate (wrong grey slab)
        // Beat 3: blue content anchor tracks down onto the moved amber slab + refusal gate stops rewritten span
        w.poseSource(shift, bare, anchor, anchor);

        w.views.anchors(v0, s.aspect);
        w.views.anchors(v1, s.aspect);
        v1.eye.lerp(v1.aim, 0.1);
        kit.move(w.camera, v0, v1, 0.35 * bare + 0.65 * anchor);
        w.camera.position.x += s.pointer.x * 0.4 + 0.12 * Math.sin(s.t * 0.44);
        w.camera.position.y -= s.pointer.y * 0.22 - 0.06 * Math.sin(s.t * 0.36);

        w.rig.cover(SOURCE_POS.x + 1, 3.0, SOURCE_POS.z, 10);
      },
    };
  },
};
