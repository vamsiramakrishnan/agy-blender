import * as THREE from 'three';
import { gsap } from 'gsap';
import { createArchitecturalFloor, makeLabelTexture } from '../EnvironmentStudio.js';

/**
 * Scene 6 — KEEP THE PREFIX INTACT (Deep cool-slate crystal chamber)
 * Beat 0: Sweeping wall of 22 illuminated prompt-cache blocks: sapphire prefix (0..15) + amber suffix (16..21).
 * Beat 1: A crimson mutation hits block 6 in the middle — shattering and tilting every downstream block (6..21) into dark cache-miss glass.
 * Beat 2: The sapphire prefix snaps back into flawless alignment behind a brushed-brass PREFIX LOCKED bar while deterministic digest blocks append cleanly to the tail.
 */
export function createScene06Prefix(_models, envMap) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b1019');
  scene.fog = new THREE.Fog('#0b1019', 14, 34);
  scene.environment = envMap;

  const hemi = new THREE.HemisphereLight(0x7fb4f2, 0x0c111a, 0.85);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xeef6ff, 2.1);
  key.position.set(5, 8, 8);
  scene.add(key);

  const blueGlow = new THREE.PointLight(0x2d7ff9, 10, 18);
  blueGlow.position.set(-3.2, 1.5, 3.2);
  scene.add(blueGlow);

  const amberGlow = new THREE.PointLight(0xe68a2e, 8, 16);
  amberGlow.position.set(4.5, 1.2, 2.5);
  scene.add(amberGlow);

  const floor = createArchitecturalFloor({
    baseColor: '#0d131e',
    lineColor: '#1f3149',
    fadeStart: 5,
    fadeEnd: 18,
  });
  floor.position.y = -1.6;
  scene.add(floor);

  const TOTAL = 22;
  const PREFIX_END = 15; // 0..15 are prefix, 16..21 are suffix/tail
  const BREAK_IDX = 6;
  const blocks = [];
  const wallGroup = new THREE.Group();
  scene.add(wallGroup);

  const blockGeo = new THREE.BoxGeometry(0.42, 2.25, 0.56);
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc99a49, metalness: 0.92, roughness: 0.22 });

  for (let i = 0; i < TOTAL; i++) {
    const isPrefix = i <= PREFIX_END;
    const x = (i - (TOTAL - 1) * 0.5) * 0.52;
    const z = Math.pow(x * 0.14, 2) * -1.4; // subtle architectural curve

    const mat = new THREE.MeshPhysicalMaterial({
      color: isPrefix ? 0x1d4ed8 : 0xd97706,
      emissive: isPrefix ? 0x1d4ed8 : 0xd97706,
      emissiveIntensity: isPrefix ? 0.45 : 0.5,
      roughness: 0.16,
      metalness: 0.18,
      transparent: true,
      opacity: 0.92,
    });

    const mesh = new THREE.Mesh(blockGeo, mat);
    mesh.position.set(x, -0.25, z);
    mesh.rotation.y = -x * 0.045;
    wallGroup.add(mesh);

    blocks.push({
      idx: i,
      isPrefix,
      mesh,
      mat,
      basePos: mesh.position.clone(),
      baseRotY: mesh.rotation.y,
    });
  }

  // Brushed-brass PREFIX LOCKED clamping rail spanning blocks 0..15 (Beat 2)
  const lockRailGroup = new THREE.Group();
  const railSpan = 16 * 0.52;
  const railCenterX = (-10.5 + 4.5) * 0.5 * 0.52;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(railSpan + 0.3, 0.11, 0.72), brassMat);
  topBar.position.set(railCenterX, 1.02, -0.1);
  lockRailGroup.add(topBar);

  const botBar = new THREE.Mesh(new THREE.BoxGeometry(railSpan + 0.3, 0.11, 0.72), brassMat);
  botBar.position.set(railCenterX, -1.52, -0.1);
  lockRailGroup.add(botBar);

  const lockTex = makeLabelTexture({
    width: 480,
    height: 112,
    bg: '#0c233a',
    border: '#34d399',
    kicker: 'SHARED PROMPT PREFIX',
    title: 'LOCKED · BYTE-IDENTICAL',
    titleColor: '#6ee7b7',
    kickerColor: '#38bdf8',
    titleSize: 28,
    align: 'center',
  });
  const lockPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 0.58),
    new THREE.MeshBasicMaterial({ map: lockTex, transparent: true, opacity: 0.0 }),
  );
  lockPlaque.position.set(railCenterX, 1.56, 0.1);
  lockRailGroup.add(lockPlaque);

  lockRailGroup.scale.set(1, 0.001, 1);
  scene.add(lockRailGroup);

  // Shockwave ring centered on block 6 (Beat 1)
  const shockMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  });
  const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.54, 48), shockMat);
  shockRing.position.set(blocks[BREAK_IDX].basePos.x, -0.25, 0.65);
  scene.add(shockRing);

  function getCameraPose(beatIdx, isPortrait) {
    const zMul = isPortrait ? 1.85 : 1.0;
    const poses = [
      { pos: [0.0, 0.85, 10.6 * zMul], target: [0.0, -0.15, 0] },
      { pos: [0.9, 1.25, 10.4 * zMul], target: [0.55, -0.2, 0] },
      { pos: [0.3, 0.75, 10.8 * zMul], target: [0.25, -0.05, 0] },
    ];
    return poses[beatIdx] || poses[0];
  }

  function onBeat(beatIdx, immediate = false) {
    const dur = immediate ? 0.01 : 1.05;

    if (beatIdx === 0) {
      blocks.forEach((b) => {
        gsap.to(b.mesh.position, { x: b.basePos.x, y: b.basePos.y, z: b.basePos.z, duration: dur, ease: 'power3.out' });
        gsap.to(b.mesh.rotation, { x: 0, y: b.baseRotY, z: 0, duration: dur, ease: 'power3.out' });
        gsap.to(b.mesh.scale, { x: 1, y: 1, z: 1, duration: dur });
        b.mat.color.setHex(b.isPrefix ? 0x2563eb : 0xe68a2e);
        b.mat.emissive.setHex(b.isPrefix ? 0x1d4ed8 : 0xd97706);
        gsap.to(b.mat, { emissiveIntensity: b.isPrefix ? 0.48 : 0.52, opacity: 0.92, duration: dur });
      });
      gsap.to(lockRailGroup.scale, { y: 0.001, duration: dur * 0.5 });
      gsap.to(lockPlaque.material, { opacity: 0.0, duration: dur * 0.5 });
      gsap.to(shockMat, { opacity: 0.0, duration: dur * 0.3 });
    } else if (beatIdx === 1) {
      // Trigger crimson fracture ripple from block 6 onward!
      shockRing.scale.setScalar(0.3);
      shockMat.opacity = 0.9;
      gsap.to(shockRing.scale, { x: 7.5, y: 7.5, z: 7.5, duration: immediate ? 0.01 : 1.1, ease: 'power2.out' });
      gsap.to(shockMat, { opacity: 0.0, duration: immediate ? 0.01 : 1.1, ease: 'power2.in' });

      gsap.to(lockRailGroup.scale, { y: 0.001, duration: dur * 0.4 });
      gsap.to(lockPlaque.material, { opacity: 0.0, duration: dur * 0.4 });

      blocks.forEach((b) => {
        if (b.idx < BREAK_IDX) {
          gsap.to(b.mesh.position, { y: b.basePos.y, z: b.basePos.z, duration: dur });
          gsap.to(b.mesh.rotation, { x: 0, z: 0, duration: dur });
          b.mat.color.setHex(0x2563eb);
          b.mat.emissive.setHex(0x1d4ed8);
          gsap.to(b.mat, { emissiveIntensity: 0.48, opacity: 0.92, duration: dur });
        } else {
          const offset = b.idx - BREAK_IDX;
          const delay = immediate ? 0 : offset * 0.042;
          const isEpicenter = b.idx === BREAK_IDX;
          gsap.to(b.mesh.position, {
            y: b.basePos.y - (isEpicenter ? 0.38 : 0.18 + Math.sin(offset * 1.7) * 0.25),
            z: b.basePos.z + (isEpicenter ? 0.65 : (offset % 2 === 0 ? 0.35 : -0.35)),
            duration: dur * 0.85,
            delay,
            ease: 'power2.out',
          });
          gsap.to(b.mesh.rotation, {
            x: (offset % 2 === 0 ? 1 : -1) * 0.22,
            z: (isEpicenter ? 0.28 : (offset % 3 - 1) * 0.16),
            duration: dur * 0.85,
            delay,
            ease: 'power2.out',
          });
          b.mat.color.setHex(isEpicenter ? 0xef4444 : 0x262e3a);
          b.mat.emissive.setHex(isEpicenter ? 0xdc2626 : 0x5c1a1a);
          gsap.to(b.mat, {
            emissiveIntensity: isEpicenter ? 1.35 : 0.18,
            opacity: isEpicenter ? 0.98 : 0.58,
            duration: dur * 0.6,
            delay,
          });
        }
      });
    } else {
      // Heal prefix crystal cleanly behind brass lock bar; snap compact tail digests neatly on right
      blocks.forEach((b) => {
        const delay = immediate ? 0 : b.idx * 0.02;
        if (b.isPrefix) {
          gsap.to(b.mesh.position, { x: b.basePos.x, y: b.basePos.y, z: b.basePos.z, duration: dur, delay, ease: 'power3.out' });
          gsap.to(b.mesh.rotation, { x: 0, y: b.baseRotY, z: 0, duration: dur, delay, ease: 'power3.out' });
          gsap.to(b.mesh.scale, { x: 1, y: 1, z: 1, duration: dur, delay });
          b.mat.color.setHex(0x2563eb);
          b.mat.emissive.setHex(0x0ea5e9);
          gsap.to(b.mat, { emissiveIntensity: 0.58, opacity: 0.94, duration: dur, delay });
        } else {
          // Tail digests slide in crisp and compact
          const tailStep = b.idx - PREFIX_END - 1;
          const tailH = 0.62 + (tailStep % 2) * 0.14;
          gsap.to(b.mesh.position, {
            x: b.basePos.x + 0.35,
            y: b.basePos.y - (1.0 - tailH) * 1.1,
            z: b.basePos.z,
            duration: dur,
            delay: immediate ? 0 : 0.3 + tailStep * 0.07,
            ease: 'back.out(1.4)',
          });
          gsap.to(b.mesh.rotation, { x: 0, y: b.baseRotY, z: 0, duration: dur, delay });
          gsap.to(b.mesh.scale, { y: tailH, duration: dur, delay });
          b.mat.color.setHex(0xf59e0b);
          b.mat.emissive.setHex(0xe0522b);
          gsap.to(b.mat, { emissiveIntensity: 0.72, opacity: 0.96, duration: dur, delay });
        }
      });
      gsap.to(lockRailGroup.scale, { y: 1, duration: dur, delay: immediate ? 0 : 0.25, ease: 'power3.out' });
      gsap.to(lockPlaque.material, { opacity: 0.98, duration: dur * 0.7, delay: immediate ? 0 : 0.45 });
    }
  }

  function update(time) {
    // Gentle crystalline shimmer along prefix
    blocks.forEach((b, i) => {
      if (b.isPrefix && b.mat.emissiveIntensity > 0.3) {
        b.mat.emissiveIntensity = 0.48 + Math.sin(time * 2.2 - i * 0.35) * 0.08;
      }
    });
  }

  return { scene, getCameraPose, onBeat, update };
}
