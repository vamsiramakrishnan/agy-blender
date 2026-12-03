// Place a unit box between two points in the mesh's local coordinates. The caller packs
// visible strokes at the front of the instance buffer and sets mesh.count after the last one.
import * as THREE from 'three';

export function strokeWriter(mesh) {
  const up = new THREE.Vector3(0, 1, 0), direction = new THREE.Vector3(), centre = new THREE.Vector3();
  const turn = new THREE.Quaternion(), size = new THREE.Vector3(), matrix = new THREE.Matrix4();
  return (index, start, end, fraction, width) => {
    direction.subVectors(end, start);
    const length = direction.length();
    if (fraction <= 0 || length === 0) return index;
    centre.copy(start).addScaledVector(direction, fraction / 2);
    turn.setFromUnitVectors(up, direction.divideScalar(length));
    size.set(width, length * fraction, width);
    mesh.setMatrixAt(index, matrix.compose(centre, turn, size));
    return index + 1;
  };
}
