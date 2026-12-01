import * as THREE from 'three';
import { gsap } from 'gsap';
import { createArchitecturalFloor, makeLabelTexture } from '../EnvironmentStudio.js';

/**
 * Scene 7 — SEVEN HARNESSES, ONE LEDGER (Deep architectural rotunda)
 * Beat 0: Blender ledger_hub at center, surrounded by 7 sculpted harness monoliths with chaotic tangled chat cords whipping between them.
 * Beat 1: Tangled cords sever and dissolve; 7 crisp radial conduits connect each harness strictly to the central Ledger Hub.
 * Beat 2: Glowing amber checkpoint: capsules glide out of Claude Code into the hub and dispatch to Codex and Antigravity.
 */
export function createScene07Ledger(models, envMap) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a0f17');
  scene.fog = new THREE.Fog('#0a0f17', 15, 36);
  scene.environment = envMap;

  const hemi = new THREE.HemisphereLight(0x88b4ea, 0x0c1018, 0.85);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffe8cc, 2.2);
  key.position.set(5, 10, 7);
  scene.add(key);

  const centerLight = new THREE.PointLight(0xe68a2e, 12, 16);
  centerLight.position.set(0, 1.4, 0);
  scene.add(centerLight);

  const rimCyan = new THREE.PointLight(0x38bdf8, 8, 18);
  rimCyan.position.set(-5, 3, -5);
  scene.add(rimCyan);

  const floor = createArchitecturalFloor({
    baseColor: '#0c121b',
    lineColor: '#1f3045',
    fadeStart: 6,
    fadeEnd: 20,
  });
  floor.position.y = -1.6;
  scene.add(floor);

  // Circular brushed-slate dais under the Ledger Hub
  const dais = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.55, 0.24, 56),
    new THREE.MeshStandardMaterial({ color: 0x161d27, metalness: 0.65, roughness: 0.35 }),
  );
  dais.position.y = -1.48;
  scene.add(dais);

  const daisRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.38, 0.035, 16, 64),
    new THREE.MeshStandardMaterial({ color: 0xc99a49, metalness: 0.92, roughness: 0.22 }),
  );
  daisRing.rotation.x = Math.PI * 0.5;
  daisRing.position.y = -1.35;
  scene.add(daisRing);

  // Hero Blender model: ledger_hub
  const hub = models.clone('ledgerHub');
  hub.position.set(0, -0.25, 0);
  hub.scale.setScalar(0.95);
  scene.add(hub);

  const ledgerCore = hub.getObjectByName('LedgerCore');
  const stewardRing = hub.getObjectByName('StewardRing');

  // 7 Supported Harnesses arranged in a clean circle (radius 4.35)
  const HARNESSES = [
    'CLAUDE CODE',
    'CODEX',
    'ANTIGRAVITY',
    'HERMES',
    'OH MY PI',
    'OPENCODE',
    'DEEPSEEK',
  ];
  const RADIUS = 4.35;
  const beacons = [];
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x1a222e, metalness: 0.72, roughness: 0.3 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc99a49, metalness: 0.92, roughness: 0.22 });

  HARNESSES.forEach((name, i) => {
    // Match the 7 dock angles of ledger_hub (starting front-left so hero trio Claude/Codex/Antigravity face camera nicely)
    const angle = (i * Math.PI * 2) / 7 - Math.PI * 0.35;
    const x = Math.cos(angle) * RADIUS;
    const z = Math.sin(angle) * RADIUS;

    const g = new THREE.Group();
    g.position.set(x, -1.6, z);
    g.lookAt(0, -1.6, 0);

    const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.35, 0.52), towerMat);
    col.position.y = 1.18;
    g.add(col);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.58), brassMat);
    cap.position.y = 2.38;
    g.add(cap);

    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.06), ledMat);
    led.position.set(0, 2.05, 0.26);
    g.add(led);

    // Crisp angled floating name plaque facing camera roughly
    const plaqueTex = makeLabelTexture({
      width: 320,
      height: 76,
      bg: '#111824',
      border: '#c99a49',
      title: name,
      titleColor: '#f4f1ea',
      titleSize: 24,
      align: 'center',
    });
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.38, 0.34),
      new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.DoubleSide }),
    );
    plaque.position.set(0, 2.82, 0);
    g.add(plaque);

    scene.add(g);
    beacons.push({
      name,
      group: g,
      plaque,
      pos: new THREE.Vector3(x, -0.35, z),
      angle,
    });
  });

  // Beat 0: Chaotic tangled peer-to-peer chat arcs directly between harnesses
  const chaosGroup = new THREE.Group();
  scene.add(chaosGroup);
  const chaosMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.72,
  });

  const chaosPairs = [
    [0, 2], [0, 4], [1, 3], [1, 5], [2, 5], [2, 6], [3, 6], [4, 0], [5, 1], [6, 3], [0, 3], [1, 4],
  ];
  chaosPairs.forEach(([a, b], idx) => {
    const p1 = beacons[a].pos.clone().add(new THREE.Vector3(0, 0.4 + (idx % 3) * 0.28, 0));
    const p2 = beacons[b].pos.clone().add(new THREE.Vector3(0, 0.4 + ((idx + 1) % 3) * 0.28, 0));
    const mid = p1.clone().lerp(p2, 0.5);
    mid.y += 1.0 + (idx % 4) * 0.48;
    mid.x += Math.sin(idx * 2.3) * 0.65;
    const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.024, 8, false), chaosMat);
    chaosGroup.add(tube);
  });

  // Beat 1: 7 Clean Radial Conduits connecting each harness ONLY to the central Ledger Hub
  const radialUniforms = {
    uTime: { value: 0 },
    uReveal: { value: 0 },
  };
  const radialMat = new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    uniforms: radialUniforms,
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
        float pulse = 0.5 + 0.5 * sin(vUv.x * 16.0 - uTime * 4.5);
        vec3 col = mix(vec3(0.22, 0.72, 0.98), vec3(0.95, 0.60, 0.22), pulse);
        gl_FragColor = vec4(col, 0.85 * min(1.0, uReveal * 2.5));
      }
    `,
  });

  const radialCurves = [];
  beacons.forEach((b) => {
    const start = new THREE.Vector3(Math.cos(b.angle) * 1.45, -0.35, Math.sin(b.angle) * 1.45);
    const end = new THREE.Vector3(Math.cos(b.angle) * (RADIUS - 0.35), -0.35, Math.sin(b.angle) * (RADIUS - 0.35));
    const mid = start.clone().lerp(end, 0.5);
    mid.y = -0.82;
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    radialCurves.push(curve);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.034, 10, false), radialMat);
    scene.add(tube);
  });

  // Beat 2: Luminous amber checkpoint: capsules gliding from Claude Code (0) -> Hub -> Codex (1) & Antigravity (2)
  const capsuleGeo = new THREE.CapsuleGeometry(0.11, 0.24, 8, 16);
  const capsuleMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xe67e22,
    emissiveIntensity: 1.5,
    metalness: 0.4,
    roughness: 0.2,
  });

  const capsules = [];
  for (let c = 0; c < 6; c++) {
    const mesh = new THREE.Mesh(capsuleGeo, capsuleMat);
    mesh.scale.setScalar(0.001);
    scene.add(mesh);
    capsules.push({
      mesh,
      phase: c / 6,
      targetIdx: c % 2 === 0 ? 1 : 2, // dispatch to Codex & Antigravity
    });
  }

  const state = { capsulesActive: 0 };

  function getCameraPose(beatIdx, isPortrait) {
    const zMul = isPortrait ? 1.82 : 1.0;
    const poses = [
      { pos: [0.0, 5.4, 9.2 * zMul], target: [0, 0.0, 0] },
      { pos: [2.8 * zMul, 4.6, 8.0 * zMul], target: [0, -0.2, 0] },
      { pos: [3.6 * zMul, 3.2, 7.1 * zMul], target: [0.15, -0.25, 0.15] },
    ];
    return poses[beatIdx] || poses[0];
  }

  function onBeat(beatIdx, immediate = false) {
    const dur = immediate ? 0.01 : 1.1;

    if (beatIdx === 0) {
      gsap.to(chaosMat, { opacity: 0.72, duration: dur });
      gsap.to(radialUniforms.uReveal, { value: 0.0, duration: dur * 0.6 });
      gsap.to(state, { capsulesActive: 0, duration: dur * 0.5 });
    } else if (beatIdx === 1) {
      gsap.to(chaosMat, { opacity: 0.0, duration: dur * 0.7 });
      gsap.to(radialUniforms.uReveal, { value: 1.0, duration: immediate ? 0.01 : 1.15, ease: 'power2.out' });
      gsap.to(state, { capsulesActive: 0, duration: dur * 0.5 });
    } else {
      gsap.to(chaosMat, { opacity: 0.0, duration: dur * 0.4 });
      gsap.to(radialUniforms.uReveal, { value: 1.0, duration: dur * 0.6 });
      gsap.to(state, { capsulesActive: 1, duration: dur });
    }
  }

  function update(time, _dt, _pointer, camera) {
    radialUniforms.uTime.value = time;
    if (ledgerCore) ledgerCore.rotation.y = time * 0.22;
    if (stewardRing) stewardRing.rotation.y = -time * 0.14;

    // Keep harness plaques subtly oriented toward the active camera
    if (camera) {
      beacons.forEach((b) => {
        b.plaque.lookAt(camera.position);
      });
    }

    // Animate checkpoint capsules: Inbound from Beacon 0 -> Hub (0..0.5), Outbound Hub -> Beacon 1/2 (0.5..1.0)
    const active = state.capsulesActive;
    capsules.forEach((cap) => {
      if (active < 0.02) {
        cap.mesh.scale.setScalar(0.001);
        return;
      }
      const p = (time * 0.32 + cap.phase) % 1.0;
      let pos;
      let tangent;
      if (p < 0.5) {
        const t = 1.0 - p * 2.0; // inbound along curve 0
        pos = radialCurves[0].getPoint(t);
        tangent = radialCurves[0].getTangent(t).negate();
      } else {
        const t = (p - 0.5) * 2.0; // outbound along curve 1 or 2
        pos = radialCurves[cap.targetIdx].getPoint(t);
        tangent = radialCurves[cap.targetIdx].getTangent(t);
      }
      cap.mesh.position.copy(pos).add(new THREE.Vector3(0, 0.14, 0));
      cap.mesh.lookAt(cap.mesh.position.clone().add(tangent));
      cap.mesh.rotateX(Math.PI * 0.5);
      const s = active * (0.85 + 0.25 * Math.sin(p * Math.PI));
      cap.mesh.scale.setScalar(s);
    });
  }

  return { scene, getCameraPose, onBeat, update };
}
