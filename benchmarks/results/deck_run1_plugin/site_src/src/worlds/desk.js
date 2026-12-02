// desk.js: the Straitjacket talk's one continuous architectural world — the Evidence Desk & Vault.
// All five zones stand in one shared space on an instrument-panel drafting floor:
//   - Prompt Desk (0, 0, 0): active turns, the 302k-token flood field, truncation gates, the Evidence Capsule.
//   - Artifact Vault (10, 0, -8): content-addressed local storage racks + GLSL Address Rail back to the desk.
//   - Source Stack (-14, 0, -3): mutable repository file slabs, bare coordinate pointer vs content-hash anchor.
//   - Relay Track (26, 0, 2): three cross-harness worker bays (Explore, Implement, Verify) + overhead rail.
//   - Receipt Stage (12, 0, 14): measured evaluation bars from facts.json.
import * as THREE from 'three';
import facts from '../../public/facts.json';
import { field } from '../mechanisms/field.js';
import { frame } from '../mechanisms/frame.js';
import { ruler } from '../mechanisms/ruler.js';
import { streams } from '../mechanisms/streams.js';
import { bars } from '../mechanisms/bars.js';
import { stack } from '../mechanisms/stack.js';

export const FACTS = facts;
export const DESK_Y = 0.5;
export const VAULT_POS = new THREE.Vector3(10, 0, -8);
export const SOURCE_POS = new THREE.Vector3(-24, 0, -4);
export const RELAY_POS = new THREE.Vector3(26, 0, 2);
export const MEASURE_POS = new THREE.Vector3(4, 0, 32);

const SUN = new THREE.Vector3(-0.55, 0.85, 0.42).normalize();

// Stand-in for the bespoke Evidence Capsule until the Blender-crafted prop is installed via antigravity-3d.
function capsuleStandIn(kit) {
  const g = new THREE.Group();
  const body = kit.paint('lit', { roughness: 0.55 });
  const dark = kit.paint('ink', { roughness: 0.7 });
  const accent = kit.paint('accent', { roughness: 0.45 });
  const amber = kit.paint('accent-2', { roughness: 0.4 });
  g.add(
    kit.box(1.48, 0.14, 0.96, dark, 0, 0.07, 0),
    kit.box(1.36, 0.44, 0.86, body, 0, 0.36, 0),
    kit.box(1.42, 0.1, 0.92, accent, 0, 0.58, 0),
    kit.box(0.56, 0.24, 0.9, amber, 0, 0.35, 0),
    kit.cyl(0.08, 0.08, 0.98, accent, -0.56, 0.36, 0),
    kit.cyl(0.08, 0.08, 0.98, accent, 0.56, 0.36, 0),
  );
  g.children[4].rotation.x = Math.PI / 2;
  g.children[5].rotation.x = Math.PI / 2;
  return g;
}

// Custom GLSL architectural drafting-grid floor overlay: subtle 2m/10m instrument lines fading with distance.
function createDraftingGrid() {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uInk: { value: new THREE.Color('#62686c') },
      uAccent: { value: new THREE.Color('#174eb8') },
      uOpacity: { value: 0.22 },
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uInk;
      uniform vec3 uAccent;
      uniform float uOpacity;
      varying vec3 vWorld;
      float gridLine(vec2 p, float stepSize, float width) {
        vec2 g = abs(fract(p / stepSize - 0.5) - 0.5) / fwidth(p / stepSize);
        return 1.0 - min(min(g.x, g.y), 1.0) / width;
      }
      void main() {
        float dist = length(vWorld.xz - vec2(6.0, 0.0));
        float fade = 1.0 - smoothstep(26.0, 68.0, dist);
        float minor = clamp(gridLine(vWorld.xz, 2.0, 1.1), 0.0, 1.0) * 0.45;
        float major = clamp(gridLine(vWorld.xz, 10.0, 1.4), 0.0, 1.0) * 0.95;
        float axis = clamp(1.0 - abs(vWorld.z) * 14.0, 0.0, 1.0) * 0.35 * (1.0 - smoothstep(14.0, 38.0, abs(vWorld.x)));
        float alpha = clamp((minor + major) * uOpacity + axis * 0.22, 0.0, 0.45) * fade;
        vec3 col = mix(uInk, uAccent, clamp(axis * 1.4, 0.0, 1.0));
        if (alpha < 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(6, 0.012, 0);
  mesh.renderOrder = 2;
  return { mesh, mat };
}

// Custom GLSL pulse conduit material for the Address Rail & Relay Rail.
function createConduitMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBase: { value: new THREE.Color('#272c33') },
      uPulse: { value: new THREE.Color('#174eb8') },
      uTime: { value: 0 },
      uFlow: { value: 0 },
      uDir: { value: 1 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uBase;
      uniform vec3 uPulse;
      uniform float uTime;
      uniform float uFlow;
      uniform float uDir;
      varying vec2 vUv;
      void main() {
        float phase = fract(vUv.x * 3.0 - uTime * 0.85 * uDir);
        float packet = smoothstep(0.0, 0.08, phase) * (1.0 - smoothstep(0.14, 0.32, phase));
        float rail = 0.25 + 0.75 * packet * uFlow;
        vec3 col = mix(uBase, uPulse, clamp(rail * 0.85 + 0.15 * uFlow, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export async function create(kit) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.2, 260);
  const rig = kit.rig(scene, { shadow: 2048, from: SUN.toArray(), reach: 56, height: 12 });
  scene.add(rig.plain(240, 'paper-2'));

  const grid = createDraftingGrid();
  scene.add(grid.mesh);

  // Shared theme-following materials
  const matLit = kit.paint('lit');
  const matShade = kit.paint('shade');
  const matInk = kit.paint('ink', { roughness: 0.75 });
  const matMuted = kit.paint('muted', { roughness: 0.85 });
  const matAccent = kit.paint('accent', { roughness: 0.55 });
  const matAmber = kit.paint('accent-2', { roughness: 0.5 });
  const matPaper = kit.paint('paper');

  // =========================================================================
  // ZONE A: THE PROMPT DESK (origin 0, 0, 0)
  // =========================================================================
  const deskGroup = new THREE.Group();
  const deskTop = kit.box(14.4, 0.18, 4.8, matLit, 0, DESK_Y - 0.09, 0);
  const deskApron = kit.box(13.8, 0.3, 4.2, matShade, 0, 0.15, 0);
  const deskTrim = kit.box(14.46, 0.06, 4.86, matShade, 0, DESK_Y - 0.21, 0);
  deskTrim.castShadow = false;
  deskGroup.add(deskTop, deskApron, deskTrim);

  // Six turn bay dividers on the Prompt Desk
  for (let i = 0; i <= 6; i++) {
    const x = -6.0 + i * 2.0;
    const rule = kit.box(0.04, 0.02, 4.4, matMuted, x, DESK_Y + 0.01, 0);
    rule.castShadow = false;
    deskGroup.add(rule);
  }
  scene.add(deskGroup);

  // Flood Field: 960 flat log-line slabs representing the 20,001-line / 302,628-token log.
  const SLABS = 960;
  const slabGeo = new THREE.BoxGeometry(1.0, 0.14, 0.62);
  const floodField = field(kit, {
    count: SLABS,
    seed: 14238,
    shape: slabGeo,
    paint: 'shade',
    stagger: 0.65,
    order: 'index',
    shadow: false,
  });

  // Layout 0: hidden
  floodField.layout('hidden', (_i, p) => { p.x = -5; p.y = DESK_Y; p.z = 0; p.size = 0; });

  // Layout 1: turn1 burst — massive chaotic heap on Turn 1 (-5.0)
  floodField.layout('turn1', (i, p, rnd) => {
    const layer = Math.floor(i / 24);
    const col = i % 6;
    const row = Math.floor((i % 24) / 6);
    p.x = -5.65 + col * 0.27 + (rnd() - 0.5) * 0.12;
    p.y = DESK_Y + 0.08 + layer * 0.115 + (rnd() - 0.5) * 0.03;
    p.z = -1.35 + row * 0.9 + (rnd() - 0.5) * 0.14;
    p.size = 0.26 + rnd() * 0.18;
  });

  // Layout 2: resident — 302k flood cloned across all 6 turns on the Prompt Desk
  floodField.layout('resident', (i, p, rnd) => {
    const turn = i % 6;
    const within = Math.floor(i / 6);
    const layer = Math.floor(within / 8);
    const cx = -5.0 + turn * 2.0;
    const subX = (within % 4) - 1.5;
    const subZ = Math.floor((within % 8) / 4) - 0.5;
    p.x = cx + subX * 0.4 + (rnd() - 0.5) * 0.08;
    p.y = DESK_Y + 0.08 + layer * 0.155 + (rnd() - 0.5) * 0.02;
    p.z = subZ * 1.45 + (rnd() - 0.5) * 0.35;
    p.size = 0.36 + rnd() * 0.14;
  });

  // Layout 3: truncated — head & tail kept on Turn 1, middle 80% dropped away
  floodField.layout('truncated', (i, p, rnd) => {
    if (i < 96) {
      const layer = Math.floor(i / 12);
      const col = i % 6;
      const row = Math.floor((i % 12) / 6);
      p.x = -5.65 + col * 0.27;
      p.y = DESK_Y + 0.08 + layer * 0.13;
      p.z = -1.65 + row * 0.36;
      p.size = 0.26 + rnd() * 0.1;
    } else if (i >= SLABS - 96) {
      const k = i - (SLABS - 96);
      const layer = Math.floor(k / 12);
      const col = k % 6;
      const row = Math.floor((k % 12) / 6);
      p.x = -5.65 + col * 0.27;
      p.y = DESK_Y + 0.08 + layer * 0.13;
      p.z = 1.25 + row * 0.36;
      p.size = 0.26 + rnd() * 0.1;
    } else {
      p.x = -5.0 + (rnd() - 0.5) * 1.6;
      p.y = -1.4;
      p.z = (rnd() - 0.5) * 2.0;
      p.size = 0;
    }
  });

  // Layout 4: vaulted — all 960 slabs filed cleanly on the 5 shelf decks of the Artifact Vault
  floodField.layout('vaulted', (i, p) => {
    const shelf = i % 5;
    const idx = Math.floor(i / 5); // 0..191 per shelf
    const col = idx % 16;
    const stackY = Math.floor(idx / 16) % 6;
    const rowZ = Math.floor(idx / 96);
    p.x = VAULT_POS.x - 3.6 + col * 0.48;
    p.y = 0.82 + shelf * 1.12 + stackY * 0.11;
    p.z = VAULT_POS.z - 0.72 + rowZ * 1.44;
    p.size = 0.36;
  });

  scene.add(floodField.mesh);

  // The Quiet Amber Clue (line 14,238) — recurring spatial motif across the entire deck
  const clueTile = new THREE.Group();
  clueTile.add(
    kit.box(0.92, 0.16, 0.62, matAmber, 0, 0, 0),
    kit.box(0.98, 0.06, 0.68, matInk, 0, -0.06, 0),
  );
  scene.add(clueTile);

  // The Evidence Capsule (bespoke 3D prop via kit.prop)
  const capsule = await kit.prop('evidence_capsule', { standIn: () => capsuleStandIn(kit) });
  scene.add(capsule);

  // Scene 2 (Trap): Truncation shear gates, two loud ERROR pillars, and 5-strategy comparison bars
  const trapGroup = new THREE.Group();
  const headGate = kit.box(2.2, 2.6, 0.14, matInk, -5.0, DESK_Y + 1.3, -1.1);
  const tailGate = kit.box(2.2, 2.6, 0.14, matInk, -5.0, DESK_Y + 1.3, 1.1);
  const loudErrors = new THREE.Group();
  loudErrors.add(
    kit.box(0.42, 3.2, 0.42, matInk, -5.45, DESK_Y + 1.6, -0.32),
    kit.box(0.46, 0.24, 0.46, matAmber, -5.45, DESK_Y + 3.05, -0.32),
    kit.box(0.42, 2.5, 0.42, matInk, -4.45, DESK_Y + 1.25, 0.38),
    kit.box(0.46, 0.24, 0.46, matAmber, -4.45, DESK_Y + 2.35, 0.38),
  );
  trapGroup.add(headGate, tailGate, loudErrors);
  scene.add(trapGroup);

  // Comparison bars of the 5 bounded strategies on the right half of the Prompt Desk:
  // [caveman 1219, rtk 361, headroom 357, maki 58, sj 531] — sj marked in accent with amber clue on top
  const trapBarsValues = [
    facts.fieldNeedle.cavemanTokens,
    facts.fieldNeedle.rtkTokens,
    facts.fieldNeedle.headroomTokens,
    facts.fieldNeedle.makiTokens,
    facts.fieldNeedle.sjTokens,
  ];
  const trapBars = bars(kit, {
    values: trapBarsValues,
    height: 3.1,
    width: 0.68,
    gap: 0.55,
    depth: 0.68,
    marked: [4],
    paint: 'lit',
    mark: 'accent',
  });
  trapBars.group.position.set(0.2, DESK_Y, 0.15);
  // Four flat dark drop-markers on the 4 arms that lost the quiet needle
  const dropMarks = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const x = i * 0.68 * 1.55 + 0.34;
    const a = kit.box(0.46, 0.07, 0.09, matInk, x, 0.05, 0);
    const b = kit.box(0.46, 0.07, 0.09, matInk, x, 0.05, 0);
    a.rotation.y = Math.PI / 4;
    b.rotation.y = -Math.PI / 4;
    dropMarks.add(a, b);
  }
  trapBars.group.add(dropMarks);
  scene.add(trapBars.group);

  // =========================================================================
  // ZONE B: THE ARTIFACT VAULT & ADDRESS RAIL (10, 0, -8)
  // =========================================================================
  const vaultGroup = new THREE.Group();
  vaultGroup.position.copy(VAULT_POS);
  // Architectural open frame & 5 shelf decks
  vaultGroup.add(
    kit.box(8.8, 0.36, 3.8, matShade, 0, 0.18, 0),
    kit.box(8.8, 0.28, 3.8, matInk, 0, 6.42, 0),
  );
  for (const sx of [-4.2, -1.4, 1.4, 4.2]) {
    for (const sz of [-1.72, 1.72]) {
      vaultGroup.add(kit.box(0.22, 6.3, 0.22, matInk, sx, 3.25, sz));
    }
  }
  for (let s = 0; s < 5; s++) {
    const shelf = kit.box(8.3, 0.12, 3.4, matLit, 0, 0.72 + s * 1.12, 0);
    vaultGroup.add(shelf);
  }
  // Highlighted Bay 14,238 collar on shelf 4
  const bayBeacon = kit.box(1.5, 0.92, 0.14, matAccent, -2.0, 4.18, 1.78);
  const bayNeedle = kit.box(0.95, 0.22, 0.22, matAmber, -2.0, 4.18, 1.84);
  vaultGroup.add(bayBeacon, bayNeedle);
  scene.add(vaultGroup);

  // Address Rail connecting Vault Bay 14,238 (8.0, 4.18, -6.2) to Prompt Desk (-5.0, 0.75, -1.9) and Turn 6 (4.8, 0.75, -1.9)
  const railMat = createConduitMaterial();
  const railCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(8.0, 4.18, -6.1),
    new THREE.Vector3(6.0, 2.2, -4.4),
    new THREE.Vector3(1.5, 0.9, -2.5),
    new THREE.Vector3(-4.2, 0.72, -1.5),
  ]);
  const addressRail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 48, 0.085, 10, false), railMat);
  addressRail.castShadow = true;
  scene.add(addressRail);

  // Secondary retrieval spur from rail junction to Turn 6 (4.8, 0.7, 0.0)
  const spurCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(8.0, 4.18, -6.1),
    new THREE.Vector3(6.8, 2.4, -3.5),
    new THREE.Vector3(5.0, 0.9, -1.1),
    new THREE.Vector3(5.0, 0.62, 0.0),
  ]);
  const retrieveRail = new THREE.Mesh(new THREE.TubeGeometry(spurCurve, 36, 0.075, 10, false), railMat);
  scene.add(retrieveRail);

  // Ruler beside the Vault measuring its scale
  const vaultRuler = ruler(kit, { length: 6.2, step: 0.62, major: 5, thickness: 0.06, tick: 0.32, paint: 'ink' });
  vaultRuler.mesh.position.set(VAULT_POS.x - 4.8, 0.18, VAULT_POS.z + 1.9);
  scene.add(vaultRuler.mesh);

  // Scene 4 (Retrieve): stream packets, locked prefix frame, 21-line slice, raw file tower vs symbol outline
  const retrieveStream = streams(kit, [
    {
      speed: 4.2,
      direction: [-0.45, -0.5, 0.74],
      length: 7.0,
      across: [0.18, 0.18],
      count: 16,
      size: 0.11,
      streak: 3.4,
      seed: 11,
      paint: 'accent',
      at: [6.5, 2.4, -3.1],
    },
  ]);
  scene.add(retrieveStream.group);

  const prefixFrame = frame(kit, { size: [8.4, 1.45, 3.8], thickness: 0.055, paint: 'accent' });
  prefixFrame.mesh.position.set(-2.0, DESK_Y, 0);
  scene.add(prefixFrame.mesh);

  // Compact earlier turns (frozen prefix slabs on Turns 2..4)
  const prefixSlabs = new THREE.Group();
  for (let t = 0; t < 3; t++) {
    const x = -3.0 + t * 2.0;
    prefixSlabs.add(
      kit.box(1.35, 0.24, 2.6, matLit, x, DESK_Y + 0.12, 0),
      kit.box(1.38, 0.05, 2.64, matAccent, x, DESK_Y + 0.26, 0),
    );
  }
  scene.add(prefixSlabs);

  // 21-line retrieved slice landing on Turn 6 (x = 5.0)
  const sliceCard = new THREE.Group();
  sliceCard.add(
    kit.box(1.42, 0.18, 2.2, matAccent, 0, 0.09, 0),
    kit.box(1.18, 0.06, 0.34, matAmber, 0, 0.21, -0.35),
    kit.box(1.18, 0.05, 0.18, matPaper, 0, 0.21, 0.2),
    kit.box(0.84, 0.05, 0.18, matPaper, -0.15, 0.21, 0.55),
  );
  scene.add(sliceCard);

  // Whole-file tower vs compact symbol outline (`ctx def`)
  const rawFileTower = stack(kit, { parts: 14, marked: 2, size: [1.5, 3.9, 1.5], gap: 0.14, axis: 'y', paint: 'shade', mark: 'muted' });
  rawFileTower.group.position.set(3.0, DESK_Y, 0);
  scene.add(rawFileTower.group);

  const outlineCard = new THREE.Group();
  outlineCard.add(
    kit.box(1.45, 0.95, 0.12, matLit, 0, 0.55, 0),
    kit.box(1.48, 0.08, 0.15, matAccent, 0, 1.0, 0),
    kit.box(1.02, 0.12, 0.16, matAmber, -0.1, 0.66, 0.02),
    kit.box(0.75, 0.08, 0.16, matInk, -0.22, 0.42, 0.02),
    kit.box(0.92, 0.08, 0.16, matInk, -0.14, 0.24, 0.02),
  );
  outlineCard.position.set(3.0, DESK_Y, 0);
  scene.add(outlineCard);

  // =========================================================================
  // ZONE C: MUTABLE SOURCE STACK (-14, 0, -3)
  // =========================================================================
  const sourceGroup = new THREE.Group();
  sourceGroup.position.copy(SOURCE_POS);
  // Base plinth & vertical frame uprights
  sourceGroup.add(
    kit.box(6.4, 0.34, 2.8, matShade, 0.8, 0.17, 0),
    kit.box(0.14, 5.9, 0.14, matInk, -1.65, 3.1, -0.65),
    kit.box(0.14, 5.9, 0.14, matInk, 1.65, 3.1, -0.65),
  );

  // 14 vertical file slabs (pitch 0.36m). Index 8 (counting from bottom, near upper middle) is our target span!
  const SOURCE_COUNT = 14;
  const PITCH = 0.36;
  const TARGET_IDX = 9;
  const sourceSlabs = [];
  for (let i = 0; i < SOURCE_COUNT; i++) {
    const isTarget = i === TARGET_IDX;
    const slab = kit.box(2.85, 0.22, 1.08, isTarget ? matAmber : matLit, 0, 0.6 + i * PITCH, 0);
    sourceGroup.add(slab);
    sourceSlabs.push(slab);
  }
  // 3 newly inserted slabs at the top of the file
  const insertedSlabs = [];
  for (let i = 0; i < 3; i++) {
    const slab = kit.box(2.85, 0.22, 1.08, matAccent, 0, 0.6 + (SOURCE_COUNT - 3 + i) * PITCH, 0);
    sourceGroup.add(slab);
    insertedSlabs.push(slab);
  }
  // Coordinate ruler beside the source stack
  const sourceRuler = ruler(kit, { length: 5.04, step: PITCH, major: 5, thickness: 0.045, tick: 0.24, paint: 'ink' });
  sourceRuler.mesh.position.set(-2.05, 0.6, 0.45);
  sourceGroup.add(sourceRuler.mesh);

  // Bare unanchored pointer: stuck permanently at original slot TARGET_IDX
  const barePointer = new THREE.Group();
  barePointer.add(
    kit.box(1.15, 0.1, 0.1, matInk, -0.6, 0, 0),
    kit.prism(0.32, 0.24, 0.24, matAmber, 0.05, -0.12, 0),
  );
  barePointer.position.set(-1.55, 0.6 + TARGET_IDX * PITCH, 0.62);
  sourceGroup.add(barePointer);

  // Content-hash anchor clamp: slides down with the moved amber target slab
  const anchorClamp = new THREE.Group();
  anchorClamp.add(
    kit.box(3.16, 0.09, 1.24, matAccent, 0, 0.16, 0),
    kit.box(3.16, 0.09, 1.24, matAccent, 0, -0.16, 0),
    kit.box(0.14, 0.42, 1.24, matAccent, 1.56, 0, 0),
    kit.box(0.45, 0.22, 0.28, matInk, 1.82, 0, 0),
  );
  anchorClamp.position.set(0, 0.6 + TARGET_IDX * PITCH, 0);
  sourceGroup.add(anchorClamp);

  // Companion refusal column (showing 466 rewritten spans refused cleanly, 0 wrong)
  const refusalGroup = new THREE.Group();
  refusalGroup.position.set(3.2, 0.34, 0);
  for (let i = 0; i < 6; i++) {
    refusalGroup.add(kit.box(1.3, 0.22, 0.9, i === 3 ? matInk : matShade, 0, 0.26 + i * PITCH, 0));
  }
  const refusalGate = new THREE.Group();
  const rg1 = kit.box(1.45, 0.12, 0.14, matAmber, 0, 0, 0);
  const rg2 = kit.box(1.45, 0.12, 0.14, matAmber, 0, 0, 0);
  rg1.rotation.z = Math.PI / 6;
  rg2.rotation.z = -Math.PI / 6;
  refusalGate.add(rg1, rg2);
  refusalGate.position.set(0, 0.26 + 3 * PITCH, 0.62);
  refusalGroup.add(refusalGate);
  sourceGroup.add(refusalGroup);

  scene.add(sourceGroup);

  // =========================================================================
  // ZONE D: CROSS-HARNESS RELAY TRACK (26, 0, 2)
  // =========================================================================
  const relayGroup = new THREE.Group();
  relayGroup.position.copy(RELAY_POS);
  const bayX = [-5.4, 0, 5.4];
  const bayStacks = [];
  const ledgerSeals = [];

  for (let b = 0; b < 3; b++) {
    const bx = bayX[b];
    const bay = new THREE.Group();
    bay.position.set(bx, 0, 0);
    // Open architectural portal frame
    bay.add(
      kit.box(4.0, 0.28, 3.6, matShade, 0, 0.14, 0),
      kit.box(0.22, 3.7, 0.22, matInk, -1.85, 2.0, -1.65),
      kit.box(0.22, 3.7, 0.22, matInk, 1.85, 2.0, -1.65),
      kit.box(0.22, 3.7, 0.22, matInk, -1.85, 2.0, 1.65),
      kit.box(0.22, 3.7, 0.22, matInk, 1.85, 2.0, 1.65),
      kit.box(4.0, 0.2, 3.6, matLit, 0, 3.85, 0),
    );
    // Bulky private transcript stack quarantined inside each worker's own bay
    const tStack = stack(kit, {
      parts: b === 0 ? 9 : b === 1 ? 7 : 4,
      marked: 1,
      size: [2.2, b === 0 ? 2.1 : b === 1 ? 1.65 : 0.95, 1.8],
      gap: 0.14,
      axis: 'y',
      paint: 'shade',
      mark: 'muted',
    });
    tStack.group.position.set(0, 0.3, -0.15);
    bay.add(tStack.group);
    bayStacks.push(tStack);

    // Task Ledger verified seal mounted above each bay
    const seal = new THREE.Group();
    seal.add(
      kit.cyl(0.46, 0.46, 0.18, matAccent, 0, 0, 0),
      kit.cyl(0.22, 0.22, 0.24, matAmber, 0, 0.02, 0),
    );
    seal.position.set(0, 4.3, 0);
    bay.add(seal);
    ledgerSeals.push(seal);

    relayGroup.add(bay);
  }

  // Overhead Relay Rail spanning all 3 bays
  const relayMat = createConduitMaterial();
  const relayCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-7.4, 4.18, 0),
    new THREE.Vector3(0, 4.18, 0),
    new THREE.Vector3(7.4, 4.18, 0),
  ]);
  const overheadRail = new THREE.Mesh(new THREE.TubeGeometry(relayCurve, 32, 0.09, 10, false), relayMat);
  relayGroup.add(overheadRail);
  scene.add(relayGroup);

  // =========================================================================
  // ZONE E: RECEIPT STAGE (4, 0, 26) — rotated to face -z so background is pure open drafting floor
  // =========================================================================
  const measureGroup = new THREE.Group();
  measureGroup.position.copy(MEASURE_POS);
  measureGroup.rotation.y = Math.PI;
  measureGroup.add(
    kit.box(10.8, 0.28, 4.4, matLit, 0, 0.24, 0),
    kit.box(10.86, 0.1, 4.46, matShade, 0, 0.05, 0),
    // Architectural instrument calibration backboard behind the bars
    kit.box(10.2, 4.9, 0.16, matShade, 0, 2.83, -1.82),
    kit.box(9.8, 4.5, 0.1, matLit, 0, 2.83, -1.72),
    kit.box(0.22, 5.15, 0.28, matInk, -5.1, 2.95, -1.75),
    kit.box(0.22, 5.15, 0.28, matInk, -1.55, 2.95, -1.75),
    kit.box(0.22, 5.15, 0.28, matInk, 5.1, 2.95, -1.75),
    kit.box(10.45, 0.2, 0.34, matInk, 0, 5.45, -1.75),
    kit.box(0.14, 0.12, 3.6, matAccent, -1.55, 0.42, 0.05),
  );
  // Crisp horizontal calibration rails across the backboard
  for (let h = 1; h <= 4; h++) {
    const refBar = kit.box(9.8, 0.04, 0.06, matMuted, 0, 0.38 + h * 1.12, -1.64);
    refBar.castShadow = false;
    measureGroup.add(refBar);
  }

  // Canary honesty bars: $0.67 native vs $0.92 wrapped
  const canaryBars = bars(kit, {
    values: [facts.canary.nativeCost, facts.canary.wrappedCost],
    height: 1.9,
    width: 0.92,
    gap: 0.45,
    depth: 0.92,
    marked: [1],
    paint: 'lit',
    mark: 'accent-2',
  });
  canaryBars.group.position.set(-4.3, 0.38, 0.1);
  measureGroup.add(canaryBars.group);

  // DeepSWE bars: 54 naive vs 177 sj (capped) and 294 naive vs 367 ctx agent (uncapped)
  const deepsweBars = bars(kit, {
    values: [
      facts.deepswe.cappedNaive,
      facts.deepswe.cappedSj,
      facts.deepswe.uncappedNaive,
      facts.deepswe.uncappedSdk,
    ],
    height: 4.5,
    width: 0.92,
    gap: 0.52,
    depth: 0.92,
    marked: [1, 3],
    paint: 'lit',
    mark: 'accent',
  });
  deepsweBars.group.position.set(-0.6, 0.38, 0.1);
  measureGroup.add(deepsweBars.group);

  scene.add(measureGroup);

  // =========================================================================
  // CAMERA STATIONS (fit + look, adaptive for desktop 16:9 and phone 9:19.5)
  // =========================================================================
  const tmpAt = new THREE.Vector3(), tmpDir = new THREE.Vector3();
  const tmpR = new THREE.Vector3(), tmpU = new THREE.Vector3(), tmpShift = new THREE.Vector3();
  const on = (view, aspect, at, w, h, dir, nxWide, nyWide, fx = 0.54, fy = 0.60, nyPhone = 0.34, fovW = 35, fovT = 50) => {
    const wide = aspect >= 1;
    const sx = wide ? fx : 0.86;
    const sy = wide ? fy : 0.42;
    const d = kit.fit(camera, aspect, w / sx, h / sy, fovW, fovT);
    const nx = wide ? nxWide : 0;
    const ny = wide ? nyWide : nyPhone;
    // Place camera at distance d looking at `at`, then shift BOTH eye and aim in the screen plane so kit.move preserves (nx, ny)
    kit.look(camera, at, dir, d, 0, 0);
    const half = Math.tan((camera.fov * Math.PI) / 360) * d;
    tmpR.set(1, 0, 0).applyQuaternion(camera.quaternion);
    tmpU.set(0, 1, 0).applyQuaternion(camera.quaternion);
    tmpShift.set(0, 0, 0).addScaledVector(tmpR, -nx * half * aspect).addScaledVector(tmpU, -ny * half);
    view.eye.copy(camera.position).add(tmpShift);
    view.aim.copy(at).add(tmpShift);
    view.fov = camera.fov;
    view.near = Math.max(0.2, d * 0.04);
  };

  const views = {
    // Scene 1 (title: lower-left quiet): Prompt Desk & Vault sit cleanly in upper-right
    vista: (v, a) =>
      on(v, a, tmpAt.set(1.6, 2.2, -2.0), 17.5, 7.8, tmpDir.set(-0.34, 0.40, 0.85), 0.22, 0.22, 0.58, 0.54, 0.34),
    floodWide: (v, a) =>
      on(v, a, tmpAt.set(1.2, 2.3, -1.6), 18.5, 8.2, tmpDir.set(-0.24, 0.44, 0.86), 0.22, 0.24, 0.58, 0.54, 0.34),
    // Scene 2 (left layout: left 42% text, right 58% picture): subject sits cleanly in right half
    trap: (v, a) =>
      on(v, a, tmpAt.set(-1.6, 1.9, 0.0), 11.2, 5.2, tmpDir.set(-0.14, 0.36, 0.92), 0.42, 0.04, 0.46, 0.56, 0.34),
    trapBars: (v, a) =>
      on(v, a, tmpAt.set(2.4, 1.85, 0.15), 7.4, 4.8, tmpDir.set(0.16, 0.30, 0.94), 0.44, 0.06, 0.46, 0.56, 0.34),
    // Scene 3 (number layout: lower-left quiet for giant figure): Vault + Capsule in upper half
    vault: (v, a) =>
      on(v, a, tmpAt.set(4.5, 2.8, -4.4), 15.8, 7.4, tmpDir.set(-0.32, 0.32, 0.89), 0.18, 0.30, 0.58, 0.50, 0.34),
    capsuleClose: (v, a) =>
      on(v, a, tmpAt.set(-1.4, 1.45, -1.4), 10.6, 5.0, tmpDir.set(-0.22, 0.32, 0.92), 0.22, 0.32, 0.56, 0.48, 0.34),
    // Scene 4 (left layout: left 42% text, right 58% picture): Desk + Prefix Lock + Rail + Vault in right half
    retrieve: (v, a) =>
      on(v, a, tmpAt.set(2.2, 2.2, -1.8), 14.4, 6.4, tmpDir.set(-0.22, 0.36, 0.90), 0.42, 0.04, 0.48, 0.56, 0.34),
    // Scene 5 (left layout: left 42% text, right 58% picture): Source Stack + Refusal strictly in right half
    anchors: (v, a) =>
      on(v, a, tmpAt.set(SOURCE_POS.x + 1.0, 3.0, SOURCE_POS.z), 8.2, 6.2, tmpDir.set(0.14, 0.20, 0.97), 0.42, 0.04, 0.46, 0.60, 0.34),
    // Scene 6 (statement layout: lower-left quiet): 3 Relay Bays raised into upper half
    handoff: (v, a) =>
      on(v, a, tmpAt.set(RELAY_POS.x, 2.3, RELAY_POS.z), 17.0, 6.0, tmpDir.set(-0.12, 0.30, 0.95), 0.08, 0.30, 0.70, 0.48, 0.34),
    // Scene 7 (right layout: right 42% text, left 58% picture): Receipt Stage strictly in left half against open +z floor
    measure: (v, a) =>
      on(v, a, tmpAt.set(MEASURE_POS.x, 2.6, MEASURE_POS.z), 11.4, 5.8, tmpDir.set(-0.18, 0.22, -0.95), -0.44, 0.04, 0.46, 0.58, 0.34),
    // Scene 8 (end layout, scrim): centered symmetrical return to clean Prompt Desk + stocked Vault
    finale: (v, a) =>
      on(v, a, tmpAt.set(1.6, 2.2, -2.4), 17.0, 7.8, tmpDir.set(-0.26, 0.36, 0.90), 0.0, 0.14, 0.66, 0.60, 0.32),
  };

  // Sync custom GLSL shader uniforms to the active theme on every frame before update()
  function syncTheme() {
    const c = kit.currentTheme().colours;
    grid.mat.uniforms.uInk.value.set(c.muted);
    grid.mat.uniforms.uAccent.value.set(c.accent);
    railMat.uniforms.uBase.value.set(c.shade);
    railMat.uniforms.uPulse.value.set(c.accent);
    relayMat.uniforms.uBase.value.set(c.shade);
    relayMat.uniforms.uPulse.value.set(c.accent);
  }

  // Deterministic helper for placing the Quiet Amber Clue
  function placeClue(x, y, z, rx = 0, ry = 0, rz = 0, scale = 1) {
    clueTile.visible = scale > 0.001;
    clueTile.position.set(x, y, z);
    clueTile.rotation.set(rx, ry, rz);
    clueTile.scale.setScalar(Math.max(0.001, scale));
  }

  // Deterministic helper for placing the Evidence Capsule
  function placeCapsule(x, y, z, ry = 0, scale = 1) {
    capsule.visible = scale > 0.001;
    capsule.position.set(x, y, z);
    capsule.rotation.set(0, ry, 0);
    capsule.scale.setScalar(Math.max(0.001, scale));
  }

  // Pose the mutable source stack for a given edit shift (0..1 = 3 lines inserted above)
  function poseSource(shift, bareShow, anchorTrack, refusalShow) {
    const drop = shift * 3 * PITCH;
    for (let i = 0; i < SOURCE_COUNT; i++) {
      const y = 0.6 + i * PITCH - drop;
      sourceSlabs[i].visible = y >= 0.42;
      sourceSlabs[i].position.y = Math.max(0.42, y);
    }
    for (let i = 0; i < 3; i++) {
      const u = Math.min(1, Math.max(0, shift * 1.4 - i * 0.18));
      const e = u * u * (3 - 2 * u);
      insertedSlabs[i].visible = e > 0.01;
      insertedSlabs[i].position.set((1 - e) * 2.8, 0.6 + (SOURCE_COUNT - 3 + i) * PITCH, 0);
      insertedSlabs[i].scale.setScalar(Math.max(0.001, e));
    }
    barePointer.visible = bareShow > 0.01;
    barePointer.position.set(-2.3 + bareShow * 0.75, 0.6 + TARGET_IDX * PITCH, 0.62);

    anchorClamp.visible = anchorTrack > 0.01;
    const clampY = 0.6 + TARGET_IDX * PITCH - drop * anchorTrack;
    anchorClamp.position.set((1 - Math.min(1, anchorTrack * 2.5)) * 1.4, clampY, 0);

    refusalGroup.visible = refusalShow > 0.01;
    refusalGate.scale.setScalar(Math.max(0.001, refusalShow));
  }

  // Put every scene-specific actor into its neutral resting state before update()
  function rest() {
    syncTheme();
    floodField.mesh.visible = true;
    floodField.show(1);
    floodField.morph('hidden', 'hidden', 0);

    placeClue(-5.0, DESK_Y + 0.1, 0, 0, 0, 0, 0);
    placeCapsule(-5.0, DESK_Y, 0, 0, 0);

    trapGroup.visible = false;
    trapBars.group.visible = false;
    dropMarks.visible = false;

    addressRail.visible = true;
    retrieveRail.visible = false;
    railMat.uniforms.uFlow.value = 0;
    railMat.uniforms.uTime.value = 0;
    relayMat.uniforms.uFlow.value = 0;
    relayMat.uniforms.uTime.value = 0;

    vaultRuler.mesh.visible = false;
    retrieveStream.group.visible = false;
    prefixFrame.mesh.visible = false;
    prefixSlabs.visible = false;
    sliceCard.visible = false;
    rawFileTower.group.visible = false;
    outlineCard.visible = false;

    poseSource(0, 0, 0, 0);
    for (let b = 0; b < 3; b++) {
      bayStacks[b].grow(1);
      ledgerSeals[b].visible = false;
      ledgerSeals[b].position.y = 4.3;
    }

    canaryBars.grow(0);
    deepsweBars.grow(0);

    rig.haze(0);
    rig.cover(4, 2, -2, 24);
    camera.near = 0.2;
    camera.far = 260;
  }

  return {
    scene, camera, rig, views, rest,
    floodField, trapGroup, headGate, tailGate, loudErrors, trapBars, dropMarks,
    addressRail, retrieveRail, railMat, relayMat, vaultRuler, retrieveStream,
    prefixFrame, prefixSlabs, sliceCard, rawFileTower, outlineCard,
    bayStacks, ledgerSeals, canaryBars, deepsweBars,
    placeClue, placeCapsule, poseSource,
  };
}
