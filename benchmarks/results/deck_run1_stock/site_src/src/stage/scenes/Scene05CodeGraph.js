import * as THREE from 'three';
import { gsap } from 'gsap';
import { createArchitecturalFloor, makeLabelTexture } from '../EnvironmentStudio.js';

/**
 * Scene 5 — FIND CODE WITHOUT READING FILES (Warm architectural light-stone gallery)
 * Beat 0: 6x6 architectural grid of 36 frosted-glass file monoliths (src/ctx/*.py).
 * Beat 1: Golden ctx pack scan ring sweeps the grid; hero refs.py opens ONE glowing amber cross-section slice (def parse_ref).
 * Beat 2: 6 luminous arched optical call-site arcs (ctx refs) leap from parse_ref to exact call slices across 5 neighboring files.
 */
export function createScene05CodeGraph(_models, envMap) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f0ece3');
  scene.fog = new THREE.Fog('#f0ece3', 14, 34);
  scene.environment = envMap;

  const hemi = new THREE.HemisphereLight(0xfffdf8, 0xc7c0b2, 1.1);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff4e2, 2.1);
  key.position.set(7, 11, 7);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xa3cbf5, 0.85);
  rim.position.set(-7, 6, -6);
  scene.add(rim);

  const floor = createArchitecturalFloor({
    baseColor: '#ece7dc',
    lineColor: '#c9c0b0',
    fadeStart: 6,
    fadeEnd: 20,
    gridScale: 0.75,
  });
  floor.position.y = -1.6;
  scene.add(floor);

  const COLS = 6;
  const ROWS = 6;
  const SPACING = 1.45;
  const monoliths = [];

  const HERO_IDX = 14; // refs.py near center-left
  const CALLER_INDICES = [2, 8, 16, 21, 27, 32]; // 6 caller files
  const PACK_TOP_INDICES = new Set([HERO_IDX, 2, 8, 15, 16, 21, 27, 32]); // 8 ranked files from ctx pack

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc99a49, metalness: 0.9, roughness: 0.24 });

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const idx = r * COLS + c;
      const x = (c - (COLS - 1) * 0.5) * SPACING;
      const z = (r - (ROWS - 1) * 0.5) * SPACING;
      const seed = Math.abs(Math.sin(idx * 12.9898) * 43758.5453) % 1;
      const h = 1.55 + seed * 1.45;
      const isHero = idx === HERO_IDX;
      const isPack = PACK_TOP_INDICES.has(idx);
      const isCaller = CALLER_INDICES.includes(idx);

      const group = new THREE.Group();
      group.position.set(x, -1.6, z);

      // Frosted architectural glass monolith
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: isHero ? 0x263242 : 0xd8d3c8,
        roughness: 0.22,
        metalness: 0.08,
        transparent: true,
        opacity: isHero ? 0.82 : 0.58,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, h, 0.42), glassMat);
      body.position.y = h * 0.5;
      group.add(body);

      // Brass datum base plate
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 0.50), brassMat);
      base.position.y = 0.035;
      group.add(base);

      // Targeted symbol slice embedded inside hero & caller monoliths
      let slice = null;
      const sliceY = isHero ? h * 0.56 : h * (0.35 + (idx % 3) * 0.22);
      if (isHero || isCaller) {
        const sliceMat = new THREE.MeshStandardMaterial({
          color: isHero ? 0xe04f2b : 0x2d7ff9,
          emissive: isHero ? 0xe04f2b : 0x2d7ff9,
          emissiveIntensity: 0.0,
          roughness: 0.25,
          transparent: true,
          opacity: 0.0,
        });
        slice = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.16, 0.52), sliceMat);
        slice.position.y = sliceY;
        group.add(slice);
      }

      scene.add(group);
      monoliths.push({
        idx,
        group,
        body,
        glassMat,
        slice,
        sliceWorld: new THREE.Vector3(x, -1.6 + sliceY, z),
        height: h,
        isHero,
        isPack,
        isCaller,
      });
    }
  }

  // Sweeping golden ctx pack scan ring (Beat 1)
  const scanRingMat = new THREE.MeshBasicMaterial({
    color: 0xe68a2e,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  });
  const scanRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 0.96, 64), scanRingMat);
  scanRing.rotation.x = -Math.PI * 0.5;
  scanRing.position.set(0, -1.48, 0);
  scene.add(scanRing);

  // Symbol callout plaque above hero refs.py (Beat 1 & 2)
  const symTex = makeLabelTexture({
    width: 480,
    height: 128,
    bg: '#161b24',
    border: '#e04f2b',
    kicker: 'CTX DEF · SCIP INDEX',
    title: 'refs.py : parse_ref',
    sub: '1 slice opened · 35 files unread',
    titleColor: '#fde68a',
    kickerColor: '#f58c52',
    titleSize: 28,
  });
  const symPlaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 0.62),
    new THREE.MeshBasicMaterial({ map: symTex, transparent: true, opacity: 0.0 }),
  );
  const heroObj = monoliths[HERO_IDX];
  symPlaque.position.set(heroObj.sliceWorld.x, -1.6 + heroObj.height + 0.65, heroObj.sliceWorld.z);
  scene.add(symPlaque);

  // 6 Curved optical call-site arcs (ctx refs) springing from hero slice to caller slices (Beat 2)
  const arcUniforms = {
    uTime: { value: 0 },
    uReveal: { value: 0 },
  };
  const arcMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: arcUniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uReveal;
      varying vec2 vUv;
      void main() {
        if (vUv.x > uReveal) discard;
        float pulse = 0.65 + 0.35 * sin(vUv.x * 20.0 - uTime * 5.0);
        vec3 col = mix(vec3(0.88, 0.31, 0.17), vec3(0.18, 0.50, 0.96), vUv.x);
        gl_FragColor = vec4(col * (0.9 + pulse * 0.4), 0.92 * min(1.0, uReveal * 3.0));
      }
    `,
  });

  CALLER_INDICES.forEach((cIdx) => {
    const target = monoliths[cIdx];
    const start = heroObj.sliceWorld.clone();
    const end = target.sliceWorld.clone();
    const mid = start.clone().lerp(end, 0.5);
    mid.y = Math.max(start.y, end.y) + 1.35;
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.028, 10, false), arcMat);
    scene.add(tube);
  });

  function getCameraPose(beatIdx, isPortrait) {
    const zMul = isPortrait ? 1.52 : 1.0;
    const poses = [
      { pos: [5.4 * zMul, 4.4, 6.2 * zMul], target: [0.0, -0.35, 0.0] },
      { pos: [1.6 * zMul, 2.5, 5.2 * zMul], target: [heroObj.sliceWorld.x, -0.25, heroObj.sliceWorld.z] },
      { pos: [4.2 * zMul, 3.8, 6.6 * zMul], target: [0.2, 0.0, 0.2] },
    ];
    return poses[beatIdx] || poses[0];
  }

  function onBeat(beatIdx, immediate = false) {
    const dur = immediate ? 0.01 : 1.1;

    if (beatIdx === 0) {
      monoliths.forEach((m) => {
        gsap.to(m.glassMat, { opacity: m.isHero ? 0.65 : 0.56, duration: dur });
        if (m.slice) {
          gsap.to(m.slice.material, { opacity: 0.0, emissiveIntensity: 0.0, duration: dur * 0.6 });
        }
      });
      gsap.to(symPlaque.material, { opacity: 0.0, duration: dur * 0.5 });
      gsap.to(arcUniforms.uReveal, { value: 0.0, duration: dur * 0.5 });
      gsap.to(scanRingMat, { opacity: 0.0, duration: dur * 0.4 });
    } else if (beatIdx === 1) {
      monoliths.forEach((m) => {
        gsap.to(m.glassMat, {
          opacity: m.isHero ? 0.88 : m.isPack ? 0.62 : 0.24,
          duration: dur,
        });
        if (m.slice) {
          gsap.to(m.slice.material, {
            opacity: m.isHero ? 1.0 : 0.0,
            emissiveIntensity: m.isHero ? 1.35 : 0.0,
            duration: dur,
          });
        }
      });
      // Animate golden scan ring pulse outward
      scanRing.scale.setScalar(0.2);
      scanRingMat.opacity = 0.85;
      gsap.to(scanRing.scale, { x: 6.2, y: 6.2, z: 6.2, duration: immediate ? 0.01 : 1.35, ease: 'power2.out' });
      gsap.to(scanRingMat, { opacity: 0.0, duration: immediate ? 0.01 : 1.35, ease: 'power2.in' });

      gsap.to(symPlaque.material, { opacity: 0.98, duration: dur * 0.8, delay: immediate ? 0 : 0.25 });
      gsap.to(arcUniforms.uReveal, { value: 0.0, duration: dur * 0.4 });
    } else {
      monoliths.forEach((m) => {
        gsap.to(m.glassMat, {
          opacity: m.isHero ? 0.9 : m.isCaller ? 0.68 : 0.18,
          duration: dur,
        });
        if (m.slice) {
          gsap.to(m.slice.material, {
            opacity: 1.0,
            emissiveIntensity: m.isHero ? 1.4 : 1.15,
            duration: dur,
          });
        }
      });
      gsap.to(symPlaque.material, { opacity: 0.95, duration: dur * 0.6 });
      gsap.to(arcUniforms.uReveal, { value: 1.0, duration: immediate ? 0.01 : 1.15, ease: 'power2.out' });
    }
  }

  function update(time) {
    arcUniforms.uTime.value = time;
    symPlaque.position.y = -1.6 + heroObj.height + 0.65 + Math.sin(time * 1.6) * 0.04;
  }

  return { scene, getCameraPose, onBeat, update };
}
