// "A thousand drawers ... One card is yours": the whole room, from before the cabinet. Beat 1: the lamp comes on
// along the cabinet, A to Z, and the drawers under it come into play: a thousand in the accent, and the number on the
// lamp says so. Beat 2: the first look. The middle drawer comes out, and the half before it goes to the shade.
const BEATS = [{ dur: 5, hold: 6 }, { dur: 5.5, hold: 6 }];
// How far a stretch of a beat has run, 0..1, evenly (the room eases each look itself): from `from` to `to` seconds.
const during = (s, beat, from, to) => Math.min(1, Math.max(0, (s.p[beat] * BEATS[beat].dur - from) / (to - from)));

export default {
  id: 'cabinet',
  world: 'room',
  ambient: true, // the camera sways a hand's breadth while the slide holds
  beats: BEATS,
  create(kit, w) {
    const whole = kit.view();
    return {
      update(s) {
        w.views.whole(whole, s.aspect);
        kit.move(w.camera, whole, whole, 0);
        w.camera.position.x += s.pointer.x * 0.2 + 0.05 * Math.sin(s.t * 0.3);
        w.camera.position.y -= s.pointer.y * 0.1;
        w.rig.cover(0.2, 1.2, 1, 4.6);
        // from -1 (dark) to 0 the lamp comes on, and from 0 to 1 the first look is made: last, the camera is placed
        w.look(during(s, 0, 0.5, 3.8) - 1 + during(s, 1, 0.6, 4.8));
      },
    };
  },
};
