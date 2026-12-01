import * as THREE from 'three';
import { gsap } from 'gsap';
import { makeLabelTexture } from '../EnvironmentStudio.js';

/**
 * Scene 3 — THE QUIET NEEDLE (Deep obsidian optical canyon)
 * 20,001-line integration log fixture (evals/field-needle-2026-07-20.md):
 * Beat 0: Sweeping strata of 600 instanced log ribbons, 2 crimson ERROR spikes, and 1 quiet golden filament at L14238.
 * Beat 1: Head & tail crimson truncation planes shear off the middle — extinguishing L14238.
 * Beat 2: Straitjacket's log-template lens folds repetitive INFO noise into flat census bands and lifts L14238 cleanly into focus.
 */
export function createScene03Needle(_models, envMap) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090d14');
  scene.fog = new THREE.Fog('#090d14', 12, 30);
  scene.environment = envMap;

  const hemi = new THREE.HemisphereLight(0x88b4e6, 0x0b0e14, 0.75);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffead2, 1.8);
  key.position.set(4, 9, 6);
  scene.add(key);

  const NEEDLE_IDX = 426; // ~71% through the 600 strata -> L14,238 of 20,001
  const ERR_1 = 92;
  const ERR_2 = 165;
  const COUNT = 600;

  const uniforms = {
    uTime: { value: 0 },
    uTruncate: { value: 0 }, // Beat 1: drop middle
    uProfile: { value: 0 }, // Beat 2: collapse repetitive noise, lift quiet needle
  };

  // Instanced horizontal log strata stretching along X (-7.5 to +7.5)
  const geo = new THREE.BoxGeometry(0.02, 1.0, 2.4);
  // Add per-instance attributes for index fraction & type (0=info, 1=loud error, 2=quiet needle)
  const aFrac = new Float32Array(COUNT);
  const aKind = new Float32Array(COUNT);
  const aSeed = new Float32Array(COUNT);

  for (let i = 0; i < COUNT; i++) {
    aFrac[i] = i / (COUNT - 1);
    if (i === NEEDLE_IDX) aKind[i] = 2.0;
    else if (Math.abs(i - ERR_1) <= 1 || Math.abs(i - ERR_2) <= 1) aKind[i] = 1.0;
    else aKind[i] = 0.0;
    aSeed[i] = Math.sin(i * 19.37) * 0.5 + 0.5;
  }

  geo.setAttribute('aFrac', new THREE.InstancedBufferAttribute(aFrac, 1));
  geo.setAttribute('aKind', new THREE.InstancedBufferAttribute(aKind, 1));
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(aSeed, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms,
    vertexShader: /* glsl */ `
      attribute float aFrac;
      attribute float aKind;
      attribute float aSeed;
      uniform float uTime;
      uniform float uTruncate;
      uniform float uProfile;
      varying float vKind;
      varying float vAlpha;
      varying float vFrac;
      varying vec2 vUv;

      void main() {
        vKind = aKind;
        vFrac = aFrac;
        vUv = uv;

        // X spreads from -7.0 to +7.0
        float xBase = mix(-7.0, 7.0, aFrac);
        // When log-template profile activates, repetitive INFO collapses into 4 neat left-side census stacks
        float cluster = floor(aSeed * 4.0);
        float xProfile = mix(-3.6 + cluster * 0.78, xBase, step(0.5, aKind));
        // Quiet needle slides gently toward center-right focus on Beat 2
        if (aKind > 1.5) {
          xProfile = 2.05;
        } else if (aKind > 0.5) {
          xProfile = -0.35 + aFrac * 1.9;
        }
        float x = mix(xBase, xProfile, uProfile);

        // Height by kind
        float baseH = 0.55 + 0.35 * sin(aFrac * 22.0 + uTime * 1.1) + aSeed * 0.4;
        if (aKind > 0.5 && aKind < 1.5) baseH = 2.65; // loud ERROR spikes
        if (aKind > 1.5) baseH = 1.15; // quiet needle initially modest

        // On Beat 1 (truncate), middle [0.14 .. 0.86] drops into crimson void!
        float isMiddle = step(0.14, aFrac) * step(aFrac, 0.86);
        float dropFactor = mix(1.0, 0.14, isMiddle * uTruncate);
        float yDrop = -isMiddle * uTruncate * 0.75;

        // On Beat 2 (profile), INFO noise compresses down into neat low census bars; needle rises tall!
        float profileH = baseH;
        if (aKind < 0.5) profileH = 0.52 + cluster * 0.12;
        else if (aKind > 1.5) profileH = 2.55;
        else profileH = 1.65;

        float h = mix(baseH * dropFactor, profileH, uProfile);

        // Width scale: needle becomes wider & clearer when lifted
        float wScale = (aKind > 1.5) ? mix(2.8, 7.0, uProfile) : 1.0;

        vec3 p = position;
        p.x *= wScale;
        p.y = (p.y + 0.5) * h + mix(yDrop, 0.0, uProfile) - 1.25;
        p.z *= (aKind > 1.5) ? mix(1.15, 1.35, uProfile) : (0.7 + aSeed * 0.45);
        p.x += x;

        vAlpha = mix(1.0 - isMiddle * uTruncate * 0.72, aKind < 0.5 ? 0.55 : 1.0, uProfile);

        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uTruncate;
      uniform float uProfile;
      varying float vKind;
      varying float vAlpha;
      varying float vFrac;
      varying vec2 vUv;

      void main() {
        vec3 infoCol = mix(vec3(0.15, 0.24, 0.36), vec3(0.28, 0.44, 0.64), vUv.y);
        vec3 errCol = mix(vec3(0.75, 0.14, 0.12), vec3(1.0, 0.34, 0.24), vUv.y);
        vec3 needleCol = mix(vec3(0.95, 0.54, 0.12), vec3(1.0, 0.88, 0.48), vUv.y);

        vec3 col = infoCol;
        if (vKind > 0.5 && vKind < 1.5) {
          col = errCol;
        } else if (vKind > 1.5) {
          float glow = 0.88 + 0.22 * sin(uTime * 4.0);
          col = needleCol * glow * mix(1.0, 1.35, uProfile);
        }

        // Dim dropped middle in truncate beat
        float isMiddle = step(0.14, vFrac) * step(vFrac, 0.86);
        if (uTruncate > 0.01 && isMiddle > 0.5) {
          col = mix(col, vec3(0.32, 0.08, 0.09), uTruncate * 0.82);
        }

        gl_FragColor = vec4(col, vAlpha);
      }
    `,
  });

  const strata = new THREE.InstancedMesh(geo, mat, COUNT);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < COUNT; i++) {
    dummy.position.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    strata.setMatrixAt(i, dummy.matrix);
  }
  strata.instanceMatrix.needsUpdate = true;
  strata.frustumCulled = false;
  scene.add(strata);

  // Beat 1: Head & Tail crimson guillotine cutter planes + dropped-middle zone plaque
  const bladeMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  });
  const headBlade = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 4.4), bladeMat);
  headBlade.position.set(-5.05, 0.3, 0);
  headBlade.rotation.y = Math.PI * 0.5;
  scene.add(headBlade);

  const tailBlade = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 4.4), bladeMat.clone());
  tailBlade.position.set(5.05, 0.3, 0);
  tailBlade.rotation.y = Math.PI * 0.5;
  scene.add(tailBlade);

  const dropTex = makeLabelTexture({
    width: 576,
    height: 148,
    bg: '#1c0b0e',
    border: '#ef4444',
    kicker: 'HEAD + TAIL TRUNCATION · MIDDLE SHEARED',
    title: 'L14238 QUIET NEEDLE LOST',
    sub: '1,219 tok emitted · 0 retrieval address',
    titleColor: '#fca5a5',
    kickerColor: '#ef4444',
    titleSize: 28,
    align: 'center',
  });
  const dropCard = new THREE.Mesh(
    new THREE.PlaneGeometry(3.75, 0.96),
    new THREE.MeshBasicMaterial({ map: dropTex, transparent: true, opacity: 0.0 }),
  );
  dropCard.position.set(0.0, 0.95, 0.5);
  scene.add(dropCard);

  // Subtle horizontal base datum rail
  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(14.8, 0.06, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xc99a49, metalness: 0.9, roughness: 0.25 }),
  );
  rail.position.set(0, -1.28, 1.35);
  scene.add(rail);

  // Beat 2: Quiet Needle Callout Plaque floating cleanly above lifted L14238
  const needleTex = makeLabelTexture({
    width: 576,
    height: 176,
    bg: '#16130e',
    border: '#f59e0b',
    kicker: 'L14238 · QUIET NEEDLE PRESERVED',
    title: 'circuit opened → legacy gateway',
    sub: 'ctx get run:ba3d1020#stdout --lines 14230:14245',
    titleColor: '#fde68a',
    kickerColor: '#f59e0b',
    subColor: '#7dd3fc',
    titleSize: 24,
  });
  const needleCard = new THREE.Mesh(
    new THREE.PlaneGeometry(3.45, 1.06),
    new THREE.MeshBasicMaterial({ map: needleTex, transparent: true, opacity: 0.0 }),
  );
  needleCard.position.set(1.75, 2.05, 0.6);
  scene.add(needleCard);

  // Vertical luminous address beacon shooting from lifted L14238
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.0,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 3.2, 16), beaconMat);
  beacon.position.set(2.05, 0.35, 0.45);
  scene.add(beacon);

  function getCameraPose(beatIdx, isPortrait) {
    const zMul = isPortrait ? 1.82 : 1.0;
    const poses = [
      { pos: [0.3, 2.35, 10.6 * zMul], target: [0.2, 0.1, 0] },
      { pos: [0.0, 1.85, 10.8 * zMul], target: [0.0, 0.1, 0] },
      { pos: [0.2, 1.35, 8.9 * zMul], target: [0.15, 0.45, 0] },
    ];
    return poses[beatIdx] || poses[0];
  }

  function onBeat(beatIdx, immediate = false) {
    const dur = immediate ? 0.01 : 1.2;

    if (beatIdx === 0) {
      gsap.to(uniforms.uTruncate, { value: 0, duration: dur, ease: 'power3.out' });
      gsap.to(uniforms.uProfile, { value: 0, duration: dur, ease: 'power3.out' });
      gsap.to(headBlade.material, { opacity: 0, duration: dur * 0.6 });
      gsap.to(tailBlade.material, { opacity: 0, duration: dur * 0.6 });
      gsap.to(dropCard.material, { opacity: 0, duration: dur * 0.5 });
      gsap.to(needleCard.material, { opacity: 0, duration: dur * 0.5 });
      gsap.to(beaconMat, { opacity: 0, duration: dur * 0.5 });
    } else if (beatIdx === 1) {
      gsap.to(uniforms.uProfile, { value: 0, duration: dur * 0.6 });
      gsap.to(uniforms.uTruncate, { value: 1, duration: dur, ease: 'power3.inOut' });
      gsap.to(headBlade.material, { opacity: 0.62, duration: dur * 0.7 });
      gsap.to(tailBlade.material, { opacity: 0.62, duration: dur * 0.7 });
      gsap.to(dropCard.material, { opacity: 0.96, duration: dur * 0.7, delay: immediate ? 0 : 0.3 });
      gsap.to(needleCard.material, { opacity: 0, duration: dur * 0.4 });
      gsap.to(beaconMat, { opacity: 0, duration: dur * 0.4 });
    } else {
      gsap.to(uniforms.uTruncate, { value: 0, duration: dur * 0.6 });
      gsap.to(uniforms.uProfile, { value: 1, duration: dur * 1.1, ease: 'power3.inOut' });
      gsap.to(headBlade.material, { opacity: 0, duration: dur * 0.5 });
      gsap.to(tailBlade.material, { opacity: 0, duration: dur * 0.5 });
      gsap.to(dropCard.material, { opacity: 0, duration: dur * 0.4 });
      gsap.to(needleCard.material, { opacity: 0.98, duration: dur * 0.8, delay: immediate ? 0 : 0.45 });
      gsap.to(beaconMat, { opacity: 0.85, duration: dur * 0.8, delay: immediate ? 0 : 0.35 });
    }
  }

  function update(time) {
    uniforms.uTime.value = time;
    needleCard.position.y = 2.05 + Math.sin(time * 1.8) * 0.04;
  }

  return { scene, getCameraPose, onBeat, update };
}
