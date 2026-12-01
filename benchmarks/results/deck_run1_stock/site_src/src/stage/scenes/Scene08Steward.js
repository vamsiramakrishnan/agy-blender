import * as THREE from 'three';
import { gsap } from 'gsap';
import { createArchitecturalFloor, makeLabelTexture } from '../EnvironmentStudio.js';

/**
 * Scene 8 — A STEWARD, NOT A MODEL (Deep brass-and-slate studio)
 * Beat 0: Close-up on the deterministic brass StewardRing escapement of Blender ledger_hub — ticking cleanly.
 * Beat 1: Typed handback tokens feed into 4 mechanical Steward chutes (RETRY / ESCALATE / REPLAN / STOP), recording decisions before acting.
 * Beat 2: Camera widens as two sculptural architectural monolith bars rise beside the hub: 54 (plain Claude) vs 177 (Straitjacket) held-out DeepSWE tests.
 */
export function createScene08Steward(models, envMap) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0e131b');
  scene.fog = new THREE.Fog('#0e131b', 14, 34);
  scene.environment = envMap;

  const hemi = new THREE.HemisphereLight(0x95bbe8, 0x10141c, 0.85);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffe7c6, 2.4);
  key.position.set(6, 9, 6);
  scene.add(key);

  const brassLight = new THREE.PointLight(0xe69832, 10, 14);
  brassLight.position.set(-1.5, 1.8, 2.5);
  scene.add(brassLight);

  const cyanFill = new THREE.PointLight(0x38bdf8, 6, 16);
  cyanFill.position.set(4, 2, -2);
  scene.add(cyanFill);

  const floor = createArchitecturalFloor({
    baseColor: '#101620',
    lineColor: '#243346',
    fadeStart: 5,
    fadeEnd: 19,
  });
  floor.position.y = -1.75;
  scene.add(floor);

  // Blender ledger_hub positioned left-center so sculptural DeepSWE bars rise cleanly on the right
  const hub = models.clone('ledgerHub');
  hub.position.set(-1.25, -0.35, 0);
  hub.scale.setScalar(1.08);
  scene.add(hub);

  const stewardRing = hub.getObjectByName('StewardRing');
  const ledgerCore = hub.getObjectByName('LedgerCore');

  // 4 Deterministic Decision Chutes radiating from the Steward gates (Beat 1)
  const CHUTES = [
    { label: 'RETRY_SAME', color: 0x38bdf8, angle: Math.PI * 0.25 },
    { label: 'ESCALATE', color: 0xf59e0b, angle: Math.PI * 0.75 },
    { label: 'REPLAN', color: 0xa78bfa, angle: Math.PI * 1.25 },
    { label: 'HONEST_STOP', color: 0xef4444, angle: Math.PI * 1.75 },
  ];

  const chuteGroup = new THREE.Group();
  chuteGroup.position.set(-1.25, -1.68, 0);
  scene.add(chuteGroup);

  const chuteRails = [];
  const tokens = [];

  CHUTES.forEach((c, idx) => {
    const dirX = Math.cos(c.angle);
    const dirZ = Math.sin(c.angle);

    // Chute floor strip
    const stripMat = new THREE.MeshStandardMaterial({
      color: c.color,
      emissive: c.color,
      emissiveIntensity: 0.7,
      transparent: true,
      opacity: 0.0,
      roughness: 0.25,
    });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.04, 0.22), stripMat);
    strip.position.set(dirX * 2.55, 0.03, dirZ * 2.55);
    strip.rotation.y = -c.angle;
    chuteGroup.add(strip);
    chuteRails.push(stripMat);

    // Chute label plaque at outer end
    const tex = makeLabelTexture({
      width: 280,
      height: 68,
      bg: '#121822',
      border: '#' + c.color.toString(16).padStart(6, '0'),
      title: c.label,
      titleColor: '#f4f1ea',
      titleSize: 22,
      align: 'center',
    });
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.28),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.0, side: THREE.DoubleSide }),
    );
    plaque.position.set(dirX * 3.55, 0.36, dirZ * 3.55);
    chuteGroup.add(plaque);
    chuteRails.push(plaque.material);

    // Sliding handback token prism
    const tok = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshStandardMaterial({
        color: c.color,
        emissive: c.color,
        emissiveIntensity: 1.35,
        metalness: 0.3,
        roughness: 0.2,
      }),
    );
    tok.scale.setScalar(0.001);
    chuteGroup.add(tok);
    tokens.push({ mesh: tok, angle: c.angle, phase: idx * 0.25, plaque });
  });

  // Beat 2: Two Sculptural Architectural Proof Bars (DeepSWE Haiku 60-turn cap: 54 vs 177 f2p tests)
  const chartGroup = new THREE.Group();
  chartGroup.position.set(2.55, -1.75, -0.35);
  scene.add(chartGroup);

  const basePlinth = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.16, 1.5),
    new THREE.MeshStandardMaterial({ color: 0x18202c, metalness: 0.65, roughness: 0.35 }),
  );
  basePlinth.position.y = 0.08;
  chartGroup.add(basePlinth);

  // Bar 1: Plain Claude = 54 f2p ($5.42) -> height 1.15
  const barPlainMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.6,
    roughness: 0.38,
  });
  const barPlain = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.78), barPlainMat);
  barPlain.position.set(-0.72, 0.16, 0);
  barPlain.geometry.translate(0, 0.575, 0);
  barPlain.scale.y = 0.001;
  chartGroup.add(barPlain);

  // Bar 2: Straitjacket = 177 f2p ($5.74) -> height 3.76 (exact 177/54 ratio!)
  const barSjMat = new THREE.MeshStandardMaterial({
    color: 0xd98a2b,
    emissive: 0xb8521a,
    emissiveIntensity: 0.45,
    metalness: 0.82,
    roughness: 0.24,
  });
  const barSj = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.76, 0.78), barSjMat);
  barSj.position.set(0.72, 0.16, 0);
  barSj.geometry.translate(0, 1.88, 0);
  barSj.scale.y = 0.001;
  chartGroup.add(barSj);

  // Brass label plaques crowning each bar
  const plainTex = makeLabelTexture({
    width: 320,
    height: 128,
    bg: '#161c26',
    border: '#64748b',
    kicker: 'PLAIN CLAUDE',
    title: '54 F2P',
    sub: '$5.42 · Haiku',
    titleColor: '#cbd5e1',
    kickerColor: '#94a3b8',
    titleSize: 38,
    align: 'center',
  });
  const plainLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.28, 0.52),
    new THREE.MeshBasicMaterial({ map: plainTex, transparent: true, opacity: 0.0 }),
  );
  plainLabel.position.set(-0.72, 1.72, 0.1);
  chartGroup.add(plainLabel);

  const sjTex = makeLabelTexture({
    width: 320,
    height: 128,
    bg: '#1f160d',
    border: '#f59e0b',
    kicker: 'STRAITJACKET',
    title: '177 F2P',
    sub: '$5.74 · 3.3× tests',
    titleColor: '#fde68a',
    kickerColor: '#f59e0b',
    subColor: '#7dd3fc',
    titleSize: 38,
    align: 'center',
  });
  const sjLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.36, 0.54),
    new THREE.MeshBasicMaterial({ map: sjTex, transparent: true, opacity: 0.0 }),
  );
  sjLabel.position.set(0.72, 4.35, 0.1);
  chartGroup.add(sjLabel);

  const state = {
    chutesActive: 0,
    tickAccum: 0,
  };

  function getCameraPose(beatIdx, isPortrait) {
    const zMul = isPortrait ? 1.85 : 1.0;
    const poses = [
      { pos: [-1.1, 1.8, 4.2 * zMul], target: [-1.25, -0.2, 0] },
      { pos: [-0.95, 4.75, 7.6 * zMul], target: [-1.25, -0.85, 0] },
      { pos: [1.1, 1.55, 8.2 * zMul], target: [0.75, 0.55, -0.2] },
    ];
    return poses[beatIdx] || poses[0];
  }

  function onBeat(beatIdx, immediate = false) {
    const dur = immediate ? 0.01 : 1.1;

    if (beatIdx === 0) {
      gsap.to(state, { chutesActive: 0, duration: dur * 0.5 });
      chuteRails.forEach((m) => gsap.to(m, { opacity: 0, duration: dur * 0.5 }));
      gsap.to(barPlain.scale, { y: 0.001, duration: dur * 0.6 });
      gsap.to(barSj.scale, { y: 0.001, duration: dur * 0.6 });
      gsap.to(plainLabel.material, { opacity: 0, duration: dur * 0.4 });
      gsap.to(sjLabel.material, { opacity: 0, duration: dur * 0.4 });
    } else if (beatIdx === 1) {
      gsap.to(state, { chutesActive: 1, duration: dur });
      chuteRails.forEach((m) => gsap.to(m, { opacity: 0.9, duration: dur }));
      gsap.to(barPlain.scale, { y: 0.001, duration: dur * 0.5 });
      gsap.to(barSj.scale, { y: 0.001, duration: dur * 0.5 });
      gsap.to(plainLabel.material, { opacity: 0, duration: dur * 0.4 });
      gsap.to(sjLabel.material, { opacity: 0, duration: dur * 0.4 });
    } else {
      gsap.to(state, { chutesActive: 0.35, duration: dur });
      chuteRails.forEach((m) => gsap.to(m, { opacity: 0.25, duration: dur * 0.7 }));
      gsap.to(barPlain.scale, { y: 1.0, duration: immediate ? 0.01 : 1.0, ease: 'power3.out' });
      gsap.to(barSj.scale, { y: 1.0, duration: immediate ? 0.01 : 1.25, delay: immediate ? 0 : 0.15, ease: 'power3.out' });
      gsap.to(plainLabel.material, { opacity: 0.98, duration: dur * 0.7, delay: immediate ? 0 : 0.4 });
      gsap.to(sjLabel.material, { opacity: 0.98, duration: dur * 0.7, delay: immediate ? 0 : 0.55 });
    }
  }

  function update(time, _dt, _pointer, camera) {
    // Crisp deterministic mechanical tick on the Steward escapement ring (discrete watchmaker steps!)
    if (stewardRing) {
      const stepPhase = time * 1.1;
      const stepIndex = Math.floor(stepPhase);
      const frac = stepPhase - stepIndex;
      const snapped = stepIndex + Math.pow(Math.min(1, frac * 3.2), 3);
      stewardRing.rotation.y = snapped * ((Math.PI * 2) / 28);
    }
    if (ledgerCore) {
      ledgerCore.rotation.y = -time * 0.1;
    }

    const active = state.chutesActive;
    tokens.forEach((t) => {
      if (camera) t.plaque.lookAt(camera.position);
      if (active < 0.02) {
        t.mesh.scale.setScalar(0.001);
        return;
      }
      const p = (time * 0.55 + t.phase) % 1.0;
      const r = 1.65 + p * 1.85;
      t.mesh.position.set(Math.cos(t.angle) * r, 0.35 + Math.sin(p * Math.PI) * 0.25, Math.sin(t.angle) * r);
      t.mesh.rotation.y = time * 2.2;
      t.mesh.scale.setScalar(active * Math.sin(p * Math.PI));
    });
  }

  return { scene, getCameraPose, onBeat, update };
}
