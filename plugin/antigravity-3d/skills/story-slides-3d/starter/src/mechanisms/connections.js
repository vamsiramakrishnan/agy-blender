// connections.js: for a handoff or a changing relationship. Here the claim is about which named
// objects are joined. Ports can be children of moving objects; every edge shares one draw.
import * as THREE from 'three';
import { strokeWriter } from '../stroke.js';

export function connections(kit, { nodes = {}, edges = [], paint = 'ink', thickness = 0.045 } = {}) {
  if (!Number.isFinite(thickness) || thickness <= 0) throw new Error('connections needs positive thickness');
  const ports = new Map();
  function port(name) {
    if (!Object.hasOwn(nodes, name) || !nodes[name]?.isObject3D) throw new Error(`unknown connection node "${name}"`);
    if (!ports.has(name)) ports.set(name, { object: nodes[name], local: new THREE.Vector3() });
    return ports.get(name).local;
  }
  const pairs = edges.map(([from, to]) => [port(from), port(to)]);
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), kit.paint(paint, { flat: true }), Math.max(1, pairs.length));
  mesh.frustumCulled = false;
  const stroke = strokeWriter(mesh), inverse = new THREE.Matrix4(), shares = new Float64Array(pairs.length);
  function draw() {
    mesh.updateWorldMatrix(true, false);
    inverse.copy(mesh.matrixWorld).invert();
    for (const { object, local } of ports.values()) object.getWorldPosition(local).applyMatrix4(inverse);
    const width = thickness * (kit.currentTheme().line ?? 1);
    let count = 0;
    for (let i = 0; i < pairs.length; i++) {
      count = stroke(count, pairs[i][0], pairs[i][1], shares[i], width);
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
  }
  const self = {
    mesh,
    // A scalar draws every edge by that share. One share per edge can undo one join as another forms.
    join(progress) {
      const uniform = typeof progress === 'number';
      if (!uniform && progress.length !== pairs.length) throw new Error('join needs one share per edge');
      for (let i = 0; i < pairs.length; i++) shares[i] = THREE.MathUtils.clamp(uniform ? progress : progress[i], 0, 1);
      draw();
    },
  };
  self.join(1);
  kit.follow(draw);
  return self;
}
