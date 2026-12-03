// cascade.js: for a change that propagates. Here the claim is that one part falling sets the next
// in motion, or that the change stops at a boundary. Each panel tips about its bottom +x edge.
import * as THREE from 'three';

export function cascade(kit, { bases = [], size = [0.18, 1, 0.6], paint = 'accent', stagger = 0.5, angle = Math.PI / 2 } = {}) {
  const [width, height, depth] = size;
  if (![width, height, depth].every(v => Number.isFinite(v) && v > 0)) throw new Error('cascade needs positive dimensions');
  if (!Number.isFinite(stagger) || stagger < 0) throw new Error('cascade stagger must be nonnegative');
  if (!(angle > 0 && angle <= Math.PI / 2)) throw new Error('cascade angle must be between zero (exclusive) and a right angle');
  // Translate the geometry once: its origin is the hinge, including when the panel lies flat.
  const panel = new THREE.BoxGeometry(width, height, depth).translate(-width / 2, height / 2, 0);
  const mesh = new THREE.InstancedMesh(panel, kit.paint(paint), Math.max(1, bases.length));
  mesh.count = bases.length;
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const hinges = bases.map(base => {
    if (base.length !== 3 || !base.every(Number.isFinite)) throw new Error('cascade needs xyz hinge positions');
    return new THREE.Vector3(...base);
  });
  const matrix = new THREE.Matrix4();
  const self = {
    mesh,
    // Only hinges in [first, end) fall. A stagger of 0 starts them together; 1 waits for each to finish.
    fall(progress, first = 0, end = hinges.length) {
      if (!Number.isInteger(first) || !Number.isInteger(end) || first < 0 || end < first || end > hinges.length) {
        throw new RangeError('invalid cascade range');
      }
      const time = THREE.MathUtils.clamp(progress, 0, 1) * (1 + Math.max(0, end - first - 1) * stagger);
      for (let i = 0; i < hinges.length; i++) {
        const u = i >= first && i < end ? THREE.MathUtils.clamp(time - (i - first) * stagger, 0, 1) : 0;
        matrix.makeRotationZ(-angle * u * u).setPosition(hinges[i]);
        mesh.setMatrixAt(i, matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
  self.fall(0);
  return self;
}
