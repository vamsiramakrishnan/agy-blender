// Run inside a copy of the starter against the workspace's real three.js and theme kit.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import * as kit from './src/kit.js';
import { THEMES } from './src/theme.js';
import { cascade } from './src/mechanisms/cascade.js';
import { connections } from './src/mechanisms/connections.js';
import { path } from './src/mechanisms/path.js';

const v = (...xyz) => new THREE.Vector3(...xyz);
const matrix = (mesh, i) => { const m = new THREE.Matrix4(); mesh.getMatrixAt(i, m); return m; };
const near = (a, b) => assert.ok(a.distanceTo(b) < 1e-5, `${a.toArray()} != ${b.toArray()}`);
// The actual ends of the rendered box in world space, including all ancestor transforms.
function end(mesh, i, side) {
  return mesh.localToWorld(v(0, side / 2, 0).applyMatrix4(matrix(mesh, i)));
}

test('a fall has a fixed hinge, an ordered front and an unaffected suffix', () => {
  const bases = [[-2, 1, 3], [0, 1, 3], [2, 1, 3], [4, 1, 3]];
  const { mesh, fall } = cascade(kit, { bases, size: [0.25, 2, 0.8], stagger: 1 });
  fall(0.5, 0, 3);
  const pose = mesh.instanceMatrix.array.slice();
  for (let i = 0; i < 4; i++) near(v().applyMatrix4(matrix(mesh, i)), v(...bases[i]));
  near(v(0, 2, 0).applyMatrix4(matrix(mesh, 0)), v(0, 1, 3)); // the first tip is down
  const middle = v(0, 2, 0).applyMatrix4(matrix(mesh, 1));
  assert.ok(middle.x > 0 && middle.y > 1 && middle.y < 3);
  near(v(0, 2, 0).applyMatrix4(matrix(mesh, 2)), v(2, 3, 3)); // next has not started
  fall(1, 0, 3);
  near(v(0, 2, 0).applyMatrix4(matrix(mesh, 3)), v(4, 3, 3));
  fall(0.2, 2, 4); fall(0.5, 0, 3);
  assert.deepEqual(mesh.instanceMatrix.array, pose);
  assert.throws(() => fall(1, 2, 5), /range/);
  assert.equal(cascade(kit).mesh.count, 0);
});

test('track and cargo share arc length, but revealing one never moves the other', () => {
  const route = path(kit, { points: [[0, 0, 0], [0, 0, 0], [1, 0, 0], [1, 3, 0]] });
  assert.equal(route.length, 4);
  near(route.at(-1), v()); near(route.at(0.25), v(1, 0, 0)); near(route.at(2), v(1, 3, 0));
  const stage = new THREE.Group(), rack = new THREE.Group(), cargo = new THREE.Group();
  rack.rotation.x = 0.8; rack.scale.set(0.7, 1.2, 2);
  route.mesh.position.set(1, 2, 3); route.mesh.rotation.z = 0.6;
  stage.add(rack, route.mesh); rack.add(cargo); cargo.scale.set(2, 1, 3); cargo.rotation.z = 0.2;
  route.carry(cargo, 0.5); route.grow(0.5);
  near(end(route.mesh, 1, 1), route.mesh.localToWorld(v(1, 1, 0)));
  near(cargo.getWorldPosition(v()), end(route.mesh, 1, 1));
  const position = cargo.position.clone();
  route.grow(0); assert.equal(route.mesh.count, 0); near(cargo.position, position);
  route.carry(cargo, 1); route.grow(0.5); route.carry(cargo, 0.5); near(cargo.position, position);
  assert.equal(cargo.rotation.z, 0.2); near(cargo.scale, v(2, 1, 3));
  const dot = path(kit, { points: [[4, 5, 6], [4, 5, 6]] });
  near(dot.at(0.5), v(4, 5, 6)); assert.equal(dot.mesh.count, 0);
  assert.throws(() => path(kit, { points: [] }), /waypoint/);
});

test('a half-joined moving port stays attached through reparenting and theme changes', () => {
  const a = new THREE.Group(), b = new THREE.Group(), mount = new THREE.Group();
  const source = path(kit, { points: [[0, 0, 0], [6, 0, 0]] });
  const { mesh, join } = connections(kit, { nodes: { a, b }, edges: [['a', 'a'], ['a', 'b'], ['b', 'a']] });
  mount.scale.set(2, 3, 0.8); mount.rotation.z = 0.3; mount.position.set(-2, -1, 1); mount.add(mesh, b);
  b.position.set(2, 1, 2); source.carry(a, 0.75);
  function check() {
    assert.equal(mesh.count, 1);
    near(end(mesh, 0, -1), a.getWorldPosition(v()));
    near(end(mesh, 0, 1), a.getWorldPosition(v()).lerp(b.getWorldPosition(v()), 0.5));
  }
  join([1, 0.5, 0]); check();
  mount.add(a); source.carry(a, 0.2); join([0, 0.5, 0]); check();
  const baseWidth = v().setFromMatrixColumn(matrix(mesh, 0), 0).length();
  kit.useTheme({ name: 'glyph', ...THEMES.glyph }); check();
  assert.equal(mesh.material.color.getHexString(), THEMES.glyph.colours.ink.slice(1));
  assert.ok(Math.abs(v().setFromMatrixColumn(matrix(mesh, 0), 0).length() - baseWidth * THEMES.glyph.line) < 1e-5);
  assert.throws(() => join([1]), /one share/);
  assert.throws(() => connections(kit, { nodes: { a }, edges: [['a', 'missing']] }), /missing/);
  assert.equal(connections(kit).mesh.count, 0);
});

test('batch size changes the instance count and keeps one geometry per mechanism', () => {
  const points = Array.from({ length: 512 }, (_, x) => [x, 0, 0]);
  const a = new THREE.Group(), b = new THREE.Group();
  b.position.y = 2;
  for (const [mesh, count] of [
    [cascade(kit, { bases: points }).mesh, 512], [path(kit, { points }).mesh, 511],
    [connections(kit, { nodes: { a, b }, edges: points.map(() => ['a', 'b']) }).mesh, 512],
  ]) {
    assert.ok(mesh.isInstancedMesh); assert.equal(mesh.count, count);
    assert.equal(mesh.children.length, 0); assert.equal(mesh.geometry.index.count / 3, 12);
  }
});
