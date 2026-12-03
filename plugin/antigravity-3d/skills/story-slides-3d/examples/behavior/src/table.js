import * as THREE from 'three';

// Both demonstrations fit on the same bench. Keep its full width to the right of the
// words on a projector and above them on a phone.
export function table(kit, aim, from) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  const rig = kit.rig(scene, { shadow: 1024, reach: 100, height: 3 });
  scene.add(rig.plain(100), kit.block(7.6, 0.32, 3.5, kit.paint('shade'), 0, 0.16, 0));
  rig.cover(0, 1, 0, 5);
  const target = new THREE.Vector3(...aim), view = new THREE.Vector3(...from);
  return { scene, camera, frame(aspect) {
    const wide = aspect >= 1;
    const distance = kit.fit(camera, aspect, 8 / (wide ? 0.55 : 0.95), 3.8 / (wide ? 0.8 : 0.56));
    kit.look(camera, target, view, distance, wide ? 0.39 : 0, wide ? 0 : 0.25);
  } };
}
