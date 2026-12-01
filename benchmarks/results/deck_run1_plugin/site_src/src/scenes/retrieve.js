// retrieve.js — Scene 4: Pull 21 lines via handle -> earlier turns stay frozen (prefix cache) -> ctx def outline replaces whole file.
import * as THREE from 'three';
import { DESK_Y } from '../worlds/desk.js';

const lerp = THREE.MathUtils.lerp;

export default {
  id: 'retrieve',
  world: 'desk',
  ambient: true,
  beats: [
    { dur: 2.6, hold: 5.5 },
    { dur: 2.5, hold: 5.5 },
    { dur: 2.6, hold: 5.5 },
  ],
  create(kit, w) {
    const v0 = kit.view(), v1 = kit.view();
    return {
      update(s) {
        const pull = s.k(0, 0.2, 2.3);
        const lock = s.k(1, 0.2, 2.2);
        const defSwap = s.k(2, 0.2, 2.3);

        // Full log remains safely archived in the Vault
        w.floodField.morph('vaulted', 'vaulted', 1);

        // Evidence Capsule sits on Turn 1; retrieval rail streams packets from Vault to Turn 6
        w.placeCapsule(-4.8, DESK_Y, -0.35, -0.18, 1);
        w.placeClue(-4.8, DESK_Y + 0.84, -0.35, 0, -0.18, 0, 0.85);

        w.retrieveRail.visible = true;
        w.railMat.uniforms.uTime.value = s.t;
        w.railMat.uniforms.uFlow.value = 0.85;
        w.railMat.uniforms.uDir.value = -1;

        w.retrieveStream.group.visible = pull > 0.05;
        w.retrieveStream.flow(s.t, pull);

        // Beat 1: 21-line bounded slice glides out onto Turn 6 (x = 5.0)
        w.sliceCard.visible = pull > 0.01;
        w.sliceCard.position.set(lerp(6.4, 5.0, pull), DESK_Y + lerp(1.5, 0.02, pull), lerp(-2.4, 0.0, pull));
        w.sliceCard.scale.setScalar(Math.max(0.01, pull));

        // Beat 2: earlier turns (Turns 1-4) stay frozen under the crisp accent Prefix Lock Frame
        w.prefixSlabs.visible = true;
        w.prefixFrame.mesh.visible = lock > 0.01;
        w.prefixFrame.grow(lock);

        // Beat 3: towering raw file collapses as compact ctx def symbol outline rises cleanly
        w.rawFileTower.group.visible = s.beat >= 2 && defSwap < 0.96;
        w.rawFileTower.grow(1 - defSwap);

        w.outlineCard.visible = defSwap > 0.05;
        w.outlineCard.scale.setScalar(Math.max(0.01, defSwap));
        w.outlineCard.position.set(3.0, DESK_Y + 0.08 + 0.04 * Math.sin(s.t * 1.6), 0);

        w.views.retrieve(v0, s.aspect);
        w.views.retrieve(v1, s.aspect);
        v1.eye.lerp(v1.aim, 0.14);
        kit.move(w.camera, v0, v1, 0.45 * lock + 0.55 * defSwap);
        w.camera.position.x += s.pointer.x * 0.45 + 0.12 * Math.sin(s.t * 0.38);
        w.camera.position.y -= s.pointer.y * 0.22;

        w.rig.cover(2, 2, -2, 18);
      },
    };
  },
};
