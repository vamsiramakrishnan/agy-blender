// handoff.js — Scene 6: Cross-harness relay — 3 worker bays keep bulky transcripts local while Evidence Capsule glides overhead.
import * as THREE from 'three';
import { RELAY_POS } from '../worlds/desk.js';

const lerp = THREE.MathUtils.lerp;

export default {
  id: 'handoff',
  world: 'desk',
  ambient: true,
  beats: [
    { dur: 2.6, hold: 5.5 },
    { dur: 2.8, hold: 5.5 },
    { dur: 2.5, hold: 5.5 },
  ],
  create(kit, w) {
    const v0 = kit.view(), v1 = kit.view();
    return {
      update(s) {
        const rise = s.k(0, 0.2, 2.2);
        const glide = s.k(1, 0.15, 2.5);
        const seal = s.k(2, 0.15, 2.2);

        w.floodField.morph('vaulted', 'vaulted', 1);

        // Each worker bay's bulky private transcript grows inside its own pit and never crosses the rail
        w.bayStacks[0].grow(0.35 + 0.65 * rise);
        w.bayStacks[1].grow(0.25 + 0.75 * Math.max(rise * 0.5, glide));
        w.bayStacks[2].grow(0.2 + 0.8 * Math.max(glide * 0.4, seal));

        // Overhead GLSL relay rail pulses as the Evidence Capsule glides Bay 1 -> Bay 2 -> Bay 3
        w.relayMat.uniforms.uTime.value = s.t;
        w.relayMat.uniforms.uFlow.value = Math.max(0.2 * rise, glide);
        w.relayMat.uniforms.uDir.value = 1;

        const capX = RELAY_POS.x + lerp(-5.4, 5.4, glide);
        const capY = lerp(3.4, 4.35, rise) + 0.05 * Math.sin(s.t * 2.0);
        w.placeCapsule(capX, capY, RELAY_POS.z, 0, 0.95);
        w.placeClue(capX, capY + 0.8, RELAY_POS.z, 0, 0, 0, 0.82);

        // Beat 3: Task Ledger seals lock cleanly onto Bays 1, 2, 3
        for (let b = 0; b < 3; b++) {
          const u = Math.min(1, Math.max(0, seal * 1.6 - b * 0.28));
          const e = u * u * (3 - 2 * u);
          w.ledgerSeals[b].visible = e > 0.01;
          w.ledgerSeals[b].position.y = lerp(5.4, 4.08, e);
          w.ledgerSeals[b].scale.setScalar(Math.max(0.01, e));
        }

        w.views.handoff(v0, s.aspect);
        w.views.handoff(v1, s.aspect);
        v1.eye.x += 2.4;
        v1.aim.x += 1.6;
        kit.move(w.camera, v0, v1, 0.65 * glide + 0.35 * seal);
        w.camera.position.x += s.pointer.x * 0.55 + 0.14 * Math.sin(s.t * 0.4);
        w.camera.position.y -= s.pointer.y * 0.24;

        w.rig.cover(RELAY_POS.x, 2.2, RELAY_POS.z, 14);
      },
    };
  },
};
