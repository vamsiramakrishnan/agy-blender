// lines.js: for a page of text or code. "Forty thousand lines of log", "one line went in and every line after it
// moved", "the end is cut off", "this is the line that matters": the claim is about lines of text and what is done to
// them, so the picture is those lines: real text a viewer can read, a slab to a row, in the theme's mono face.
//
// Rows from the origin downwards, each `width` wide: the origin is the page's top left, and the page lies in the xy
// plane facing +z, its back on z = 0. Two InstancedMeshes (two draws): the rows' slabs, lit and casting shadows, and
// the rows' type (one texture holds every row, and each instance shows its band). Four poses, each absolute and each
// on its own (one does not undo another): grow, mark, shift, drop. rest() undoes all four.
import * as THREE from 'three';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (u) => u * u * (3 - 2 * u);

// lines(kit, { rows, width, rowHeight, gap, paint, ink, mark }): `rows` are the strings, one a row, up to about 60;
// width, rowHeight and gap (between two rows) in metres; `paint` the rows' theme colour, `mark` a marked row's, `ink`
// the type's (when left out, whichever of the theme's ink and paper reads on the row: kit.legible); a name the theme
// has not is refused, as kit.paint refuses it. The type is as large as the row allows, and smaller when the longest
// row would not fit the width: keep rows short.
export function lines(kit, { rows, width = 3, rowHeight = 0.2, gap = 0.06, paint = 'lit', ink = null, mark = 'accent' } = {}) {
  const n = rows.length, pitch = rowHeight + gap, deep = rowHeight * 0.3;
  kit.known(paint); kit.known(mark); if (ink) kit.known(ink);
  // Room for one row at least, as bars.js keeps room for a bar: with no rows (the second page of a list still short
  // enough for one) the page is built and posed like any other and draws nothing, where a throw fails its world.
  const room = Math.max(n, 1);
  const slab = kit.block(width, rowHeight, deep, null, 0, 0, 0, { bevel: deep / 4 }).geometry; // (two steps to an edge: 300 triangles a row)
  const slabs = new THREE.InstancedMesh(slab, new THREE.MeshStandardMaterial({ metalness: 0 }), room);
  const type = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), kit.typeRows(n ? rows : [''], { aspect: width / rowHeight }).material, room);
  const band = new THREE.InstancedBufferAttribute(new Float32Array(room * 3), 3);
  for (let i = 0; i < n; i++) band.setXYZ(i, (n - 1 - i) / n, 1 / n, 1);
  type.geometry.setAttribute('band', band);
  slabs.count = type.count = n;
  slabs.castShadow = slabs.receiveShadow = true;
  slabs.frustumCulled = type.frustumCulled = false;
  const group = new THREE.Group().add(slabs, type);

  // The state of the four poses, and the layout that follows from all of it.
  const grown = new Float32Array(n).fill(1), marked = new Float32Array(n), dropped = new Float32Array(n), moved = { from: n, by: 0 };
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Quaternion(), a = new THREE.Color(), b = new THREE.Color();
  // a row's middle: its place in the page, lower by what was inserted above it and by how far it has fallen
  const yOf = (i) => -(i + (i >= moved.from ? moved.by : 0)) * pitch - rowHeight / 2 - (dropped[i] ?? 0) ** 2 * 5 * pitch;
  function lay() {
    const { colours, roughness } = kit.currentTheme(), plain = ink ?? kit.legible(paint), over = kit.legible(mark);
    slabs.material.roughness = roughness;
    for (let i = 0; i < n; i++) {
      const g = grown[i], gone = dropped[i], y = yOf(i);
      // a slab comes from its left edge; one that falls away thins to nothing as it goes
      slabs.setMatrixAt(i, m.compose(p.set((width * g) / 2, y, deep / 2), q, s.set(g, g > 0 ? 1 - gone : 0, g > 0 ? 1 - gone : 0)));
      slabs.setColorAt(i, a.set(colours[paint]).lerp(b.set(colours[mark]), marked[i]));
      // its type lies on its face, comes when the slab is half there, fades as it falls, and reads on a mark
      type.setMatrixAt(i, m.compose(p.set(width / 2, y, deep + rowHeight * 0.02), q, s.set(width, rowHeight, 1)));
      type.setColorAt(i, a.set(colours[marked[i] > 0.5 ? over : plain]));
      band.setZ(i, ease(clamp01(g * 2 - 1)) * (1 - gone) * (1 - gone));
    }
    for (const data of [slabs.instanceMatrix, type.instanceMatrix, slabs.instanceColor, type.instanceColor, band]) if (data) data.needsUpdate = true; // (no rows: no colours)
  }
  // mark and drop each say all of their rows at once: these rows x of the way, and every other row not at all
  const only = (state, indices, x) => { state.fill(0); for (const i of indices) state[i] = clamp01(x); lay(); };

  const self = {
    group, rows: n, pitch,
    shown: n, // rows that have arrived in full
    // Rows arrive one after another from the top, 0..1 of them: each comes in its own stretch of x.
    grow(x) {
      self.shown = 0;
      for (let i = 0; i < n; i++) { grown[i] = ease(clamp01(x * n - i)); if (grown[i] >= 1) self.shown++; }
      lay();
      return self.shown;
    },
    // These rows (indices) turn to the mark colour, 0..1 of the way; every other row is plain.
    mark: (indices, x = 1) => only(marked, indices, x),
    // The rows from index `from` on move down by `by` rows, 0..1 of the way: something was inserted above them.
    shift(from, by, x = 1) {
      moved.from = from; moved.by = by * ease(clamp01(x));
      lay();
    },
    // These rows fall away and fade, 0..1 of the way: a truncation, a deletion.
    drop: (indices, x = 1) => only(dropped, indices, x),
    // Every row there, plain, in its place: what a world's rest() calls.
    rest() {
      grown.fill(1); marked.fill(0); dropped.fill(0); moved.from = n; moved.by = 0; self.shown = n;
      lay();
    },
    // Where a row's middle is now, in the group's own coordinates (group.localToWorld takes it to the world's): for a
    // pointer, a label or a camera that follows a row.
    at: (i, into = new THREE.Vector3()) => into.set(width / 2, yOf(i), deep),
  };
  kit.follow(lay); // the rows' colours are set here, not by a paint: they are set again when the theme changes
  lay();
  return self;
}
