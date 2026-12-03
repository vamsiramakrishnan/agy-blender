import * as THREE from 'three';
import { cascade } from '../mechanisms/cascade.js';
import { path } from '../mechanisms/path.js';
import { table } from '../table.js';

export default {
  id: 'marble', beats: [{ dur: 2, hold: 4 }, { dur: 3, hold: 4 }, { dur: 3, hold: 4 }],
  create(kit) {
    const { scene, camera, frame } = table(kit, [0, 1, 0], [2.7, 6.4, 9]);
    const deck = 0.32, radius = 0.29;
    const rails = path(kit, { points: [[-3.4, 1.45, 0], [-2.0, 0.55, 0], [-1.35, deck, 0]], thickness: 0.12 });
    scene.add(kit.block(0.17, 1.13, 0.5, kit.paint('shade'), -3.4, deck + 1.13 / 2, 0));
    const marble = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 16), kit.paint('accent-2'));
    const carrier = new THREE.Group();
    marble.position.y = radius + 0.06;
    marble.castShadow = true;
    carrier.add(marble);
    rails.mesh.add(carrier);
    const bases = [-0.9, -0.38, 0.14, 0.66, 2.4, 2.92].map(x => [x, deck, 0]);
    const tiles = cascade(kit, { bases, size: [0.16, 1.4, 1.05], angle: Math.acos(0.16 / 0.52) });
    scene.add(rails.mesh, tiles.mesh);
    return { scene, camera, update(s) {
      frame(s.aspect);
      rails.carry(carrier, s.k(1, 0.15, 2.6));
      tiles.fall(s.k(2, 0.15, 2.7), 0, 4);
    } };
  },
};
