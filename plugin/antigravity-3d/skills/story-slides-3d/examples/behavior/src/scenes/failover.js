import * as THREE from 'three';
import { connections } from '../mechanisms/connections.js';
import { path } from '../mechanisms/path.js';
import { table } from '../table.js';

export default {
  id: 'failover', beats: [{ dur: 2, hold: 4 }, { dur: 3, hold: 4 }, { dur: 3, hold: 4 }],
  create(kit) {
    const { scene, camera, frame } = table(kit, [0, 1.4, 0], [0.4, 1.6, 10]);
    const shell = kit.paint('lit');
    // A patch panel holds the three sockets and makes the switch legible from across the room.
    scene.add(kit.block(7.25, 2.65, 0.18, kit.paint('muted'), 0, 1.645, -0.44));
    function station(name, x, y) {
      const body = kit.block(1.9, 0.86, 0.7, shell, x, y, 0);
      const plate = kit.label(name, { height: 0.2, ground: 'shade' });
      plate.position.set(0, 0, 0.36);
      const port = new THREE.Object3D();
      port.position.set(x < 0 ? 0.95 : -0.95, 0, 0);
      body.add(plate, port);
      scene.add(body);
      return port;
    }
    const nodes = { gateway: station('gateway', -2.6, 1.5), primary: station('primary', 2.6, 2.35),
      spare: station('spare', 2.6, 0.75) };
    const links = connections(kit, { nodes, edges: [['gateway', 'primary'], ['gateway', 'spare']], paint: 'lit', thickness: 0.14 });
    const route = path(kit, { points: [nodes.gateway, nodes.spare].map(port => port.getWorldPosition(new THREE.Vector3()).toArray()) });
    route.grow(0); // The active connection already draws this track.
    const request = kit.block(0.64, 0.52, 0.58, kit.glow('accent'));
    scene.add(links.mesh, route.mesh, request);
    const beacon = kit.cyl(0.2, 0.2, 0.14, kit.glow('accent-2'), 0, 0.5, 0);
    nodes.primary.parent.add(beacon);
    return { scene, camera, update(s) {
      frame(s.aspect);
      const switched = s.k(1, 0.2, 2.5);
      beacon.visible = switched < 0.5;
      links.join([1 - switched, switched]);
      route.carry(request, s.k(2, 0.2, 2.6));
    } };
  },
};
