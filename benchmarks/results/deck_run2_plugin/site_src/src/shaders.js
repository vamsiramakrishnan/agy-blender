// shaders.js: custom GLSL shaders synced to the active deck theme via kit.follow().
import * as THREE from 'three';

// 1. Address Bus Rail shader: renders architectural metre ticks, an active path fill up to `uProgress` (0..1),
//    and a crisp traveling data-address pulse driven by `uTime`.
export function createBusShader(kit) {
  const uniforms = {
    uBase: { value: new THREE.Color() },
    uAccent: { value: new THREE.Color() },
    uInk: { value: new THREE.Color() },
    uTime: { value: 0 },
    uProgress: { value: 0.15 },
  };
  const sync = () => {
    const c = kit.currentTheme().colours;
    uniforms.uBase.value.set(c.shade);
    uniforms.uAccent.value.set(c.accent);
    uniforms.uInk.value.set(c.lit);
  };
  kit.follow(sync);
  sync();

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBase;
      uniform vec3 uAccent;
      uniform vec3 uInk;
      uniform float uTime;
      uniform float uProgress;
      varying vec2 vUv;

      void main() {
        // Fine architectural ruler ticks along rail length (84 units)
        float along = vUv.x;
        float tick = smoothstep(0.92, 0.98, abs(sin(along * 3.14159 * 84.0)));
        float edge = smoothstep(0.38, 0.48, abs(vUv.y - 0.5));

        // Active stretch up to current station
        float litSpan = 1.0 - smoothstep(uProgress - 0.015, uProgress + 0.015, along);

        // Dual traveling address packets along the active stretch
        float p1 = fract(uTime * 0.14);
        float p2 = fract(uTime * 0.14 + 0.5);
        float d1 = abs(along - p1 * max(uProgress, 0.08));
        float d2 = abs(along - p2 * max(uProgress, 0.08));
        float pulse = (smoothstep(0.032, 0.0, d1) + smoothstep(0.032, 0.0, d2)) * litSpan;

        vec3 col = mix(uBase * 0.75, uAccent, litSpan * 0.85);
        col = mix(col, uInk, tick * 0.25 + edge * 0.35);
        col = mix(col, uInk, clamp(pulse * 0.9, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

// 2. Trigram Index Sweep shader: a luminous translucent blueprint scan plane sweeping across the 868-file field.
export function createScanShader(kit) {
  const uniforms = {
    uAccent: { value: new THREE.Color() },
    uLit: { value: new THREE.Color() },
    uOpacity: { value: 0 },
    uTime: { value: 0 },
  };
  const sync = () => {
    const c = kit.currentTheme().colours;
    uniforms.uAccent.value.set(c.accent);
    uniforms.uLit.value.set(c.lit);
  };
  kit.follow(sync);
  sync();

  return new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uAccent;
      uniform vec3 uLit;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        float gridX = smoothstep(0.92, 0.98, abs(sin(vUv.x * 3.14159 * 10.0)));
        float gridY = smoothstep(0.92, 0.98, abs(sin(vUv.y * 3.14159 * 8.0)));
        float border = max(
          smoothstep(0.45, 0.50, abs(vUv.x - 0.5)),
          smoothstep(0.45, 0.50, abs(vUv.y - 0.5))
        );
        float scanLine = smoothstep(0.08, 0.0, abs(vUv.y - fract(uTime * 1.4)));
        float alpha = (0.14 + 0.35 * max(gridX, gridY) + 0.45 * border + 0.3 * scanLine) * uOpacity;
        vec3 col = mix(uAccent, uLit, border * 0.5 + scanLine * 0.5);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
      }
    `,
  });
}

// 3. Vault Intake Energy Curtain shader: subtle cobalt vertical stream inside the Evidence Vault chute.
export function createChuteShader(kit) {
  const uniforms = {
    uAccent: { value: new THREE.Color() },
    uLit: { value: new THREE.Color() },
    uTime: { value: 0 },
    uActive: { value: 0 },
  };
  const sync = () => {
    const c = kit.currentTheme().colours;
    uniforms.uAccent.value.set(c.accent);
    uniforms.uLit.value.set(c.lit);
  };
  kit.follow(sync);
  sync();

  return new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uAccent;
      uniform vec3 uLit;
      uniform float uTime;
      uniform float uActive;
      varying vec2 vUv;

      void main() {
        float stripes = smoothstep(0.55, 0.95, sin((vUv.y * 12.0 + uTime * 3.5) * 3.14159));
        float center = 1.0 - smoothstep(0.15, 0.5, abs(vUv.x - 0.5));
        float fade = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
        float alpha = (0.22 + 0.5 * stripes) * center * fade * uActive;
        vec3 col = mix(uAccent, uLit, stripes * 0.55);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}
