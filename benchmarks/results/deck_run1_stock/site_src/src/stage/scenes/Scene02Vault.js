import * as THREE from 'three';
import { gsap } from 'gsap';
import { createArchitecturalFloor, makeLabelTexture } from '../EnvironmentStudio.js';

/**
 * Scene 2 — EVIDENCE VS. CONTEXT (Deep architectural vault)
 * Beat 0: Monumental Blender vault_cabinet stands behind the clasp — local artifact store on disk.
 * Beat 1: Clasp jaws close smoothly; raw flood diverts into sliding Drawer_4 while stamping one crisp 531-tok digest card.
 * Beat 2: A luminous cobalt handle tag clicks onto the digest card, firing an animated optical tether back to Drawer_4.
 */
export function createScene02Vault(models, envMap) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0c1118');
  scene.fog = new THREE.Fog('#0c1118', 13, 30);
  scene.environment = envMap;

  const hemi = new THREE.HemisphereLight(0x88b8f0, 0x1a1d24, 0.85);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffe4c4, 2.3);
  key.position.set(5, 8, 7);
  scene.add(key);

  const cyanRim = new THREE.PointLight(0x38bdf8, 8, 16);
  cyanRim.position.set(-4.5, 2.5, 3.2);
  scene.add(cyanRim);

  const amberAccent = new THREE.PointLight(0xe67e22, 7, 14);
  amberAccent.position.set(2.5, 1.0, 2.0);
  scene.add(amberAccent);

  const floor = createArchitecturalFloor({
    baseColor: '#0e141d',
    lineColor: '#253447',
    fadeStart: 5,
    fadeEnd: 17,
  });
  floor.position.y = -2.05;
  scene.add(floor);

  // Blender Vault Cabinet in the rear-left
  const vault = models.clone('vaultCabinet');
  vault.position.set(-1.75, -0.05, -2.4);
  vault.rotation.y = Math.PI + 0.34;
  vault.scale.setScalar(1.0);
  scene.add(vault);

  const activeDrawer = vault.getObjectByName('Drawer_4');
  const drawerOriginZ = activeDrawer ? activeDrawer.position.z : 0;

  // Blender Restraint Clasp center-right
  const clasp = models.clone('restraintClasp');
  clasp.position.set(1.55, 0.25, 0.45);
  clasp.rotation.set(0.05, Math.PI - 0.32, 0);
  clasp.scale.setScalar(0.86);
  scene.add(clasp);

  const jawLeft = clasp.getObjectByName('JawLeft');
  const jawRight = clasp.getObjectByName('JawRight');

  // Crisp metallic 531-token Digest Card stamped out from the clasp
  const digestGroup = new THREE.Group();
  digestGroup.position.set(1.55, 0.25, 0.45);
  scene.add(digestGroup);

  const cardTex = makeLabelTexture({
    width: 512,
    height: 320,
    bg: '#121822',
    border: '#38bdf8',
    kicker: 'DIGEST · PYTEST PROFILE · 531 TOK',
    title: '2 FAILED · 142 PASSED',
    sub: 'run:ba3d1020ee8f#stdout · 570× smaller',
    titleColor: '#f4f1ea',
    kickerColor: '#38bdf8',
    subColor: '#f59e0b',
    titleSize: 34,
  });

  const cardBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 1.06, 0.065),
    [
      new THREE.MeshStandardMaterial({ color: 0xc99a49, metalness: 0.9, roughness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: 0xc99a49, metalness: 0.9, roughness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: 0xc99a49, metalness: 0.9, roughness: 0.25 }),
      new THREE.MeshStandardMaterial({ color: 0xc99a49, metalness: 0.9, roughness: 0.25 }),
      new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.32, metalness: 0.15 }),
      new THREE.MeshStandardMaterial({ color: 0x161d28, roughness: 0.4, metalness: 0.6 }),
    ],
  );
  digestGroup.add(cardBody);
  digestGroup.scale.setScalar(0.001);

  // Luminous Cobalt Handle Badge on the Digest Card (Beat 2)
  const badgeTex = makeLabelTexture({
    width: 448,
    height: 96,
    bg: '#0d2642',
    border: '#38bdf8',
    title: 'run:ba3d1020ee8f#stdout',
    titleColor: '#7dd3fc',
    titleSize: 28,
    align: 'center',
  });
  const handleBadge = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.32, 0.08),
    new THREE.MeshStandardMaterial({
      map: badgeTex,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    }),
  );
  handleBadge.position.set(0, -0.74, 0.08);
  handleBadge.scale.setScalar(0.001);
  digestGroup.add(handleBadge);

  // Particle stream diverting raw flood into Drawer_4 (Beat 1)
  const STREAM_COUNT = 220;
  const streamGeo = new THREE.BoxGeometry(0.14, 0.032, 0.04);
  const streamMat = new THREE.MeshStandardMaterial({
    color: 0xf58231,
    emissive: 0xe0522b,
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });
  const streamMesh = new THREE.InstancedMesh(streamGeo, streamMat, STREAM_COUNT);
  scene.add(streamMesh);
  const streamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.55, 3.0, 0.45),
    new THREE.Vector3(1.55, 0.45, 0.45),
    new THREE.Vector3(0.2, 0.55, -0.45),
    new THREE.Vector3(-1.45, 0.48, -1.2),
  ]);
  const dummy = new THREE.Object3D();

  // Animated Optical Tether linking the Digest Card handle back to Vault Drawer_4 (Beat 2)
  const tetherCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.58, -0.25, 1.25),
    new THREE.Vector3(0.45, -0.82, 0.45),
    new THREE.Vector3(-0.75, -0.22, -0.55),
    new THREE.Vector3(-1.42, 0.42, -1.25),
  ]);
  const tetherUniforms = {
    uTime: { value: 0 },
    uReveal: { value: 0 },
  };
  const tetherMat = new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    uniforms: tetherUniforms,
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
        float pulse = 0.55 + 0.45 * sin(vUv.x * 26.0 - uTime * 6.0);
        vec3 col = mix(vec3(0.18, 0.72, 0.98), vec3(0.95, 0.62, 0.24), smoothstep(0.65, 1.0, vUv.x));
        float tip = smoothstep(0.08, 0.0, abs(vUv.x - uReveal));
        gl_FragColor = vec4(col * (0.8 + pulse * 0.6) + vec3(0.9) * tip, 0.92 * min(1.0, uReveal * 3.0));
      }
    `,
  });
  const tetherMesh = new THREE.Mesh(new THREE.TubeGeometry(tetherCurve, 64, 0.032, 12, false), tetherMat);
  scene.add(tetherMesh);

  const state = {
    streamActive: 0,
    beat: 0,
  };

  function getCameraPose(beatIdx, isPortrait) {
    const zMul = isPortrait ? 1.78 : 1.0;
    const poses = [
      { pos: [0.3, 0.85, 6.8 * zMul], target: [-0.3, 0.0, -0.9] },
      { pos: [1.4, 0.55, 6.6 * zMul], target: [0.35, 0.1, 0.0] },
      { pos: [0.65, 0.4, 6.9 * zMul], target: [0.25, -0.05, -0.15] },
    ];
    return poses[beatIdx] || poses[0];
  }

  function onBeat(beatIdx, immediate = false) {
    state.beat = beatIdx;
    const dur = immediate ? 0.01 : 1.1;

    if (beatIdx === 0) {
      if (jawLeft) gsap.to(jawLeft.position, { x: -0.84, duration: dur, ease: 'power3.out' });
      if (jawRight) gsap.to(jawRight.position, { x: 0.84, duration: dur, ease: 'power3.out' });
      if (activeDrawer) gsap.to(activeDrawer.position, { z: drawerOriginZ, duration: dur, ease: 'power3.out' });
      gsap.to(state, { streamActive: 0, duration: dur * 0.6 });
      gsap.to(digestGroup.scale, { x: 0.001, y: 0.001, z: 0.001, duration: dur * 0.6 });
      gsap.to(digestGroup.position, { x: 1.55, y: 0.25, z: 0.45, duration: dur * 0.6 });
      gsap.to(handleBadge.scale, { x: 0.001, y: 0.001, z: 0.001, duration: dur * 0.5 });
      gsap.to(tetherUniforms.uReveal, { value: 0, duration: dur * 0.5 });
    } else if (beatIdx === 1) {
      if (jawLeft) gsap.to(jawLeft.position, { x: -0.42, duration: dur, ease: 'power3.inOut' });
      if (jawRight) gsap.to(jawRight.position, { x: 0.42, duration: dur, ease: 'power3.inOut' });
      if (activeDrawer) gsap.to(activeDrawer.position, { z: drawerOriginZ - 0.72, duration: dur, ease: 'power3.out' });
      gsap.to(state, { streamActive: 1, duration: dur });
      gsap.to(digestGroup.scale, { x: 0.9, y: 0.9, z: 0.9, duration: dur, delay: immediate ? 0 : 0.25, ease: 'back.out(1.4)' });
      gsap.to(digestGroup.position, { x: 1.68, y: 0.3, z: 1.25, duration: dur, delay: immediate ? 0 : 0.2, ease: 'power3.out' });
      gsap.to(digestGroup.rotation, { y: -0.22, duration: dur });
      gsap.to(handleBadge.scale, { x: 0.001, y: 0.001, z: 0.001, duration: dur * 0.4 });
      gsap.to(tetherUniforms.uReveal, { value: 0, duration: dur * 0.4 });
    } else {
      if (jawLeft) gsap.to(jawLeft.position, { x: -0.42, duration: dur });
      if (jawRight) gsap.to(jawRight.position, { x: 0.42, duration: dur });
      if (activeDrawer) gsap.to(activeDrawer.position, { z: drawerOriginZ - 0.58, duration: dur });
      gsap.to(state, { streamActive: 0.4, duration: dur });
      gsap.to(digestGroup.scale, { x: 0.92, y: 0.92, z: 0.92, duration: dur });
      gsap.to(digestGroup.position, { x: 1.62, y: 0.36, z: 1.25, duration: dur, ease: 'power3.out' });
      gsap.to(digestGroup.rotation, { y: -0.26, duration: dur });
      gsap.to(handleBadge.scale, { x: 1, y: 1, z: 1, duration: dur * 0.75, ease: 'back.out(1.8)' });
      gsap.to(tetherUniforms.uReveal, { value: 1.0, duration: immediate ? 0.01 : 1.15, delay: immediate ? 0 : 0.2, ease: 'power2.out' });
    }
  }

  function update(time, _dt, pointer) {
    tetherUniforms.uTime.value = time;
    clasp.position.y = 0.25 + Math.sin(time * 1.2) * 0.04;
    digestGroup.rotation.x = Math.sin(time * 1.1) * 0.03 + pointer.y * 0.04;

    // Update diverted stream particles into Vault Drawer_4
    const active = state.streamActive;
    for (let i = 0; i < STREAM_COUNT; i++) {
      if (active < 0.01) {
        dummy.scale.set(0, 0, 0);
      } else {
        const t = ((time * 0.42 + i / STREAM_COUNT) % 1.0);
        const pos = streamCurve.getPoint(t);
        const jitter = (1.0 - t) * 0.22;
        dummy.position.set(
          pos.x + Math.sin(i * 12.3 + time * 3.0) * jitter,
          pos.y + Math.cos(i * 7.1 + time * 2.5) * jitter * 0.5,
          pos.z + Math.sin(i * 5.7) * jitter,
        );
        dummy.lookAt(streamCurve.getPoint(Math.min(0.999, t + 0.02)));
        const s = active * Math.sin(t * Math.PI);
        dummy.scale.set(s * 1.2, s, s);
      }
      dummy.updateMatrix();
      streamMesh.setMatrixAt(i, dummy.matrix);
    }
    streamMesh.instanceMatrix.needsUpdate = true;
  }

  return { scene, getCameraPose, onBeat, update };
}
