import * as THREE from 'three';

const CUT_MAP = {
  caliper: 0,
  scanline: 1,
  shutter: 2,
  ledger: 3,
};

/**
 * Custom WebGL dual-target compositor for designed thematic scene cuts:
 * - caliper: precision mechanical caliper jaws wiping shut & parting
 * - scanline: luminous optical search cursor resolving the new scene
 * - shutter: radial optical depth iris pull with subtle refraction
 * - ledger: staggered horizontal mechanical ledger cards parting
 */
export class TransitionCompositor {
  constructor(renderer, width, height) {
    this.renderer = renderer;
    this.active = false;
    this.progress = 0;
    this.cutType = 0;

    const opts = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      samples: 0,
    };

    const dpr = renderer.getPixelRatio();
    const rw = Math.max(1, Math.floor(width * dpr));
    const rh = Math.max(1, Math.floor(height * dpr));

    this.prevTarget = new THREE.WebGLRenderTarget(rw, rh, opts);
    this.currTarget = new THREE.WebGLRenderTarget(rw, rh, opts);

    this.orthoScene = new THREE.Scene();
    this.orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tPrev: { value: this.prevTarget.texture },
        tCurr: { value: this.currTarget.texture },
        uProgress: { value: 0 },
        uCutType: { value: 0 },
        uAspect: { value: width / Math.max(1, height) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tPrev;
        uniform sampler2D tCurr;
        uniform float uProgress;
        uniform int uCutType;
        uniform float uAspect;
        varying vec2 vUv;

        void main() {
          float p = clamp(uProgress, 0.0, 1.0);
          vec4 prevCol = texture2D(tPrev, vUv);
          vec4 currCol = texture2D(tCurr, vUv);
          vec3 seamAccent = vec3(0.88, 0.35, 0.16);
          vec3 cyanAccent = vec3(0.24, 0.72, 0.98);
          vec3 col = currCol.rgb;

          if (uCutType == 0) {
            // CALIPER WIPE: two precision jaws close from left & right, then part to reveal new scene
            float halfDist = abs(vUv.x - 0.5) * 2.0; // 0 at center, 1 at edges
            if (p < 0.48) {
              float closeP = smoothstep(0.0, 0.48, p);
              float edge = 1.0 - closeP;
              float mask = smoothstep(edge - 0.012, edge + 0.012, halfDist);
              float seam = smoothstep(0.025, 0.0, abs(halfDist - edge));
              vec3 jaw = mix(vec3(0.08, 0.10, 0.14), vec3(0.14, 0.16, 0.21), vUv.y);
              col = mix(prevCol.rgb, jaw, mask) + seamAccent * seam * 0.75;
            } else {
              float openP = smoothstep(0.48, 1.0, p);
              float edge = openP;
              float mask = smoothstep(edge - 0.014, edge + 0.014, halfDist);
              float seam = smoothstep(0.025, 0.0, abs(halfDist - edge));
              vec3 jaw = mix(vec3(0.08, 0.10, 0.14), vec3(0.14, 0.16, 0.21), vUv.y);
              col = mix(currCol.rgb, jaw, mask) + seamAccent * seam * 0.85;
            }
          } else if (uCutType == 1) {
            // SCANLINE INDEX SWEEP: optical search bar resolves new scene left-to-right
            float sweep = smoothstep(0.0, 1.0, p) * 1.16 - 0.08;
            float mask = smoothstep(sweep - 0.03, sweep + 0.01, vUv.x);
            float beam = smoothstep(0.022, 0.0, abs(vUv.x - sweep));
            float scanGlow = smoothstep(0.09, 0.0, abs(vUv.x - sweep)) * (0.5 + 0.5 * sin(vUv.y * 180.0));
            col = mix(currCol.rgb, prevCol.rgb, mask);
            col += cyanAccent * (beam * 0.85 + scanGlow * 0.18);
          } else if (uCutType == 2) {
            // SHUTTER: optical lens iris expanding cleanly from center
            vec2 centered = (vUv - 0.5) * vec2(uAspect, 1.0);
            float r = length(centered);
            float maxR = length(vec2(uAspect * 0.5, 0.5)) * 1.08;
            float radius = smoothstep(0.0, 1.0, p) * maxR;
            float mask = smoothstep(radius - 0.03, radius + 0.03, r);
            float ring = smoothstep(0.028, 0.0, abs(r - radius));
            vec2 refractUv = vUv + normalize(centered + 0.0001) * ring * 0.012;
            vec3 cRef = texture2D(tCurr, refractUv).rgb;
            col = mix(cRef, prevCol.rgb, mask) + mix(cyanAccent, seamAccent, 0.5) * ring * 0.6;
          } else {
            // LEDGER FLIP: 7 staggered horizontal ledger slats wipe cleanly
            float row = floor(vUv.y * 7.0);
            float delay = row * 0.055;
            float localP = clamp((p - delay) / (1.0 - 6.0 * 0.055), 0.0, 1.0);
            float eased = smoothstep(0.0, 1.0, localP);
            float mask = step(eased, vUv.x);
            float edge = smoothstep(0.018, 0.0, abs(vUv.x - eased)) * step(0.01, localP) * step(localP, 0.99);
            col = mix(currCol.rgb, prevCol.rgb, mask) + vec3(0.85, 0.65, 0.32) * edge * 0.7;
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material);
    this.orthoScene.add(quad);
  }

  resize(width, height) {
    const dpr = this.renderer.getPixelRatio();
    const rw = Math.max(1, Math.floor(width * dpr));
    const rh = Math.max(1, Math.floor(height * dpr));
    this.prevTarget.setSize(rw, rh);
    this.currTarget.setSize(rw, rh);
    this.material.uniforms.uAspect.value = width / Math.max(1, height);
  }

  captureOutgoing(scene, camera) {
    this.renderer.setRenderTarget(this.prevTarget);
    this.renderer.clear();
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
  }

  startCut(cutName) {
    this.cutType = CUT_MAP[cutName] ?? 0;
    this.material.uniforms.uCutType.value = this.cutType;
    this.progress = 0;
    this.active = true;
  }

  render(currScene, currCamera) {
    if (!this.active) {
      this.renderer.setRenderTarget(null);
      this.renderer.render(currScene, currCamera);
      return;
    }

    this.renderer.setRenderTarget(this.currTarget);
    this.renderer.clear();
    this.renderer.render(currScene, currCamera);

    this.material.uniforms.uProgress.value = this.progress;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.orthoScene, this.orthoCamera);
  }
}
