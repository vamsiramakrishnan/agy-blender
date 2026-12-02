import * as THREE from 'three';
import { gsap } from 'gsap';
import { createArchitecturalFloor, makeLabelTexture } from '../EnvironmentStudio.js';

/**
 * Scene 1 — THE FLOOD (Warm archival studio)
 * Beat 0: Machined Blender restraint_clasp floating serenely above an architectural stone plinth.
 * Beat 1: A glass context vessel beside it floods with 700 instanced log ribbons (20,001 lines / 302k tok).
 * Beat 2: The vessel saturates crimson-amber; 6 ghosted turn-slabs materialize behind it showing the flood paid on every turn.
 */
export function createScene01Flood(models, envMap) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f3efe6');
  scene.fog = new THREE.Fog('#f3efe6', 14, 34);
  scene.environment = envMap;

  // Crisp daylight architectural lighting
  const hemi = new THREE.HemisphereLight(0xfffaf0, 0xcbc2b0, 1.05);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff5e4, 2.2);
  key.position.set(6, 10, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 26;
  key.shadow.camera.left = -8;
  key.shadow.camera.right = 8;
  key.shadow.camera.top = 8;
  key.shadow.camera.bottom = -8;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xa7ccf2, 0.9);
  rim.position.set(-7, 5, -5);
  scene.add(rim);

  // Architectural floor
  const floor = createArchitecturalFloor({
    baseColor: '#efeae0',
    lineColor: '#c9bfae',
    fadeStart: 5.5,
    fadeEnd: 17,
  });
  floor.position.y = -1.65;
  scene.add(floor);

  // Stone presentation plinth
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0xe4ddd0,
    roughness: 0.78,
    metalness: 0.04,
  });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.36, 2.2), plinthMat);
  plinth.position.set(-1.1, -1.46, 0);
  plinth.receiveShadow = true;
  scene.add(plinth);

  const brassTrim = new THREE.MeshStandardMaterial({
    color: 0xc99a49,
    metalness: 0.9,
    roughness: 0.24,
  });
  const plinthBand = new THREE.Mesh(new THREE.BoxGeometry(3.84, 0.045, 2.24), brassTrim);
  plinthBand.position.set(-1.1, -1.27, 0);
  scene.add(plinthBand);

  // Hero Blender model: restraint_clasp
  const clasp = models.clone('restraintClasp');
  clasp.position.set(-1.1, 0.22, 0);
  clasp.rotation.set(0.08, Math.PI - 0.24, 0);
  clasp.scale.setScalar(0.92);
  scene.add(clasp);

  const jawLeft = clasp.getObjectByName('JawLeft');
  const jawRight = clasp.getObjectByName('JawRight');

  // Context Vessel (right side — visible subtly from beat 0, floods on beat 1, duplicates on beat 2)
  const vesselGroup = new THREE.Group();
  vesselGroup.position.set(2.15, -0.1, 0.1);
  scene.add(vesselGroup);

  const vesselGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.92, 2.9, 40, 1, true),
    new THREE.MeshPhysicalMaterial({
      color: 0xdbe6f2,
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  vesselGlass.renderOrder = 3;
  vesselGroup.add(vesselGlass);

  // Brass vessel rings top & bottom
  const capRingGeo = new THREE.TorusGeometry(0.93, 0.04, 16, 48);
  const topRing = new THREE.Mesh(capRingGeo, brassTrim);
  topRing.rotation.x = Math.PI * 0.5;
  topRing.position.y = 1.45;
  vesselGroup.add(topRing);

  const botRing = new THREE.Mesh(capRingGeo, brassTrim);
  botRing.rotation.x = Math.PI * 0.5;
  botRing.position.y = -1.45;
  vesselGroup.add(botRing);

  const vesselBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.04, 1.08, 0.22, 40),
    new THREE.MeshStandardMaterial({ color: 0x20252e, metalness: 0.72, roughness: 0.32 }),
  );
  vesselBase.position.y = -1.55;
  vesselGroup.add(vesselBase);

  // Custom GLSL Liquid/Token Fill Column inside the vessel (opaque shader with discard meniscus)
  const fillUniforms = {
    uFill: { value: 0.05 },
    uTime: { value: 0 },
    uPressure: { value: 0 },
  };
  const fillMat = new THREE.ShaderMaterial({
    transparent: false,
    side: THREE.DoubleSide,
    uniforms: fillUniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vPos;
      void main() {
        vUv = uv;
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uFill;
      uniform float uTime;
      uniform float uPressure;
      varying vec2 vUv;
      varying vec3 vPos;

      void main() {
        float h = (vPos.y + 1.39) / 2.78;
        float wave = sin(vPos.x * 5.0 + uTime * 3.2) * 0.015 + cos(vPos.z * 5.0 - uTime * 2.5) * 0.012;
        float surface = uFill + wave;
        if (h > surface) discard;

        // Horizontal log-line striations
        float lines = step(0.42, fract(h * 68.0 - uTime * 0.35));
        vec3 amber = vec3(0.92, 0.48, 0.16);
        vec3 crimson = vec3(0.84, 0.19, 0.13);
        vec3 col = mix(amber, crimson, smoothstep(0.2, 0.92, uFill + uPressure * 0.35));
        col *= (0.76 + 0.30 * lines);

        // Bright meniscus edge
        float edge = smoothstep(0.04, 0.0, abs(h - surface));
        col += vec3(1.0, 0.80, 0.52) * edge * 0.65;

        // Pressure pulse on beat 2
        float pulse = 0.5 + 0.5 * sin(uTime * 4.5 - h * 10.0);
        col += vec3(0.95, 0.25, 0.15) * uPressure * pulse * 0.28;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const fillColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 2.78, 36, 1), fillMat);
  fillColumn.renderOrder = 1;
  vesselGroup.add(fillColumn);

  // 420 Instanced falling log ribbons pouring into the top of the vessel
  const RIBBON_COUNT = 420;
  const ribbonGeo = new THREE.BoxGeometry(0.32, 0.032, 0.06);
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xe66a2e,
    emissive: 0xd9431f,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.2,
  });
  const ribbons = new THREE.InstancedMesh(ribbonGeo, ribbonMat, RIBBON_COUNT);
  const ribbonMeta = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < RIBBON_COUNT; i++) {
    const angle = Math.random() * Math.PI * 2;
    const rad = Math.random() * 0.68;
    ribbonMeta.push({
      x: Math.cos(angle) * rad,
      z: Math.sin(angle) * rad,
      yOffset: Math.random() * 6.0,
      speed: 2.0 + Math.random() * 2.4,
      rotY: Math.random() * Math.PI,
      scaleX: 0.55 + Math.random() * 0.95,
    });
  }
  vesselGroup.add(ribbons);

  // Beat 2: 6 Ghosted "Turn" Re-billing Slabs trailing behind the vessel
  const turnGroup = new THREE.Group();
  vesselGroup.add(turnGroup);
  const turnClones = [];
  const turnTex = makeLabelTexture({
    width: 384,
    height: 128,
    bg: '#241416',
    border: '#e04f2b',
    kicker: 'RESIDENT IN PROMPT',
    title: '302,628 TOK',
    titleColor: '#ff8a65',
    titleSize: 38,
  });

  for (let t = 0; t < 6; t++) {
    const g = new THREE.Group();
    const slab = new THREE.Mesh(
      new THREE.CylinderGeometry(0.86, 0.86, 2.75, 28),
      new THREE.MeshStandardMaterial({
        color: 0xd93822,
        emissive: 0xb82414,
        emissiveIntensity: 0.32,
        transparent: true,
        opacity: 0.0,
        roughness: 0.35,
      }),
    );
    g.add(slab);

    if (t === 1) {
      const badge = new THREE.Mesh(
        new THREE.PlaneGeometry(1.65, 0.55),
        new THREE.MeshBasicMaterial({ map: turnTex, transparent: true, opacity: 0.0 }),
      );
      badge.position.set(0.75, 1.95, 0.35);
      g.add(badge);
      g.userData.badge = badge;
    }

    g.position.set((t + 1) * 0.85, 0, -(t + 1) * 1.35);
    turnGroup.add(g);
    turnClones.push({ group: g, slab });
  }

  // Concentric floor pressure rings on beat 2
  const ringUniforms = { uTime: { value: 0 }, uOpacity: { value: 0 } };
  const pressureDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(6.5, 6.5),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: ringUniforms,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - 0.5) * 2.0;
          float wave = smoothstep(0.06, 0.0, abs(fract(d * 2.4 - uTime * 0.55) - 0.5));
          float fade = (1.0 - smoothstep(0.25, 0.98, d)) * step(0.22, d);
          gl_FragColor = vec4(0.88, 0.26, 0.16, wave * fade * uOpacity * 0.65);
        }
      `,
    }),
  );
  pressureDisc.rotation.x = -Math.PI * 0.5;
  pressureDisc.position.set(2.15, -1.62, 0.1);
  scene.add(pressureDisc);

  const state = {
    pourIntensity: 0.0,
    beat: 0,
  };

  function getCameraPose(beatIdx, isPortrait) {
    const zMul = isPortrait ? 1.85 : 1.0;
    const poses = [
      { pos: [-1.05, 0.65, 5.2 * zMul], target: [-1.05, 0.05, 0] },
      { pos: [1.0, 0.85, 6.4 * zMul], target: [0.95, 0.0, 0] },
      { pos: [2.8, 1.55, 7.8 * zMul], target: [2.1, -0.05, -1.8] },
    ];
    return poses[beatIdx] || poses[0];
  }

  function onBeat(beatIdx, immediate = false) {
    state.beat = beatIdx;
    const dur = immediate ? 0.01 : 1.15;

    if (beatIdx === 0) {
      gsap.to(fillUniforms.uFill, { value: 0.04, duration: dur, ease: 'power3.out' });
      gsap.to(fillUniforms.uPressure, { value: 0.0, duration: dur });
      gsap.to(state, { pourIntensity: 0.0, duration: dur });
      gsap.to(ringUniforms.uOpacity, { value: 0.0, duration: dur });
      if (jawLeft) gsap.to(jawLeft.position, { x: -0.78, duration: dur, ease: 'power3.out' });
      if (jawRight) gsap.to(jawRight.position, { x: 0.78, duration: dur, ease: 'power3.out' });
      turnClones.forEach(({ slab, group }) => {
        gsap.to(slab.material, { opacity: 0.0, duration: dur * 0.7 });
        if (group.userData.badge) gsap.to(group.userData.badge.material, { opacity: 0.0, duration: dur * 0.7 });
      });
    } else if (beatIdx === 1) {
      gsap.to(fillUniforms.uFill, { value: 0.94, duration: immediate ? 0.01 : 1.7, ease: 'power2.inOut' });
      gsap.to(fillUniforms.uPressure, { value: 0.35, duration: dur });
      gsap.to(state, { pourIntensity: 1.0, duration: dur });
      gsap.to(ringUniforms.uOpacity, { value: 0.35, duration: dur });
      if (jawLeft) gsap.to(jawLeft.position, { x: -0.92, duration: dur, ease: 'power2.out' });
      if (jawRight) gsap.to(jawRight.position, { x: 0.92, duration: dur, ease: 'power2.out' });
      turnClones.forEach(({ slab, group }) => {
        gsap.to(slab.material, { opacity: 0.0, duration: dur * 0.6 });
        if (group.userData.badge) gsap.to(group.userData.badge.material, { opacity: 0.0, duration: dur * 0.6 });
      });
    } else {
      gsap.to(fillUniforms.uFill, { value: 0.99, duration: dur });
      gsap.to(fillUniforms.uPressure, { value: 1.0, duration: dur });
      gsap.to(state, { pourIntensity: 0.75, duration: dur });
      gsap.to(ringUniforms.uOpacity, { value: 1.0, duration: dur });
      turnClones.forEach(({ slab, group }, idx) => {
        const targetOp = 0.56 - idx * 0.075;
        gsap.to(slab.material, {
          opacity: targetOp,
          duration: dur,
          delay: immediate ? 0 : idx * 0.09,
          ease: 'power2.out',
        });
        if (group.userData.badge) {
          gsap.to(group.userData.badge.material, { opacity: 0.96, duration: dur, delay: immediate ? 0 : 0.15 });
        }
      });
    }
  }

  function update(time, _dt, pointer) {
    fillUniforms.uTime.value = time;
    ringUniforms.uTime.value = time;

    // Gentle living hover on the machined clasp
    clasp.position.y = 0.22 + Math.sin(time * 1.1) * 0.055;
    clasp.rotation.y = Math.PI - 0.24 + Math.sin(time * 0.45) * 0.08 + pointer.x * 0.08;
    clasp.rotation.x = 0.08 + pointer.y * 0.04;

    // Update falling instanced log ribbons
    const activePour = state.pourIntensity;
    for (let i = 0; i < RIBBON_COUNT; i++) {
      const m = ribbonMeta[i];
      if (activePour < 0.01) {
        dummy.scale.set(0, 0, 0);
      } else {
        const y = 4.6 - ((time * m.speed + m.yOffset) % 5.8);
        const vis = y > -1.35 && y < 4.5 ? activePour : 0;
        dummy.position.set(m.x, y, m.z);
        dummy.rotation.set(0.25 * Math.sin(time + i), m.rotY + time * 0.6, 0.15);
        dummy.scale.set(m.scaleX * vis, vis, vis);
      }
      dummy.updateMatrix();
      ribbons.setMatrixAt(i, dummy.matrix);
    }
    ribbons.instanceMatrix.needsUpdate = true;
  }

  return { scene, getCameraPose, onBeat, update };
}
