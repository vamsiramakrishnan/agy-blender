import * as THREE from 'three';

/**
 * Generates procedural studio HDR-like reflection environments via PMREMGenerator
 * so brushed brass, gunmetal titanium, and glass look crisp with zero external HDRIs.
 */
export function createStudioEnvironments(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const buildEnv = (isDark) => {
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(isDark ? 0x0b1018 : 0xece6da);

    // Overhead softbox
    const topGeo = new THREE.PlaneGeometry(14, 10);
    const topMat = new THREE.MeshBasicMaterial({
      color: isDark ? 0x9fc2f0 : 0xffffff,
      side: THREE.DoubleSide,
    });
    const topBox = new THREE.Mesh(topGeo, topMat);
    topBox.position.set(0, 8, 2);
    topBox.rotation.x = Math.PI * 0.5;
    envScene.add(topBox);

    // Warm key strip on the right
    const keyGeo = new THREE.PlaneGeometry(6, 9);
    const keyMat = new THREE.MeshBasicMaterial({
      color: isDark ? 0xffb36b : 0xfff2dc,
      side: THREE.DoubleSide,
    });
    const keyStrip = new THREE.Mesh(keyGeo, keyMat);
    keyStrip.position.set(9, 2.5, 3);
    keyStrip.rotation.y = -Math.PI * 0.45;
    envScene.add(keyStrip);

    // Cool rim strip on the left
    const rimGeo = new THREE.PlaneGeometry(6, 8);
    const rimMat = new THREE.MeshBasicMaterial({
      color: isDark ? 0x4ca6ff : 0xdbe8f8,
      side: THREE.DoubleSide,
    });
    const rimStrip = new THREE.Mesh(rimGeo, rimMat);
    rimStrip.position.set(-9, 2, -2);
    rimStrip.rotation.y = Math.PI * 0.45;
    envScene.add(rimStrip);

    // Ground bounce
    const floorGeo = new THREE.PlaneGeometry(24, 24);
    const floorMat = new THREE.MeshBasicMaterial({
      color: isDark ? 0x151c27 : 0xdad2c4,
      side: THREE.DoubleSide,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.set(0, -6, 0);
    floor.rotation.x = -Math.PI * 0.5;
    envScene.add(floor);

    const rt = pmrem.fromScene(envScene, 0.04);
    envScene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
    return rt.texture;
  };

  const lightEnv = buildEnv(false);
  const darkEnv = buildEnv(true);
  pmrem.dispose();

  return { lightEnv, darkEnv };
}

/**
 * Draws crisp high-DPI text / schematic cards onto a CanvasTexture for 3D plaques,
 * code slabs, digest cards, and command plinths.
 */
export function makeLabelTexture({
  width = 512,
  height = 256,
  bg = '#141922',
  border = '#c99a49',
  kicker = '',
  title = '',
  sub = '',
  titleColor = '#f4f1ea',
  kickerColor = '#e68a2e',
  subColor = 'rgba(244,241,234,0.72)',
  titleSize = 42,
  align = 'left',
  mono = true,
}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle top accent rule + frame
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, width - 16, height - 16);
  }

  const padX = align === 'center' ? width / 2 : 34;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';

  let y = height * 0.5;
  if (kicker && sub) {
    y = height * 0.5;
  } else if (kicker) {
    y = height * 0.58;
  } else if (sub) {
    y = height * 0.42;
  }

  if (kicker) {
    ctx.fillStyle = kickerColor;
    ctx.font = `700 ${Math.round(height * 0.085)}px "JetBrains Mono", monospace`;
    ctx.fillText(kicker, padX, height * 0.25);
  }

  if (title) {
    ctx.fillStyle = titleColor;
    const fam = mono ? '"JetBrains Mono", monospace' : '"Space Grotesk Variable", sans-serif';
    ctx.font = `700 ${titleSize}px ${fam}`;
    ctx.fillText(title, padX, y);
  }

  if (sub) {
    ctx.fillStyle = subColor;
    ctx.font = `500 ${Math.round(height * 0.095)}px "JetBrains Mono", monospace`;
    ctx.fillText(sub, padX, height * 0.77);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Shared architectural subtle studio grid floor shader (works for both warm daylight & dark vault).
 */
export function createArchitecturalFloor({
  size = 44,
  baseColor = '#ece7dc',
  lineColor = '#cfc7b8',
  fadeStart = 6.0,
  fadeEnd = 19.0,
  gridScale = 1.0,
}) {
  const geo = new THREE.PlaneGeometry(size, size);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uBaseColor: { value: new THREE.Color(baseColor) },
      uLineColor: { value: new THREE.Color(lineColor) },
      uFadeStart: { value: fadeStart },
      uFadeEnd: { value: fadeEnd },
      uGridScale: { value: gridScale },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uLineColor;
      uniform float uFadeStart;
      uniform float uFadeEnd;
      uniform float uGridScale;
      varying vec3 vWorldPos;

      void main() {
        vec2 coord = vWorldPos.xz * uGridScale;
        vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);

        vec2 majorCoord = coord * 0.25;
        vec2 majorGrid = abs(fract(majorCoord - 0.5) - 0.5) / fwidth(majorCoord);
        float majorLine = 1.0 - min(min(majorGrid.x, majorGrid.y), 1.0);

        float dist = length(vWorldPos.xz);
        float fade = 1.0 - smoothstep(uFadeStart, uFadeEnd, dist);

        float strength = max(line * 0.28, majorLine * 0.52) * fade;
        vec3 col = mix(uBaseColor, uLineColor, strength);
        gl_FragColor = vec4(col, fade * (0.35 + strength * 0.65));
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI * 0.5;
  return mesh;
}
