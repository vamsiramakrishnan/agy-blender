// "Look up": on the grass before the house, looking down the wind and up. The cloud has come on and stands overhead:
// its flat grey base comes down into the top of the frame as it goes over, its shadow passes off the grass and the
// house, and the sun comes back onto them. The words stand in the open sky between the base and the roof (and on a
// phone on the sunlit plain under the house): the picture leaves them room, so they need no label under them.
import * as THREE from 'three';
import { OVER } from '../worlds/sky.js';

const lerp = THREE.MathUtils.lerp;
// How much of its drift the cloud keeps while this slide is held: a quarter, some 35 m in all. The whole of it would
// bring the edge of the cloud's base down the frame and over the words.
const DRIFT = 0.25;

export default {
  id: 'up',
  world: 'sky',
  ambient: true,
  beats: [{ dur: 7, hold: 8 }],
  create(kit, w) {
    const step = kit.view(), higher = kit.view();
    return {
      update(s) {
        const wide = s.aspect >= 1, on = s.k(0, 0, 7);
        // The travel in brings the cloud most of the way; the beat brings it overhead, and its shadow off the house.
        w.cloudTo(lerp(OVER, 1220, kit.ease(s.enter)) + 270 * on, s.t, DRIFT * s.enter);
        w.km.mesh.visible = s.enter < 0.6; // the frame goes as the camera comes down to the house
        w.km.grow(1 - s.enter / 0.6);
        w.views.step(step, s.aspect);
        w.views.step(higher, s.aspect);
        higher.aim.y += wide ? 1.9 : 1.7; // the camera tilts up a little as the cloud comes over
        kit.move(w.camera, step, higher, on);
        w.camera.position.z += s.pointer.x * 0.5;
        // The shadow box: round the whole of the cloud's shadow while the camera is still high on its way in and the
        // plain is in the frame, and round the grass between the camera and the house once it is down (the edge of
        // the cloud's shadow crosses that grass and the house during the beat).
        const close = kit.ease((s.enter - 0.6) / 0.4);
        w.rig.cover(lerp(-500, -8, close), lerp(0, 2, close), 0, 1600 * Math.pow(16 / 1600, close));
      },
    };
  },
};
