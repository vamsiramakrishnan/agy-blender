// path.js: for a journey with a bend, a stop or a return. Here the claim is that the same object
// reaches a particular place. The visible track and its traveller use the same distance measure.
import * as THREE from 'three';
import { strokeWriter } from '../stroke.js';

export function path(kit, { points, paint = 'muted', thickness = 0.045 } = {}) {
  if (!points?.length) throw new Error('path needs a waypoint');
  if (!Number.isFinite(thickness) || thickness <= 0) throw new Error('path needs positive thickness');
  const stops = points.map(p => {
    if (p.length !== 3 || !p.every(Number.isFinite)) throw new Error('path needs xyz waypoints');
    return new THREE.Vector3(...p);
  });
  const legs = [];
  let length = 0;
  for (let i = 1; i < stops.length; i++) {
    const from = stops[i - 1], to = stops[i], distance = from.distanceTo(to);
    if (distance === 0) continue;
    legs.push({ from, to, start: length, end: length + distance, distance });
    length += distance;
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), kit.paint(paint, { flat: true }), Math.max(1, legs.length));
  mesh.frustumCulled = false;
  const stroke = strokeWriter(mesh);
  let shown = 1;
  function draw() {
    const width = thickness * (kit.currentTheme().line ?? 1);
    let count = 0;
    const distance = shown * length;
    for (const leg of legs) {
      if (leg.start >= distance) break;
      const fraction = Math.min(1, (distance - leg.start) / leg.distance);
      count = stroke(count, leg.from, leg.to, fraction, width);
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
  }
  const self = {
    mesh, length,
    grow(progress) {
      shown = THREE.MathUtils.clamp(progress, 0, 1);
      draw();
    },
    at(progress, out = new THREE.Vector3()) {
      if (!legs.length || progress <= 0) return out.copy(stops[0]);
      if (progress >= 1) return out.copy(stops.at(-1));
      const distance = progress * length;
      let lo = 0, hi = legs.length - 1;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (legs[mid].end < distance) lo = mid + 1;
        else hi = mid;
      }
      const leg = legs[lo];
      return out.lerpVectors(leg.from, leg.to, (distance - leg.start) / leg.distance);
    },
    // Only the position changes. A model may sit under a different translated, rotated or scaled parent.
    carry(object, progress) {
      self.at(progress, object.position);
      if (object.parent !== mesh) {
        mesh.localToWorld(object.position);
        object.parent?.worldToLocal(object.position);
      }
    },
  };
  draw();
  kit.follow(draw);
  return self;
}
