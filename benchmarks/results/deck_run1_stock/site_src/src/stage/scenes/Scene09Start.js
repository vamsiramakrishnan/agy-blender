import * as THREE from 'three';
import { gsap } from 'gsap';
import { createArchitecturalFloor, makeLabelTexture } from '../EnvironmentStudio.js';

/**
 * Scene 9 — START WITH ONE COMMAND (Warm archival ivory studio — bookending Scene 1)
 * Beat 0: All 4 bespoke Blender instruments (vault_cabinet, magnetic_tag, ledger_hub, restraint_clasp) aligned harmoniously on a gallery datum rail.
 * Beat 1: Camera glides in smoothly toward the gleaming restraint_clasp above a sculpted dark-slate terminal plinth.
 * Beat 2: The clasp opens gently around a luminous command card displaying: $ ctx run -- pytest -q.
 */
export function createScene09Start(models, envMap) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f3efe6');
  scene.fog = new THREE.Fog('#f3efe6', 14, 34);
  scene.environment = envMap;

  const hemi = new THREE.HemisphereLight(0xfffcf5, 0xcac2b2, 1.1);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff4e2, 2.25);
  key.position.set(6, 10, 8);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x9ec6f2, 0.85);
  rim.position.set(-7, 5, -5);
  scene.add(rim);

  const floor = createArchitecturalFloor({
    baseColor: '#efeae0',
    lineColor: '#c9bfae',
    fadeStart: 5.5,
    fadeEnd: 18,
  });
  floor.position.y = -1.7;
  scene.add(floor);

  // Continuous gallery stone datum plinth + brass datum rail
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe3dcd0, roughness: 0.76, metalness: 0.04 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc99a49, metalness: 0.92, roughness: 0.22 });

  const galleryPlinth = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.34, 2.2), stoneMat);
  galleryPlinth.position.set(0, -1.52, 0);
  scene.add(galleryPlinth);

  const galleryRail = new THREE.Mesh(new THREE.BoxGeometry(12.26, 0.05, 2.26), brassMat);
  galleryRail.position.set(0, -1.33, 0);
  scene.add(galleryRail);

  // Museum lineup of all 4 Blender instruments!
  const vault = models.clone('vaultCabinet');
  vault.position.set(-4.35, -0.1, -0.1);
  vault.rotation.y = Math.PI + 0.25;
  vault.scale.setScalar(0.56);
  scene.add(vault);

  const tag = models.clone('magneticTag');
  tag.position.set(-1.9, -0.35, 0.1);
  tag.rotation.y = 0.22;
  tag.scale.setScalar(0.88);
  scene.add(tag);

  const hub = models.clone('ledgerHub');
  hub.position.set(3.85, -0.38, -0.1);
  hub.scale.setScalar(0.58);
  scene.add(hub);
  const hubSteward = hub.getObjectByName('StewardRing');

  // Center-right hero: restraint_clasp framed for Beat 1 & Beat 2
  const clasp = models.clone('restraintClasp');
  clasp.position.set(0.65, 0.15, 0.25);
  clasp.rotation.set(0.05, Math.PI, 0);
  clasp.scale.setScalar(0.98);
  scene.add(clasp);

  const jawLeft = clasp.getObjectByName('JawLeft');
  const jawRight = clasp.getObjectByName('JawRight');

  // Sculpted dark-slate terminal plinth under the clasp
  const terminalPlinth = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.22, 1.45),
    new THREE.MeshStandardMaterial({ color: 0x181d25, metalness: 0.72, roughness: 0.32 }),
  );
  terminalPlinth.position.set(0.65, -1.22, 0.25);
  scene.add(terminalPlinth);

  // Beat 2: Crisp luminous command tablet rising cleanly between the open jaws of restraint_clasp
  const cmdTex = makeLabelTexture({
    width: 640,
    height: 224,
    bg: '#101620',
    border: '#e04f2b',
    kicker: 'TRY IT ON A FAILING TEST',
    title: '$ ctx run -- pytest -q',
    sub: 'pip install ctx-harness==0.5.0 · Apache-2.0',
    titleColor: '#f8fafc',
    kickerColor: '#f58c52',
    subColor: '#7dd3fc',
    titleSize: 34,
    align: 'center',
  });

  const cmdSlab = new THREE.Mesh(
    new THREE.BoxGeometry(2.25, 0.78, 0.08),
    [
      brassMat,
      brassMat,
      brassMat,
      brassMat,
      new THREE.MeshStandardMaterial({ map: cmdTex, roughness: 0.28, metalness: 0.1 }),
      new THREE.MeshStandardMaterial({ color: 0x151b24, roughness: 0.4, metalness: 0.6 }),
    ],
  );
  cmdSlab.position.set(0.65, -0.6, 0.45);
  cmdSlab.scale.setScalar(0.001);
  scene.add(cmdSlab);

  function getCameraPose(beatIdx, isPortrait) {
    const zMul = isPortrait ? 1.88 : 1.0;
    const poses = [
      { pos: [-0.2, 1.35, 9.5 * zMul], target: [-0.2, -0.25, 0] },
      { pos: [0.65, 0.65, 5.5 * zMul], target: [0.65, 0.05, 0.25] },
      { pos: [0.65, 0.55, 5.1 * zMul], target: [0.65, 0.28, 0.35] },
    ];
    return poses[beatIdx] || poses[0];
  }

  function onBeat(beatIdx, immediate = false) {
    const dur = immediate ? 0.01 : 1.15;

    if (beatIdx === 0) {
      if (jawLeft) gsap.to(jawLeft.position, { x: -0.62, duration: dur, ease: 'power3.out' });
      if (jawRight) gsap.to(jawRight.position, { x: 0.62, duration: dur, ease: 'power3.out' });
      gsap.to(cmdSlab.scale, { x: 0.001, y: 0.001, z: 0.001, duration: dur * 0.5 });
      gsap.to(cmdSlab.position, { y: -0.6, duration: dur * 0.5 });
    } else if (beatIdx === 1) {
      if (jawLeft) gsap.to(jawLeft.position, { x: -0.78, duration: dur, ease: 'power3.out' });
      if (jawRight) gsap.to(jawRight.position, { x: 0.78, duration: dur, ease: 'power3.out' });
      gsap.to(cmdSlab.scale, { x: 0.001, y: 0.001, z: 0.001, duration: dur * 0.4 });
    } else {
      if (jawLeft) gsap.to(jawLeft.position, { x: -1.16, duration: dur, ease: 'power3.inOut' });
      if (jawRight) gsap.to(jawRight.position, { x: 1.16, duration: dur, ease: 'power3.inOut' });
      gsap.to(cmdSlab.scale, { x: 1.0, y: 1.0, z: 1.0, duration: dur, delay: immediate ? 0 : 0.2, ease: 'back.out(1.4)' });
      gsap.to(cmdSlab.position, { y: 0.18, duration: dur, delay: immediate ? 0 : 0.15, ease: 'power3.out' });
    }
  }

  function update(time, _dt, pointer) {
    clasp.position.y = 0.15 + Math.sin(time * 1.1) * 0.04;
    clasp.rotation.y = Math.PI + pointer.x * 0.06;
    tag.position.y = -0.35 + Math.sin(time * 1.3 + 1.0) * 0.05;
    if (hubSteward) hubSteward.rotation.y = time * 0.3;
  }

  return { scene, getCameraPose, onBeat, update };
}
