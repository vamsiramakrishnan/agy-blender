// room.js: the deck's one world. A card room: a cabinet of a thousand drawers of cards kept in order by name, A at
// one end and Z at the other; a lamp strip on its cornice, lit over the drawers that are still in play, with their
// number standing on it; and before it a rack with the list of looks, a row to every drawer opened.
//
// The claim is "a thousand sorted things, ten looks", and one number poses all of it: look(x), the looks made so
// far. What is still in play is in the accent and stands proud of the case; what a look rules out goes to the shade
// and back into the case. Every number is read from facts.json, which the page's words point at too.
//
// What the parts are made with: kit.block (the case, the drawers: made things, with rounded edges), kit.label (the
// signs over the cabinet, the names on the drawers that are opened, the card that is found), kit.glow (the lamp)
// and the lines mechanism (the list on the rack).
import * as THREE from 'three';
import facts from '../../facts.json';
import { lines } from '../mechanisms/lines.js';

// ---- the deck's numbers (facts.json)
export const DRAWERS = facts.premises.drawers.value;    // a thousand
export const WANTED = facts.premises.wanted.value;      // the drawer the card is in
// The looks. Each opens the middle drawer of what is in play (of two middle drawers, the later), and its label rules
// out that drawer and every drawer on the wrong side of it: { at: the drawer opened, lo, hi: what is in play after
// it }. The last one finds the card.
export const LOOKS = [];
for (let lo = 1, hi = DRAWERS; ;) {
  const at = Math.ceil((lo + hi) / 2);
  if (WANTED > at) lo = at + 1; else if (WANTED < at) hi = at - 1; else lo = hi = at;
  LOOKS.push({ at, lo, hi });
  if (at === WANTED) break;
}
// The page states how many looks it takes: the stage does not show another number.
if (LOOKS.length !== facts.derived.looks.value) throw new Error(`facts.json says ${facts.derived.looks.value} looks, and finding drawer ${WANTED} of ${DRAWERS} takes ${LOOKS.length}`);
const left = (look) => look.hi - look.lo + 1;
// What the labels of the opened drawers say: names in order, as the cards are. A drawer not named here says its
// number.
const NAMES = { 32: 'Adams', 40: 'Allen', 44: 'Anders', 46: 'Archer', 47: 'Arden', 48: 'Arnold', 63: 'Baker', 126: 'Brooks', 251: 'Davis', 501: 'Kelly' };
const nameOf = (n) => NAMES[n] ?? String(n);

// ---- the cabinet, in metres. It is read down each column and then on to the next, as a card catalogue is, so
// half of what is in play is a block of whole columns for as long as there are columns to halve. Its face is on
// z = 0 and looks along +z; it stands on the origin.
const COLS = 40, ROWS = DRAWERS / COLS;
const STEP = [0.12, 0.1];                   // from one drawer to the next, across and down
const FRONT = [0.108, 0.088], LONG = 0.32;  // a drawer's front, and its length
const W = COLS * STEP[0], H = ROWS * STEP[1], FOOT = 0.26, DEEP = 0.4, CORNICE = 0.2, TOP = FOOT + H + 0.04 + CORNICE;
const colOf = (n) => Math.floor((n - 1) / ROWS);
const xOf = (n) => (colOf(n) + 0.5) * STEP[0] - W / 2, yOf = (n) => FOOT + H - (((n - 1) % ROWS) + 0.5) * STEP[1];
// How far a drawer's front stands before the case: ruled out, in play, once it has been opened, and open.
const OUT = 0.012, PLAY = 0.05, LOOKED = 0.075, OPEN = 0.3;
// Within one look, as shares of it: the drawer comes out; from SWEEP to SWEPT the shade goes over what its label
// rules out, the drawers nearest it first (each takes TURN), while the lamp draws in; at COUNTED the number on the
// lamp changes; from CLOSING the drawer goes back.
const OPENED = 0.3, SWEEP = 0.38, TURN = 0.12, SWEPT = 0.86, COUNTED = 0.62, CLOSING = 0.8;

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = THREE.MathUtils.lerp;

export async function create(kit) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.1, 400);
  // The light is the world's (it stands before the cabinet and to the left, so the face is lit and an open drawer
  // lays its shadow on it); its colour, its softness and the air are the theme's.
  const rig = kit.rig(scene, { shadow: 2048, from: [-0.3, 0.6, 0.74], reach: 70, height: TOP + 0.4 });
  scene.add(rig.plain(600));

  // The case: a carcass with its face on z = 0, a foot set back under it, a cornice over it; and behind the drawers
  // a panel in the shade, so that what is ruled out is one quiet field and not a grid of bright joints.
  const wood = kit.paint('lit');
  scene.add(
    kit.block(W + 0.16, H + 0.08, DEEP, wood, 0, FOOT + H / 2, -DEEP / 2, { bevel: 0.012 }),
    kit.block(W + 0.04, FOOT, DEEP - 0.1, wood, 0, FOOT / 2, -DEEP / 2, { bevel: 0.01 }),
    kit.block(W + 0.34, CORNICE, DEEP + 0.2, wood, 0, TOP - CORNICE / 2, -DEEP / 2 + 0.06, { bevel: 0.02 }),
    kit.box(W + 0.012, H + 0.012, 0.02, kit.paint('shade'), 0, FOOT + H / 2, 0),
  );

  // The drawers: one draw for the thousand, each coloured for whether it is still in play (look() sets every one),
  // and one more for their label slips, which go most of the way to the shade with their drawers.
  const drawers = new THREE.InstancedMesh(kit.block(FRONT[0], FRONT[1], LONG, null, 0, 0, 0, { bevel: 0.007 }).geometry, new THREE.MeshStandardMaterial({ metalness: 0 }), DRAWERS);
  const slips = new THREE.InstancedMesh(new THREE.BoxGeometry(0.064, 0.03, 0.004), new THREE.MeshStandardMaterial({ metalness: 0 }), DRAWERS);
  drawers.castShadow = drawers.receiveShadow = slips.receiveShadow = true;
  drawers.frustumCulled = slips.frustumCulled = false;
  scene.add(drawers, slips);
  // Which look rules each drawer out (0: none does, it is the wanted one), and its turn in that look's sweep, 0..1:
  // the drawers nearest the one that was opened go first.
  const outAt = new Uint8Array(DRAWERS + 1), turn = new Float32Array(DRAWERS + 1);
  LOOKS.forEach((look, k) => {
    const lo = k ? LOOKS[k - 1].lo : 1, hi = k ? LOOKS[k - 1].hi : DRAWERS;
    for (let n = lo; n <= hi; n++) if (n < look.lo || n > look.hi) { outAt[n] = k + 1; turn[n] = Math.min(1, (2 * Math.abs(n - look.at)) / (hi - lo + 1)); }
  });

  // The lamp: a strip along the face of the cornice, and the part of it that is lit, as long as the columns still
  // in play.
  const LAMP = [TOP - CORNICE / 2, 0.16];
  const rail = kit.block(W, 0.09, 0.03, kit.paint('shade'), 0, LAMP[0], LAMP[1] + 0.012, { bevel: 0.012 });
  const lamp = kit.block(W, 0.12, 0.05, kit.glow('accent'), 0, LAMP[0], LAMP[1] + 0.025, { bevel: 0.02 });
  lamp.castShadow = lamp.receiveShadow = false;
  scene.add(rail, lamp);

  // The inside of the drawer that is open: its walls and its cards, which stand in behind the front of whichever
  // drawer is being looked at; and in the wanted drawer the card, in the accent.
  const tray = new THREE.Group(), CARDS = 9, inside = [FRONT[0] - 0.02, FRONT[1] - 0.02];
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.paint('shade'), 4), cards = new THREE.InstancedMesh(new THREE.BoxGeometry(inside[0] - 0.014, inside[1], 0.003), kit.paint('lit'), CARDS);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), v = new THREE.Vector3(), s = new THREE.Vector3();
  [[0, -FRONT[1] / 2 + 0.005, inside[0], 0.008], [-inside[0] / 2, -0.012, 0.006, inside[1] - 0.012], [inside[0] / 2, -0.012, 0.006, inside[1] - 0.012]]
    .forEach(([x, y, w, h], i) => walls.setMatrixAt(i, m.compose(p.set(x, y, -LONG / 2), q, s.set(w, h, LONG))));
  walls.setMatrixAt(3, m.compose(p.set(0, -0.012, -LONG + 0.004), q, s.set(inside[0], inside[1] - 0.012, 0.008)));
  for (let i = 0; i < CARDS; i++) cards.setMatrixAt(i, m.makeTranslation(0, 0.004, -0.035 - (i * (LONG - 0.08)) / (CARDS - 1)));
  const card = kit.block(inside[0] - 0.014, inside[1], 0.004, kit.paint('accent'), 0, 0.004, -0.02, { bevel: 0.001 });
  walls.castShadow = walls.receiveShadow = cards.castShadow = cards.receiveShadow = true;
  tray.add(walls, cards, card);
  scene.add(tray);

  // The rack: a bar on two posts, and hanging from it the list of looks in two pages, a row to every drawer opened
  // (its number, the name on its label, how many drawers were left). The first row is what is looked for. The list
  // gets longer as the looks are made, so the rack is never an empty board.
  const texts = [`find ${nameOf(WANTED)}`, ...LOOKS.map((look, k) => `${String(k + 1).padStart(2)} ${nameOf(look.at).padEnd(6)} ${(look.at === WANTED ? 'found' : String(left(look))).padStart(5)}`)];
  const SPLIT = Math.ceil(texts.length / 2), PAGE = [0.74, 0.12, 0.032], GAP = 0.12;
  const pages = [texts.slice(0, SPLIT), texts.slice(SPLIT)].map((rows) => lines(kit, { rows, width: PAGE[0], rowHeight: PAGE[1], gap: PAGE[2] }));
  const BAR = SPLIT * (PAGE[1] + PAGE[2]) + 0.22, ACROSS = 2 * PAGE[0] + GAP, POST = ACROSS / 2 + 0.1; // the bar's height; the posts' places
  const rack = new THREE.Group(), stick = kit.paint('shade');
  rack.add(kit.block(2 * POST + 0.16, 0.05, 0.05, stick, 0, BAR, 0, { bevel: 0.015 }));
  for (const side of [-1, 1]) rack.add(kit.block(0.05, BAR, 0.05, stick, side * POST, BAR / 2, 0, { bevel: 0.015 }), kit.block(0.08, 0.035, 0.5, stick, side * POST, 0.018, 0, { bevel: 0.012 }));
  pages.forEach((page, i) => { page.group.position.set(i ? GAP / 2 : -GAP / 2 - PAGE[0], BAR - 0.055, 0.01); rack.add(page.group); });
  scene.add(rack);

  // What is said in type. The signs over the cabinet: A and Z at its two ends (the order), and on the lamp the
  // number of drawers still in play, one sign for each number it will show. The name on the label of each drawer
  // that is opened. And the card that is found, a sign too. The signs are made a metre to the line: sign() sizes them.
  const big = { height: 1, weight: 700, pad: 0.12 }, FOOTING = -0.6; // where up such a sign its letters' feet are (-1 its foot, 1 its head)
  const ends = [kit.label('A', big), kit.label('Z', big)];
  const counts = [DRAWERS, ...LOOKS.slice(0, -1).map(left)].map((n) => kit.label(String(n), { ...big, ink: 'accent' }));
  const names = LOOKS.map((look) => kit.label(nameOf(look.at), { height: 0.024, ground: 'lit' }));
  const found = kit.label(nameOf(WANTED), { height: 1, weight: 700, pad: 0.24, face: 'display', ground: 'accent' });
  scene.add(...ends, ...counts, ...names, found);
  await kit.faces(); // the type has arrived before the first picture is drawn

  // A label as a sign. It faces the camera, and a line of its type is a set share of the frame wherever the camera
  // stands (a twelfth of a wide frame's height, a tenth of an upright one's width), times `size`, and times the
  // theme's `line`: under a print made of cells a letter must be about ten cells high to be read, so a sign is as
  // many times larger there as a drawn line is thicker. (hx, hy) is the point of the sign that lies on `at`, -1..1
  // across and up: [0, -1] stands it on the point. `lo` and `hi` are how far left and right it may reach, in the
  // camera's own measure (metres across for each metre ahead), as are the edges it returns: the next sign stands
  // clear of them. With `inside` it is also kept in the picture's part of the frame (the words have the left of a
  // wide frame and the foot of an upright one). The sign itself hangs a twentieth of the way from its place to the
  // camera, on the line of sight: turned to the camera, it would cut into the cabinet it stands before.
  function sign(label, at, hx, hy, size = 1, lo = -Infinity, hi = Infinity, inside = false) {
    v.copy(at).applyMatrix4(camera.matrixWorldInverse);
    if (!(v.z < -1e-6)) return [0, 0]; // the point is not before the camera: there is nothing to size it to
    const ahead = -v.z, half = Math.tan((camera.fov * Math.PI) / 360), across = half * camera.aspect, wide = camera.aspect >= 1;
    let em = (wide ? 0.085 : 0.1 * camera.aspect) * 2 * half * ahead * (kit.currentTheme().line ?? 1) * size;
    if (inside) { lo = Math.max(lo, (wide ? -0.1 : -0.96) * across); hi = Math.min(hi, 0.97 * across); }
    em *= Math.min(1, ((hi - lo) * ahead) / (label.userData.width * em)); // with less room than it needs, it is smaller
    const w = (label.userData.width * em) / 2, h = (label.userData.height * em) / 2;
    const from = lo * ahead + w, x = Math.min(Math.max(v.x - hx * w, from), Math.max(from, hi * ahead - w));
    const y = inside ? Math.min(v.y - hy * h, 0.84 * half * ahead - h) : v.y - hy * h;
    label.scale.setScalar(Math.max(em * 0.95, 1e-6));
    label.quaternion.copy(camera.quaternion);
    label.position.set(x, y, v.z).multiplyScalar(0.95).applyMatrix4(camera.matrixWorld);
    return [(x - w) / ahead, (x + w) / ahead];
  }

  // The camera's places: each fills a view (kit.view) for the frame's shape. A view of a subject, a box `w` metres
  // wide and `h` high about `at`, seen from the direction `from`: both slides are laid out `left`, so in a wide frame
  // the subject is fitted into the right-hand 56 % of it, and in an upright one into the part above the words.
  const a = new THREE.Vector3(), c = new THREE.Vector3(), d3 = new THREE.Vector3();
  const on = (view, aspect, at, w, h, from, near) => {
    const wide = aspect >= 1, sx = wide ? 0.56 : 0.96, sy = wide ? 0.86 : 0.64;
    // a long lens: the cabinet's uprights stay upright though the camera looks down on it
    const d = kit.fit(camera, aspect, w / sx, h / sy, 26, 40);
    d3.copy(from).normalize();
    kit.look(camera, at, d3, d, wide ? 1 - sx : 0, wide ? -0.07 : 1 - sy - 0.1);
    view.eye.copy(camera.position);
    view.aim.copy(camera.position).addScaledVector(d3, -d);
    view.fov = camera.fov;
    view.near = near;
    return view;
  };
  const HERE = new THREE.Vector3(xOf(WANTED), yOf(WANTED), 0); // the wanted drawer's front
  const views = {
    // The whole room, from before the cabinet and above, a little to the left: the signs over the cabinet, and the
    // rack before its foot.
    whole: (view, aspect) => on(view, aspect, a.set(0, 1.25, 1.2), 5.4, 5.2, c.set(-0.12, 0.42, 1), 0.5),
    // Before the wanted drawer, close: the corner of the cabinet it is in, down to the floor, so an open drawer
    // shows its cards and the words lie on the floor beside the cabinet (in an upright frame, before it).
    near: (view, aspect) => on(view, aspect, a.set(HERE.x + 0.12, 0.52, 0.3), 0.95, 1.0, c.set(-0.45, 0.45, 1), 0.1),
  };

  const play = new THREE.Color(), gone = new THREE.Color(), paper = new THREE.Color(), tint = new THREE.Color();
  const world = {
    scene, camera, rig, views, HERE,
    // Everything as it is before the first look, the lamp on: what a scene does not pose stays so.
    rest() {
      world.look(0);
      rig.cover(0.2, 1.2, 1, 4.6);
    },
    // The room after x looks: 0 none yet, 1 the first made, 2.5 half-way through the third, LOOKS.length the card
    // found; and from -1 to 0 the lamp comes on along the cabinet, A to Z, and the drawers under it come into play.
    // Absolute: the same x gives the same room. Call it after the camera is placed (the signs are sized to it).
    look(x) {
      const { colours, roughness } = kit.currentTheme(), done = clamp01(x / LOOKS.length) * LOOKS.length;
      const lit = x < 0 ? kit.ease(x + 1) * COLS : COLS; // columns the lamp has reached
      drawers.material.roughness = slips.material.roughness = roughness;
      play.set(colours.accent);
      gone.set(colours.shade);
      paper.set(colours.lit);
      // every drawer: how far out of play it is, 0..1, gives its colour and how far it stands out of the case
      const outOf = (n) => (x < 0 ? 1 - clamp01(lit - colOf(n)) : outAt[n] ? kit.ease((done - outAt[n] + 1 - SWEEP - (SWEPT - SWEEP - TURN) * turn[n]) / TURN) : 0);
      for (let n = 1; n <= DRAWERS; n++) {
        const out = outOf(n), stand = lerp(PLAY, OUT, out);
        drawers.setMatrixAt(n - 1, m.makeTranslation(xOf(n), yOf(n), stand - LONG / 2));
        drawers.setColorAt(n - 1, tint.copy(play).lerp(gone, out));
        slips.setMatrixAt(n - 1, m.makeTranslation(xOf(n), yOf(n) + 0.014, stand + 0.001));
        slips.setColorAt(n - 1, tint.copy(paper).lerp(gone, out * 0.7));
      }
      // the drawers that are looked at: each comes out, is read, and goes back to stand a little out; the last
      // stays open, and its card comes up. While one is out its block is only its front, and the tray is behind it.
      tray.visible = card.visible = false;
      let finding = 0;
      LOOKS.forEach((look, j) => {
        const n = look.at, ph = clamp01(done - j), last = j === LOOKS.length - 1;
        const open = last ? kit.ease(ph / 0.4) : kit.ease(ph / OPENED) * (1 - kit.ease((ph - CLOSING) / (1 - CLOSING)));
        const stand = lerp(lerp(PLAY, OUT, outOf(n)), LOOKED, kit.ease(ph / OPENED)) + open * (OPEN - LOOKED);
        const thin = lerp(1, 0.018 / LONG, clamp01(open * 8));
        drawers.setMatrixAt(n - 1, m.compose(p.set(xOf(n), yOf(n), stand - (LONG * thin) / 2), q, s.set(1, 1, thin)));
        slips.setMatrixAt(n - 1, m.makeTranslation(xOf(n), yOf(n) + 0.014, stand + 0.001));
        names[j].position.set(xOf(n), yOf(n) + 0.014, stand + 0.004);
        names[j].visible = ph > 0; // a drawer says its name once it has been opened
        if (open > 0.02) {
          tray.visible = true;
          tray.position.set(xOf(n), yOf(n), stand - 0.018);
          if (last) { finding = kit.ease((ph - 0.45) / 0.35); card.visible = true; card.position.y = 0.004 + 0.05 * finding; }
        }
      });
      drawers.instanceMatrix.needsUpdate = slips.instanceMatrix.needsUpdate = drawers.instanceColor.needsUpdate = slips.instanceColor.needsUpdate = true;

      // the lamp: lit over the columns that hold what is in play, drawing in as a look rules drawers out
      const i = Math.min(LOOKS.length - 1, Math.floor(done)), ph = done - i, before = i ? LOOKS[i - 1] : { lo: 1, hi: DRAWERS }, after = LOOKS[i];
      const u = kit.ease((ph - SWEEP) / (SWEPT - SWEEP)), edge = (n, side) => (colOf(n) + side) * STEP[0] - W / 2;
      const x0 = x < 0 ? -W / 2 : lerp(edge(before.lo, 0), edge(after.lo, 0), u), x1 = x < 0 ? lit * STEP[0] - W / 2 : lerp(edge(before.hi, 1), edge(after.hi, 1), u);
      lamp.visible = x1 - x0 > 1e-3;
      lamp.scale.x = Math.max((x1 - x0) / W, 1e-4);
      lamp.position.x = (x0 + x1) / 2;

      // the list on the rack: its first row with the lamp, then a row as each look rules its drawers out; the
      // newest row is in the accent. The rack is larger in an upright frame, where there is room under the cabinet
      // and the type needs it.
      let shown = x < 0 ? kit.ease((x + 0.35) / 0.35) : 1;
      for (let j = 0; j < LOOKS.length; j++) shown += clamp01((done - j - 0.45) / 0.4);
      const newest = Math.max(0, Math.round(shown) - 1);
      pages.forEach((page, k) => {
        page.grow(clamp01((shown - k * SPLIT) / page.rows));
        page.mark(newest >= k * SPLIT && newest < k * SPLIT + page.rows ? [newest - k * SPLIT] : []);
      });
      const upright = camera.aspect < 1;
      rack.scale.setScalar(upright ? 1.6 : 1.3);
      rack.position.set(upright ? -0.66 : -0.05, 0, upright ? 5.6 : 3.2);

      // the signs, last: they are sized and turned to the camera as it stands now
      camera.updateMatrixWorld();
      const over = TOP + 0.03, said = Math.min(counts.length - 1, LOOKS.reduce((k, _, j) => k + (done - j >= COUNTED ? 1 : 0), 0));
      const [, clearA] = sign(ends[0], p.set(-W / 2 - 0.1, over, 0.1), -1, FOOTING);
      const [clearZ] = sign(ends[1], p.set(W / 2 + 0.1, over, 0.1), 1, FOOTING);
      counts.forEach((label, k) => { label.visible = k === said && lit > COLS * 0.8; });
      sign(counts[said], p.set((x0 + x1) / 2, over, 0.1), 0, FOOTING, x < 0 ? kit.ease((x + 0.2) / 0.2) : 1, clearA + 0.012, clearZ - 0.012);
      found.visible = finding > 0.01;
      // (it is a card: from far off it is smaller in the frame, though never small)
      sign(found, p.copy(HERE).add(v.set(0.075, 0.06, OPEN * 0.5)), -1, -1, finding * Math.min(1, Math.max(0.75, 1.4 - 0.05 * camera.position.distanceTo(HERE))), -Infinity, Infinity, true);
    },
  };
  return world;
}
