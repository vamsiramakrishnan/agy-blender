import * as THREE from 'three';
import { gsap } from 'gsap';
import { createArchitecturalFloor, makeLabelTexture } from '../EnvironmentStudio.js';

/**
 * Scene 4 — CONTENT ANCHORS (Warm architectural daylight studio)
 * Beat 0: Vertical stack of stone code slabs (m.py). Lines 4:5 (def beta) glow warm brass; bare red pointer hits slot 4.
 * Beat 1: 3 new import slabs drop onto the top of the file, shifting def beta down 3 slots. Bare red pointer stays fixed on slot 4 -> silent drift (exit 0).
 * Beat 2: Blender magnetic_tag (@07407f1c) rides down the vertical steel rail, locking its machined key-teeth cleanly onto the shifted def beta slab!
 */
export function createScene04Anchors(models, envMap) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#efece4');
  scene.fog = new THREE.Fog('#efece4', 13, 30);
  scene.environment = envMap;

  const hemi = new THREE.HemisphereLight(0xfffbf2, 0xc7bfb0, 1.05);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff4e0, 2.2);
  key.position.set(6, 9, 7);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x9bc4f2, 0.85);
  rim.position.set(-7, 4, -4);
  scene.add(rim);

  const floor = createArchitecturalFloor({
    baseColor: '#eae6dc',
    lineColor: '#c6beae',
    fadeStart: 5,
    fadeEnd: 17,
  });
  floor.position.y = -2.35;
  scene.add(floor);

  const SLAB_H = 0.36;
  const SLAB_GAP = 0.07;
  const STEP = SLAB_H + SLAB_GAP;
  const TOP_Y = 2.0;

  const codeLines = [
    'L1  import pathlib',
    'L2  def alpha():',
    'L3      return 1',
    'L4  def beta():      # target',
    'L5      return 2     # target',
    'L6  def gamma():',
    'L7      return 3',
    'L8  def delta():',
    'L9      return 4',
  ];

  const insertedLines = [
    '+1  import os',
    '+2  import sys',
    '+3  import hashlib',
  ];

  const slabGeo = new THREE.BoxGeometry(2.75, SLAB_H, 0.68);
  const stoneSideMat = new THREE.MeshStandardMaterial({ color: 0xdad4c7, roughness: 0.72, metalness: 0.08 });
  const targetSideMat = new THREE.MeshStandardMaterial({ color: 0xc99a49, roughness: 0.28, metalness: 0.85 });
  const insertSideMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.38, metalness: 0.35 });

  function makeSlab(text, isTarget, isInsert) {
    const tex = makeLabelTexture({
      width: 512,
      height: 80,
      bg: isTarget ? '#221c12' : isInsert ? '#13243b' : '#f7f4ec',
      border: isTarget ? '#d4a24c' : isInsert ? '#38bdf8' : '#cec7b8',
      title: text,
      titleColor: isTarget ? '#fde68a' : isInsert ? '#93c5fd' : '#262b33',
      titleSize: 24,
      align: 'left',
    });
    const side = isTarget ? targetSideMat : isInsert ? insertSideMat : stoneSideMat;
    const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.08 });
    return new THREE.Mesh(slabGeo, [side, side, side, side, faceMat, side]);
  }

  const stackGroup = new THREE.Group();
  stackGroup.position.set(-0.65, 0, 0);
  scene.add(stackGroup);

  const baseSlabs = [];
  codeLines.forEach((line, idx) => {
    const isTarget = idx === 3 || idx === 4;
    const mesh = makeSlab(line, isTarget, false);
    const y0 = TOP_Y - idx * STEP;
    mesh.position.set(0, y0, 0);
    mesh.userData.baseY = y0;
    stackGroup.add(mesh);
    baseSlabs.push(mesh);
  });

  const insertSlabs = [];
  insertedLines.forEach((line, idx) => {
    const mesh = makeSlab(line, false, true);
    const targetY = TOP_Y - idx * STEP;
    mesh.position.set(0, targetY + 3.2, 0);
    mesh.userData.targetY = targetY;
    mesh.scale.setScalar(0.001);
    stackGroup.add(mesh);
    insertSlabs.push(mesh);
  });

  // Bare unanchored position laser pointer on the LEFT (-X) aiming rigidly at slot index 3 (L4)
  const slot4Y = TOP_Y - 3 * STEP;
  const laserEmitter = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.28, 0.34),
    new THREE.MeshStandardMaterial({ color: 0x252a33, metalness: 0.8, roughness: 0.3 }),
  );
  laserEmitter.position.set(-3.35, slot4Y, 0);
  scene.add(laserEmitter);

  const laserBeamMat = new THREE.MeshBasicMaterial({
    color: 0xe04f2b,
    transparent: true,
    opacity: 0.9,
  });
  const laserBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.35, 16), laserBeamMat);
  laserBeam.rotation.z = Math.PI * 0.5;
  laserBeam.position.set(-2.65, slot4Y, 0);
  scene.add(laserBeam);

  // Silent-drift warning plaque beside slot 4 (Beat 1)
  const driftTex = makeLabelTexture({
    width: 448,
    height: 128,
    bg: '#2b1315',
    border: '#ef4444',
    kicker: 'UNANCHORED --lines 4:5',
    title: 'WRONG CODE · exit 0',
    sub: '99.9% silent drift across shifting edits',
    titleColor: '#fca5a5',
    kickerColor: '#ef4444',
    titleSize: 28,
  });
  const driftPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 0.62),
    new THREE.MeshBasicMaterial({ map: driftTex, transparent: true, opacity: 0.0 }),
  );
  driftPlaque.position.set(-3.15, slot4Y + 0.65, 0.3);
  scene.add(driftPlaque);

  // Precision stainless vertical guide rail on the RIGHT (+X) for Blender magnetic_tag
  const railMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, 5.2, 24),
    new THREE.MeshStandardMaterial({ color: 0x7b8390, metalness: 0.92, roughness: 0.2 }),
  );
  railMesh.position.set(1.98, 0.15, 0);
  scene.add(railMesh);

  // Brass rail caps
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc99a49, metalness: 0.92, roughness: 0.22 });
  for (const ry of [2.75, -2.32]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 24), brassMat);
    cap.position.set(1.98, ry, 0);
    scene.add(cap);
  }

  // Hero Blender model: magnetic_tag (@07407f1c)
  const tag = models.clone('magneticTag');
  const targetMidYInitial = TOP_Y - 3.5 * STEP;
  const targetMidYShifted = TOP_Y - 6.5 * STEP;
  tag.position.set(1.38, targetMidYInitial, 0);
  tag.scale.setScalar(0.95);
  scene.add(tag);

  // Grab the StatusRing mesh inside magnetic_tag to shift its glow color!
  const statusRing = tag.getObjectByName('StatusRing');

  // Relocated verification plaque next to the locked anchor (Beat 2)
  const anchorTex = makeLabelTexture({
    width: 480,
    height: 144,
    bg: '#0e1d30',
    border: '#38bdf8',
    kicker: 'ANCHOR @07407f1c · RELOCATED',
    title: 'L4:5 → L7:8 VERIFIED',
    sub: '1,452 relocated · 466 refused · 0 wrong',
    titleColor: '#7dd3fc',
    kickerColor: '#38bdf8',
    subColor: '#fde68a',
    titleSize: 26,
  });
  const anchorPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 0.64),
    new THREE.MeshBasicMaterial({ map: anchorTex, transparent: true, opacity: 0.0 }),
  );
  anchorPlaque.position.set(2.05, targetMidYShifted + 0.82, 0.35);
  scene.add(anchorPlaque);

  function getCameraPose(beatIdx, isPortrait) {
    const zMul = isPortrait ? 2.02 : 1.0;
    const poses = [
      { pos: [0.1, 0.65, 6.4 * zMul], target: [-0.25, 0.35, 0] },
      { pos: [-0.7, 0.75, 6.9 * zMul], target: [-0.75, 0.25, 0] },
      { pos: [0.75, -0.35, 6.8 * zMul], target: [0.35, -0.55, 0] },
    ];
    return poses[beatIdx] || poses[0];
  }

  function setStatusColor(hex) {
    if (statusRing && statusRing.material) {
      statusRing.material.color.setHex(hex);
      if (statusRing.material.emissive) statusRing.material.emissive.setHex(hex);
    }
  }

  function onBeat(beatIdx, immediate = false) {
    const dur = immediate ? 0.01 : 1.1;

    if (beatIdx === 0) {
      baseSlabs.forEach((s) => {
        gsap.to(s.position, { y: s.userData.baseY, duration: dur, ease: 'power3.out' });
      });
      insertSlabs.forEach((s) => {
        gsap.to(s.position, { y: s.userData.targetY + 3.2, duration: dur * 0.7 });
        gsap.to(s.scale, { x: 0.001, y: 0.001, z: 0.001, duration: dur * 0.5 });
      });
      gsap.to(tag.position, { x: 1.55, y: targetMidYInitial, duration: dur, ease: 'power3.out' });
      gsap.to(laserBeamMat, { opacity: 0.9, duration: dur * 0.5 });
      gsap.to(driftPlaque.material, { opacity: 0.0, duration: dur * 0.5 });
      gsap.to(anchorPlaque.material, { opacity: 0.0, duration: dur * 0.5 });
      setStatusColor(0x94a3b8);
    } else if (beatIdx === 1) {
      // Shift original slabs down by 3 slots; drop in 3 blue import slabs at top
      baseSlabs.forEach((s) => {
        gsap.to(s.position, { y: s.userData.baseY - 3 * STEP, duration: dur, ease: 'power3.inOut' });
      });
      insertSlabs.forEach((s, idx) => {
        gsap.to(s.scale, { x: 1, y: 1, z: 1, duration: dur * 0.5, delay: immediate ? 0 : idx * 0.08 });
        gsap.to(s.position, {
          y: s.userData.targetY,
          duration: dur,
          delay: immediate ? 0 : idx * 0.08,
          ease: 'bounce.out',
        });
      });
      // Tag waits briefly above before tracking on Beat 2
      gsap.to(tag.position, { x: 1.55, y: targetMidYInitial, duration: dur * 0.7 });
      gsap.to(laserBeamMat, { opacity: 1.0, duration: dur * 0.4 });
      gsap.to(driftPlaque.material, { opacity: 0.98, duration: dur * 0.7, delay: immediate ? 0 : 0.35 });
      gsap.to(anchorPlaque.material, { opacity: 0.0, duration: dur * 0.4 });
      setStatusColor(0xef4444);
    } else {
      // Keep shifted slabs in place; Blender magnetic_tag glides down the rail & snaps its key-teeth into def beta!
      baseSlabs.forEach((s) => {
        gsap.to(s.position, { y: s.userData.baseY - 3 * STEP, duration: dur * 0.6 });
      });
      insertSlabs.forEach((s) => {
        gsap.to(s.scale, { x: 1, y: 1, z: 1, duration: dur * 0.4 });
        gsap.to(s.position, { y: s.userData.targetY, duration: dur * 0.6 });
      });
      gsap.to(driftPlaque.material, { opacity: 0.18, duration: dur * 0.5 });
      gsap.to(laserBeamMat, { opacity: 0.25, duration: dur * 0.5 });
      gsap.to(tag.position, {
        y: targetMidYShifted,
        duration: dur,
        ease: 'power3.inOut',
        onComplete: () => {
          gsap.to(tag.position, { x: 1.28, duration: immediate ? 0.01 : 0.35, ease: 'back.out(2)' });
        },
      });
      if (immediate) tag.position.set(1.28, targetMidYShifted, 0);
      setStatusColor(0x38bdf8);
      gsap.to(anchorPlaque.material, { opacity: 0.98, duration: dur * 0.7, delay: immediate ? 0 : 0.55 });
    }
  }

  function update(time) {
    laserBeam.scale.set(1 + Math.sin(time * 8) * 0.15, 1, 1 + Math.sin(time * 8) * 0.15);
  }

  return { scene, getCameraPose, onBeat, update };
}
