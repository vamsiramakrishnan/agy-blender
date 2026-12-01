import * as THREE from 'three';
import { gsap } from 'gsap';
import { createStudioEnvironments } from './EnvironmentStudio.js';
import { loadAllModels } from './ModelLoader.js';
import { TransitionCompositor } from './TransitionCompositor.js';

import { createScene01Flood } from './scenes/Scene01Flood.js';
import { createScene02Vault } from './scenes/Scene02Vault.js';
import { createScene03Needle } from './scenes/Scene03Needle.js';
import { createScene04Anchors } from './scenes/Scene04Anchors.js';
import { createScene05CodeGraph } from './scenes/Scene05CodeGraph.js';
import { createScene06Prefix } from './scenes/Scene06Prefix.js';
import { createScene07Ledger } from './scenes/Scene07Ledger.js';
import { createScene08Steward } from './scenes/Scene08Steward.js';
import { createScene09Start } from './scenes/Scene09Start.js';

export class StageEngine {
  constructor(canvas, reducedMotion = false) {
    this.canvas = canvas;
    this.reducedMotion = reducedMotion;
    this.scenes = [];
    this.currentSceneIdx = -1;
    this.currentBeatInScene = 0;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isPortrait = this.width / Math.max(1, this.height) < 0.85;

    this.pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    this.cameraRig = {
      px: 0, py: 1, pz: 6,
      tx: 0, ty: 0, tz: 0,
    };

    this.clock = new THREE.Clock();
    this.rafId = null;
    this.cutTween = null;
    this.camTween = null;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.camera = new THREE.PerspectiveCamera(42, this.width / Math.max(1, this.height), 0.1, 100);
    this.compositor = new TransitionCompositor(this.renderer, this.width, this.height);
  }

  async init() {
    const envs = createStudioEnvironments(this.renderer);
    const models = await loadAllModels();

    this.scenes = [
      createScene01Flood(models, envs.lightEnv),
      createScene02Vault(models, envs.darkEnv),
      createScene03Needle(models, envs.darkEnv),
      createScene04Anchors(models, envs.lightEnv),
      createScene05CodeGraph(models, envs.lightEnv),
      createScene06Prefix(models, envs.darkEnv),
      createScene07Ledger(models, envs.darkEnv),
      createScene08Steward(models, envs.darkEnv),
      createScene09Start(models, envs.lightEnv),
    ];

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    this.startLoop();
  }

  handleResize = () => {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isPortrait = this.width / Math.max(1, this.height) < 0.85;

    this.camera.fov = this.isPortrait ? 48 : 42;
    this.camera.aspect = this.width / Math.max(1, this.height);
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(this.width, this.height, false);
    this.compositor.resize(this.width, this.height);

    // Re-frame active beat cleanly for the new aspect ratio
    if (this.currentSceneIdx >= 0) {
      const s = this.scenes[this.currentSceneIdx];
      const pose = s.getCameraPose(this.currentBeatInScene, this.isPortrait);
      this.applyCameraPose(pose, true);
    }
  };

  handlePointerMove = (e) => {
    if (this.reducedMotion) return;
    this.pointer.targetX = (e.clientX / Math.max(1, this.width) - 0.5) * 2;
    this.pointer.targetY = -(e.clientY / Math.max(1, this.height) - 0.5) * 2;
  };

  applyCameraPose(pose, immediate = false) {
    if (this.camTween) this.camTween.kill();
    const [px, py, pz] = pose.pos;
    const [tx, ty, tz] = pose.target;

    if (immediate || this.reducedMotion) {
      this.cameraRig.px = px;
      this.cameraRig.py = py;
      this.cameraRig.pz = pz;
      this.cameraRig.tx = tx;
      this.cameraRig.ty = ty;
      this.cameraRig.tz = tz;
      this.syncCamera();
      return;
    }

    this.camTween = gsap.to(this.cameraRig, {
      px,
      py,
      pz,
      tx,
      ty,
      tz,
      duration: 1.45,
      ease: 'power3.inOut',
    });
  }

  syncCamera() {
    const parallax = this.reducedMotion ? 0 : 0.14;
    this.camera.position.set(
      this.cameraRig.px + this.pointer.x * parallax,
      this.cameraRig.py + this.pointer.y * parallax * 0.65,
      this.cameraRig.pz,
    );
    this.camera.lookAt(this.cameraRig.tx, this.cameraRig.ty, this.cameraRig.tz);
  }

  goToBeat(sceneIdx, beatInScene, cutName = 'caliper', immediate = false) {
    const switchingScene = sceneIdx !== this.currentSceneIdx;
    const prevSceneIdx = this.currentSceneIdx;

    if (switchingScene && prevSceneIdx >= 0 && !immediate && !this.reducedMotion) {
      // Capture outgoing frame before switching scene for the designed WebGL cut
      this.syncCamera();
      this.compositor.captureOutgoing(this.scenes[prevSceneIdx].scene, this.camera);
      this.compositor.startCut(cutName);

      if (this.cutTween) this.cutTween.kill();
      this.cutTween = gsap.to(this.compositor, {
        progress: 1,
        duration: 0.82,
        ease: 'power2.inOut',
        onComplete: () => {
          this.compositor.active = false;
        },
      });
    } else if (immediate || this.reducedMotion) {
      if (this.cutTween) this.cutTween.kill();
      this.compositor.active = false;
    }

    this.currentSceneIdx = sceneIdx;
    this.currentBeatInScene = beatInScene;

    const targetScene = this.scenes[sceneIdx];
    const pose = targetScene.getCameraPose(beatInScene, this.isPortrait);

    // On a scene switch, snap camera directly to new scene's beat pose (then let the beat animate smoothly!)
    this.applyCameraPose(pose, switchingScene || immediate);
    targetScene.onBeat(beatInScene, immediate || this.reducedMotion);
  }

  startLoop() {
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.getElapsedTime();

      this.pointer.x += (this.pointer.targetX - this.pointer.x) * 0.06;
      this.pointer.y += (this.pointer.targetY - this.pointer.y) * 0.06;

      this.syncCamera();

      if (this.currentSceneIdx >= 0) {
        const active = this.scenes[this.currentSceneIdx];
        active.update(this.reducedMotion ? 0 : elapsed, dt, this.pointer, this.camera);
        this.compositor.render(active.scene, this.camera);
      }
    };
    tick();
  }
}
