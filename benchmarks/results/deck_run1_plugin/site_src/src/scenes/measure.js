// measure.js — Scene 7: Honest receipts — small canary cost caveat ($0.67 -> $0.92) vs DeepSWE test progress (177 vs 54, 367 vs 294).
import * as THREE from 'three';
import { MEASURE_POS } from '../worlds/desk.js';

export default {
  id: 'measure',
  world: 'desk',
  ambient: true,
  beats: [
    { dur: 2.2, hold: 5.5 },
    { dur: 2.6, hold: 6.0 },
    { dur: 2.8, hold: 6.0 },
  ],
  create(kit, w) {
    const v0 = kit.view(), v1 = kit.view();
    return {
      update(s) {
        const intro = s.k(0, 0.1, 2.0);
        const canary = s.k(1, 0.15, 2.2);
        const deepswe = s.k(2, 0.15, 2.4);

        w.floodField.morph('vaulted', 'vaulted', 1);

        // Beat 1: stage ready with a crisp amber clue tile sitting on the plinth as scale mark
        // Beat 2: Canary bars rise ($0.67 native vs $0.92 wrapped — honest small-task caveat)
        // Beat 3: DeepSWE bars tower beside them (54 vs 177 capped; 294 vs 367 uncapped)
        w.canaryBars.grow(canary);
        w.deepsweBars.grow(deepswe);

        const localX = s.beat < 2 ? -4.3 + 0.92 * 1.45 + 0.46 : -0.6 + 3 * 0.92 * 1.52 + 0.46;
        const markerX = MEASURE_POS.x - localX;
        const markerY = s.beat < 2
          ? 0.48 + (canary > 0.01 ? w.canaryBars.tops[1] + 0.16 : 0.12)
          : 0.48 + w.deepsweBars.tops[3] + 0.22;
        w.placeClue(markerX, markerY + 0.04 * Math.sin(s.t * 1.8), MEASURE_POS.z - 0.1, 0, 0.15 * Math.sin(s.t * 0.6), 0, 0.85 * Math.max(0.4, intro));

        w.views.measure(v0, s.aspect);
        w.views.measure(v1, s.aspect);
        v1.eye.lerp(v1.aim, 0.1);
        kit.move(w.camera, v0, v1, 0.3 * canary + 0.7 * deepswe);
        w.camera.position.x += s.pointer.x * 0.48 + 0.12 * Math.sin(s.t * 0.38);
        w.camera.position.y -= s.pointer.y * 0.22;

        w.rig.cover(MEASURE_POS.x, 2.2, MEASURE_POS.z, 12);
      },
    };
  },
};
