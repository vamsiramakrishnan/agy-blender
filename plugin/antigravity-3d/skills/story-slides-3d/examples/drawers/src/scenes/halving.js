// "Every look halves what is left": the same place as the last scene, so its entrance has nowhere to take the camera.
// Beat 1: three more looks, each in the middle of what the last one left: a quarter of the cabinet, an eighth, a
// sixteenth. Beat 2: the camera goes in to where the lamp has drawn in, while the last looks are made between
// neighbours, and the wanted drawer stays open with its card up. Beat 3: back out. One drawer in the accent in a
// cabinet in the shade, the first picture answered, and on the desk a row for every look.
import * as THREE from 'three';
import { LOOKS } from '../worlds/room.js';

const lerp = THREE.MathUtils.lerp;
const BEATS = [{ dur: 8, hold: 5 }, { dur: 10, hold: 6 }, { dur: 4, hold: 9 }];
// How far a stretch of a beat has run, 0..1, evenly (the room eases each look itself): from `from` to `to` seconds.
const during = (s, beat, from, to) => Math.min(1, Math.max(0, (s.p[beat] * BEATS[beat].dur - from) / (to - from)));
// The first scene made one look; this scene's first beat makes THEN more, and its second beat the rest.
const THEN = 3;

export default {
  id: 'halving',
  world: 'room',
  travel: 0.6, // the camera is already there: only the words change
  ambient: true,
  beats: BEATS,
  create(kit, w) {
    const whole = kit.view(), near = kit.view();
    return {
      update(s) {
        const close = s.k(1, 1.2, 7.6) * (1 - s.k(2, 0, 3.4));
        w.views.whole(whole, s.aspect);
        w.views.near(near, s.aspect);
        kit.move(w.camera, whole, near, close);
        w.camera.position.x += (s.pointer.x * 0.2 + 0.05 * Math.sin(s.t * 0.3)) * lerp(1, 0.15, close);
        w.camera.position.y -= s.pointer.y * 0.1 * lerp(1, 0.15, close);
        // the shadow box closes in with the camera, onto the wanted drawer
        w.rig.cover(lerp(0.2, w.HERE.x, close), lerp(1.2, w.HERE.y, close), lerp(1, 0.2, close), 4.6 * Math.pow(1.2 / 4.6, close));
        w.look(1 + THEN * during(s, 0, 0.6, 7.4) + (LOOKS.length - 1 - THEN) * during(s, 1, 0.6, 8.8));
      },
    };
  },
};
