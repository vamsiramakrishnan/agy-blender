// bench.js: The Evidence Bench — one continuous architectural workshop along +x (x = 0 .. 80)
// linking all six stations of Straitjacket's Addressable Evidence path:
//   0  Capture & Vault  |  16  Evidence Fates  |  32  Code Index
//  48  Content Anchors  |  64  Task Ledger     |  80  Honest Receipts
import * as THREE from 'three';
import facts from '../../public/facts.json';
import { lines } from '../mechanisms/lines.js';
import { field } from '../mechanisms/field.js';
import { stack } from '../mechanisms/stack.js';
import { streams } from '../mechanisms/streams.js';
import { createBusShader, createScanShader, createChuteShader } from '../shaders.js';

export const FACTS = facts;
export const STATIONS = {
  flood: 0,
  needle: 16,
  find: 32,
  anchor: 48,
  handoff: 64,
  honest: 80,
};

// Detailed architectural stand-in for the Evidence Vault (used until the Blender/Scene IR GLB is installed).
function vaultStandIn(kit) {
  const g = new THREE.Group();
  const body = kit.paint('lit', { roughness: 0.55 });
  const frame = kit.paint('shade', { roughness: 0.45 });
  const dark = kit.paint('ink', { roughness: 0.7 });
  const blue = kit.glow('accent', { strength: 1.05 });

  // Heavy chamfered archive vault housing (2.2w x 2.0h x 1.6d, origin at base y=0)
  g.add(kit.block(2.15, 0.14, 1.55, frame, 0, 0.07, 0, { bevel: 0.03 }));
  g.add(kit.block(2.05, 1.72, 1.48, body, 0, 1.0, 0, { bevel: 0.06 }));
  // Top intake hopper bezel
  g.add(kit.block(1.45, 0.16, 0.96, frame, 0, 1.92, 0, { bevel: 0.03 }));
  g.add(kit.block(1.18, 0.06, 0.68, dark, 0, 1.98, 0, { bevel: 0.01 }));
  // Recessed front address-slot panel & glowing cobalt indicator strip
  g.add(kit.block(1.58, 0.52, 0.1, dark, 0, 1.18, 0.72, { bevel: 0.02 }));
  g.add(kit.block(1.36, 0.1, 0.08, blue, 0, 1.26, 0.76, { bevel: 0.02 }));
  // Lower archive drawer seams & bar handle
  g.add(kit.block(1.58, 0.54, 0.08, frame, 0, 0.5, 0.73, { bevel: 0.02 }));
  g.add(kit.block(0.84, 0.07, 0.12, dark, 0, 0.56, 0.8, { bevel: 0.02 }));
  // Corner structural ribs
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      g.add(kit.block(0.14, 1.78, 0.14, frame, sx * 0.98, 1.0, sz * 0.68, { bevel: 0.02 }));
    }
  }
  return g;
}

export async function create(kit) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.2, 420);

  // Theme-driven studio light rig + infinite architectural ground plane
  const rig = kit.rig(scene, { shadow: 2048, from: [-0.42, 0.85, 0.42], reach: 130, height: 12 });
  scene.add(rig.plain(480));

  // Shared theme paints
  const pLit = kit.paint('lit');
  const pShade = kit.paint('shade');
  const pInk = kit.paint('ink');
  const pMuted = kit.paint('muted');
  const pAccent = kit.paint('accent');
  const pAlert = kit.paint('accent-2');
  const pPaper = kit.paint('paper');
  const gAccent = kit.glow('accent', { strength: 1.05 });
  const gAlert = kit.glow('accent-2', { strength: 1.05 });

  // =========================================================================
  // ARCHITECTURAL EVIDENCE BENCH & CUSTOM GLSL ADDRESS BUS RAIL (x = -6 .. 88)
  // =========================================================================
  const BENCH_Y = 0.28;
  const pPaper2 = kit.paint('paper-2');
  const benchBase = kit.block(96, BENCH_Y, 9.2, pPaper2, 41, BENCH_Y / 2, -0.4, { bevel: 0.04 });
  const benchTrim = kit.block(96.1, 0.06, 9.3, pShade, 41, 0.04, -0.4, { bevel: 0.015 });
  const railBed = kit.block(92, 0.08, 0.52, pShade, 41, BENCH_Y + 0.03, 2.55, { bevel: 0.02 });
  scene.add(benchBase, benchTrim, railBed);

  // Custom GLSL Address Bus Strip along the front edge of the bench
  const busShader = createBusShader(kit);
  const busMesh = new THREE.Mesh(new THREE.PlaneGeometry(91.2, 0.34), busShader);
  busMesh.rotation.x = -Math.PI / 2;
  busMesh.position.set(41, BENCH_Y + 0.076, 2.55);
  scene.add(busMesh);

  // Subtle architectural milestone ribs at each station along the back edge
  const stationNames = ['01 CAPTURE', '02 FATES', '03 INDEX', '04 ANCHOR', '05 LEDGER', '06 RECEIPTS'];
  const stationXs = [0, 16, 32, 48, 64, 80];
  stationXs.forEach((sx, idx) => {
    scene.add(kit.block(0.14, 0.14, 7.6, pShade, sx - 6.8, BENCH_Y + 0.04, -0.8, { bevel: 0.02 }));
    const tag = kit.label(stationNames[idx], { height: 0.22, ground: 'shade', face: 'mono', weight: 700, pad: 0.28 });
    tag.position.set(sx, BENCH_Y + 0.24, 3.15);
    tag.rotation.x = -0.35;
    scene.add(tag);
  });

  // =========================================================================
  // MOTIF: THE TRAVELING ADDRESS TICKET (present in every scene)
  // =========================================================================
  const ticketGroup = new THREE.Group();
  const ticketBody = kit.block(1.9, 0.42, 0.22, pAccent, 0, 0.26, 0, { bevel: 0.04 });
  const ticketCap = kit.block(0.16, 0.44, 0.25, gAccent, -0.86, 0.26, 0, { bevel: 0.03 });
  ticketGroup.add(ticketBody, ticketCap);
  const ticketTexts = [
    'run:8956c843',
    'ctx get L14238',
    'sym:parse_ref',
    'L6:7@07407f1c',
    'checkpoint:4a91',
    'verified:ed08',
  ];
  const ticketLabels = ticketTexts.map((txt) => {
    const l = kit.label(txt, { height: 0.19, ink: 'paper', ground: null, face: 'mono', weight: 700, pad: 0.12 });
    l.position.set(0.08, 0.26, 0.125);
    l.visible = false;
    ticketGroup.add(l);
    return l;
  });
  ticketGroup.position.set(0, BENCH_Y + 0.08, 2.55);
  scene.add(ticketGroup);

  function setTicket(x, labelIdx, lift = 0) {
    ticketGroup.position.set(x, BENCH_Y + 0.08 + lift, 2.55);
    ticketLabels.forEach((l, i) => { l.visible = i === labelIdx; });
  }

  // =========================================================================
  // STATION 1 (x = 0): CAPTURE & FLOOD + HERO EVIDENCE VAULT
  // =========================================================================
  const s1 = new THREE.Group();
  scene.add(s1);

  // Towering 20,001-line raw log stack (residency flood across turns)
  const floodStack = stack(kit, { parts: 14, marked: 14, size: [1.65, 4.9, 1.35], gap: 0.14, axis: 'y', paint: 'shade', mark: 'accent-2' });
  floodStack.group.position.set(-2.45, BENCH_Y, -1.6);
  s1.add(floodStack.group);

  const floodTag = kit.label('RAW LOG\n302,628 TOK', { height: 0.24, ground: 'accent-2', face: 'mono', weight: 700, pad: 0.24, align: 'center' });
  floodTag.position.set(-2.45, BENCH_Y + 5.55, -1.6);
  s1.add(floodTag);

  // Hero Evidence Vault (antigravity-3d prop or stand-in)
  const vaultAnchor = new THREE.Group();
  vaultAnchor.position.set(2.45, BENCH_Y, -0.6);
  const vaultModel = await kit.prop('vault', { standIn: () => vaultStandIn(kit) });
  // Normalize installed prop so its base sits at y=0 and fits within ~2.3m width
  const vb = new THREE.Box3().setFromObject(vaultModel);
  const vs = vb.getSize(new THREE.Vector3());
  const vc = vb.getCenter(new THREE.Vector3());
  const targetMax = 2.35;
  const maxDim = Math.max(vs.x, vs.y, vs.z, 0.001);
  if (Math.abs(maxDim - targetMax) > 0.35) {
    const sc = targetMax / maxDim;
    vaultModel.scale.multiplyScalar(sc);
    vb.setFromObject(vaultModel);
    vb.getCenter(vc);
  }
  vaultModel.position.set(-vc.x, -vb.min.y, -vc.z);
  vaultAnchor.add(vaultModel);
  s1.add(vaultAnchor);

  const vaultTag = kit.label('CTX STORE\nLOCAL DISK', { height: 0.22, ground: 'accent', face: 'mono', weight: 700, pad: 0.22, align: 'center' });
  vaultTag.position.set(2.45, BENCH_Y + 2.75, -0.6);
  s1.add(vaultTag);

  // Custom GLSL Energy Curtain above the Vault intake chute
  const chuteShader = createChuteShader(kit);
  const chutePlane = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.2), chuteShader);
  chutePlane.position.set(2.45, BENCH_Y + 3.05, -0.6);
  s1.add(chutePlane);

  // Real 20,001-line integration log lines (from evals/field-needle-record.json)
  const logLines = lines(kit, {
    rows: [
      'L00001  INFO worker-29 req-00001 processed 2ms',
      'L00002  INFO worker-6  req-00002 accepted 87ms',
      'L05000  ERROR db-pool conn refused on shard 7',
      'L14237  INFO worker-14 req-14237 accepted 6ms',
      'L14238  INFO fell back to legacy gateway (circuit)',
      'L14239  INFO worker-11 req-14239 processed 4ms',
      'L19999  ERROR cache eviction storm: 4128 keys',
      'L20001  INFO worker-4  req-20001 completed 9ms',
    ],
    width: 4.5,
    rowHeight: 0.31,
    gap: 0.07,
    paint: 'lit',
    mark: 'accent-2',
  });
  logLines.group.position.set(-2.5, BENCH_Y + 3.65, 0.35);
  s1.add(logLines.group);

  const truncWarn = kit.label('TRUNCATED · L14238 LOST', { height: 0.22, ground: 'accent-2', face: 'mono', weight: 700, pad: 0.24 });
  truncWarn.position.set(-0.25, BENCH_Y + 2.15, 0.95);
  s1.add(truncWarn);

  // Compact 531-token digest plate emerging beside the Vault on Beat 3
  const digestLines = lines(kit, {
    rows: [
      '[ctx run:8956c843e556 · 531 tok]',
      'L14238 INFO fell back to legacy gateway',
      'next: ctx get run:8956c843 --lines 14230:14250',
    ],
    width: 4.3,
    rowHeight: 0.3,
    gap: 0.07,
    paint: 'lit',
    mark: 'accent',
  });
  digestLines.group.position.set(0.35, BENCH_Y + 3.45, 0.65);
  s1.add(digestLines.group);

  // =========================================================================
  // STATION 2 (x = 16): EVIDENCE FATES (302,628 vs 1,219 vs 357 vs 531)
  // =========================================================================
  const s2 = new THREE.Group();
  s2.position.set(STATIONS.needle, BENCH_Y, 0);
  scene.add(s2);

  // Giant crimson monolith: Naive raw flood (302,628 tokens)
  const rawMonolith = kit.block(1.35, 4.6, 1.15, pAlert, -2.5, 2.3, -1.0, { bevel: 0.05 });
  const rawCap = kit.label('NAIVE FLOOD\n302,628 TOK', { height: 0.23, ground: 'accent-2', face: 'mono', weight: 700, pad: 0.2, align: 'center' });
  rawCap.position.set(-2.5, 5.15, -1.0);
  s2.add(rawMonolith, rawCap);

  // Competing lossy strategies: broken hollow frames stamped DROPPED
  function droppedPedestal(x, title, tok) {
    const g = new THREE.Group();
    g.position.set(x, 0, -0.4);
    g.add(kit.block(1.35, 0.26, 1.05, pShade, 0, 0.13, 0, { bevel: 0.03 }));
    // Split/cracked crimson slab symbolizing dropped middle evidence
    g.add(kit.block(1.25, 0.55, 0.85, pAlert, 0, 0.62, 0, { bevel: 0.03 }));
    const dropTag = kit.label(`${title}\n${tok} · LOST`, { height: 0.2, ground: 'accent-2', face: 'mono', weight: 700, pad: 0.18, align: 'center' });
    dropTag.position.set(0, 1.52, 0);
    g.add(dropTag);
    return g;
  }
  const pedTrunc = droppedPedestal(-0.55, 'HEAD+TAIL', '1,219');
  const pedHeadroom = droppedPedestal(1.35, 'HEADROOM', '357');
  s2.add(pedTrunc, pedHeadroom);

  // Winner pedestal: Straitjacket ctx run (531 tokens, KEPT + ADDRESS)
  const sjGroup = new THREE.Group();
  sjGroup.position.set(3.35, 0, -0.4);
  const sjBase = kit.block(1.5, 0.28, 1.15, pShade, 0, 0.14, 0, { bevel: 0.03 });
  const sjBlock = kit.block(1.35, 1.25, 0.95, pAccent, 0, 0.92, 0, { bevel: 0.05 });
  const sjGlowBar = kit.block(1.38, 0.12, 0.98, gAccent, 0, 1.56, 0, { bevel: 0.02 });
  const sjCap = kit.label('CTX RUN · 531 TOK\nKEPT + ADDRESS', { height: 0.22, ground: 'accent', face: 'mono', weight: 700, pad: 0.22, align: 'center' });
  sjCap.position.set(0, 2.38, 0);
  sjGroup.add(sjBase, sjBlock, sjGlowBar, sjCap);
  s2.add(sjGroup);

  // Reversible retrieval tether & 21-line ctx get slice (Beat 2)
  const storeBox = kit.block(1.4, 1.35, 1.1, pLit, 3.35, 0.68, -2.55, { bevel: 0.05 });
  const storeTag = kit.label('DISK STORE\n20,001 LINES', { height: 0.19, ground: 'shade', face: 'mono', weight: 700, pad: 0.18, align: 'center' });
  storeTag.position.set(3.35, 1.72, -2.55);
  const tether = kit.block(0.12, 0.12, 1.65, gAccent, 3.35, 0.85, -1.45, { bevel: 0.02 });
  const sliceCard = lines(kit, {
    rows: [
      '$ ctx get run:8956c843 --lines 14230:14250',
      'L14238 INFO fell back to legacy gateway',
      '21 lines retrieved · 0 flood',
    ],
    width: 4.1,
    rowHeight: 0.28,
    gap: 0.06,
    paint: 'lit',
    mark: 'accent',
  });
  sliceCard.group.position.set(0.75, 4.1, -0.4);
  s2.add(storeBox, storeTag, tether, sliceCard.group);

  // =========================================================================
  // STATION 3 (x = 32): CODE INDEX RACK (868 files -> 6 candidates -> ctx def)
  // =========================================================================
  const s3 = new THREE.Group();
  s3.position.set(STATIONS.find, BENCH_Y, 0);
  scene.add(s3);

  const FILE_COUNT = 192; // 12 cols x 8 rows x 2 layers (each tile ~4.5 files of the 868-file repo)
  const repoField = field(kit, {
    count: FILE_COUNT,
    seed: 19,
    shape: new THREE.BoxGeometry(0.9, 1.15, 0.22),
    paint: 'lit',
    stagger: 0.7,
    order: 'random',
    shadow: false,
  });
  // Layout 1: 868-file repository matrix
  repoField.layout('repo', (i, p) => {
    const col = i % 12;
    const row = Math.floor(i / 12) % 8;
    const layer = Math.floor(i / 96);
    p.x = (col - 5.5) * 0.42 - 0.8;
    p.y = 0.55 + row * 0.42;
    p.z = -1.25 - layer * 0.52;
    p.size = 0.32;
  });
  // Layout 2: 6 candidate files highlighted in front, rest hidden (size 0)
  repoField.layout('hits', (i, p) => {
    if (i < 6) {
      p.x = (i - 2.5) * 0.72 - 0.8;
      p.y = 1.05;
      p.z = -0.35;
      p.size = 0.52;
    } else {
      const col = i % 12;
      const row = Math.floor(i / 12) % 8;
      p.x = (col - 5.5) * 0.42 - 0.8;
      p.y = 0.55 + row * 0.42;
      p.z = -2.2;
      p.size = 0;
    }
  });
  repoField.morph('repo', 'repo', 0);
  s3.add(repoField.mesh);

  // Highlighted blue tiles for the 6 candidates (visible as field collapses)
  const hitTiles = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const tile = kit.block(0.46, 0.62, 0.16, pAccent, (i - 2.5) * 0.72 - 0.8, 1.05, -0.32, { bevel: 0.03 });
    hitTiles.add(tile);
  }
  s3.add(hitTiles);

  // Custom GLSL Scan Plane sweeping across the 868-file matrix
  const scanShader = createScanShader(kit);
  const scanPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.8), scanShader);
  scanPlane.rotation.y = Math.PI / 2;
  scanPlane.position.set(-0.8, 2.05, -1.45);
  s3.add(scanPlane);

  const indexHeader = kit.label('868 FILES · 45 ms TRIGRAM SYNC', { height: 0.23, ground: 'shade', face: 'mono', weight: 700, pad: 0.22 });
  indexHeader.position.set(-0.8, 4.35, -1.2);
  s3.add(indexHeader);

  const candTag = kit.label('6 CANDIDATES · 1 ms', { height: 0.22, ground: 'accent', face: 'mono', weight: 700, pad: 0.2 });
  candTag.position.set(-0.8, 0.28, 0.3);
  s3.add(candTag);

  // Real ctx def output card growing cleanly above the 6 candidate files on Beat 2
  const defLines = lines(kit, {
    rows: [
      '$ ctx def repo:src/ctx/refs.py:parse_ref',
      'L42: def parse_ref(raw: str) -> ParsedRef:',
      'L43:     kind, rest = split_scheme(raw)',
      'live: repo:src/ctx/refs.py --lines 42:68@a91c',
    ],
    width: 4.8,
    rowHeight: 0.31,
    gap: 0.07,
    paint: 'lit',
    mark: 'accent',
  });
  defLines.group.position.set(-3.2, 3.65, 0.25);
  s3.add(defLines.group);

  // =========================================================================
  // STATION 4 (x = 48): CONTENT ANCHORS (live m.py shifting under edit)
  // =========================================================================
  const s4 = new THREE.Group();
  s4.position.set(STATIONS.anchor, BENCH_Y, 0);
  scene.add(s4);

  // Backing architectural desk frame
  const deskFrame = kit.block(5.1, 3.65, 0.16, pShade, -0.3, 2.2, -0.35, { bevel: 0.04 });
  const deskTitle = kit.label('repo:m.py (live worktree)', { height: 0.22, ground: 'ink', face: 'mono', weight: 700, pad: 0.2 });
  deskTitle.position.set(-0.3, 4.35, -0.25);
  s4.add(deskFrame, deskTitle);

  // The 6 original lines of m.py (shifted down by 2 rows on Beat 2)
  const mpyLines = lines(kit, {
    rows: [
      'L1: import os',
      'L2: def alpha(): return 1',
      'L3: ',
      'L4: def beta():',
      'L5:     return 2',
      'L6: # end of module',
    ],
    width: 4.5,
    rowHeight: 0.32,
    gap: 0.07,
    paint: 'lit',
    mark: 'accent',
  });
  mpyLines.group.position.set(-2.55, 3.72, -0.2);
  s4.add(mpyLines.group);

  // Two inserted import lines sliding in at the top on Beat 2
  const insertLines = lines(kit, {
    rows: [
      '+ import sys',
      '+ import json',
    ],
    width: 4.5,
    rowHeight: 0.32,
    gap: 0.07,
    paint: 'accent-2',
    mark: 'accent-2',
  });
  insertLines.group.position.set(-2.55, 3.72, -0.18);
  s4.add(insertLines.group);

  // Bare line pointer (fixed at old L4:5 height — turns crimson on Beat 2!)
  const rowPitch = mpyLines.pitch; // 0.39
  const yL45 = 3.72 - 3.5 * rowPitch - 0.16; // midpoint of rows 3 & 4
  const yL67 = yL45 - 2 * rowPitch;          // midpoint after shifting down 2 rows

  const barePtr = new THREE.Group();
  barePtr.position.set(2.35, yL45, 0.05);
  const bareBar = kit.block(0.14, 0.72, 0.18, pAlert, -0.35, 0, 0, { bevel: 0.02 });
  const bareTag = kit.label('BARE L4:5\nWRONG CODE', { height: 0.2, ground: 'accent-2', face: 'mono', weight: 700, pad: 0.18, align: 'center' });
  bareTag.position.set(0.88, 0, 0.06);
  const bareOkTag = kit.label('BARE L4:5', { height: 0.2, ground: 'shade', face: 'mono', weight: 700, pad: 0.18 });
  bareOkTag.position.set(0.65, 0, 0.06);
  barePtr.add(bareBar, bareTag, bareOkTag);
  s4.add(barePtr);

  // Content Anchor Clamp (@07407f1c) — glides from yL45 down to yL67 on Beat 3!
  const anchorPtr = new THREE.Group();
  anchorPtr.position.set(2.35, yL45, 0.2);
  const anchorBar = kit.block(0.18, 0.76, 0.22, gAccent, -0.35, 0, 0, { bevel: 0.03 });
  const anchorTag = kit.label('@07407f1c\nMOVED L6:7', { height: 0.21, ground: 'accent', face: 'mono', weight: 700, pad: 0.2, align: 'center' });
  anchorTag.position.set(0.95, 0, 0.06);
  anchorPtr.add(anchorBar, anchorTag);
  s4.add(anchorPtr);

  // Beat 4: 1,920-lookup anchor drift outcome stack (1,452+2 = 75.7% -> 9 blue slabs, 466 = 24.3% -> 3 neutral slabs, 0 wrong!)
  const driftGroup = new THREE.Group();
  driftGroup.position.set(2.9, 0, -0.2);
  const driftStack = stack(kit, { parts: 12, marked: 9, size: [1.55, 3.6, 1.05], gap: 0.12, axis: 'y', paint: 'shade', mark: 'accent' });
  const driftRelocLbl = kit.label('1,452 RELOCATED\n+ 2 VERIFIED', { height: 0.19, ground: 'accent', face: 'mono', weight: 700, pad: 0.18, align: 'center' });
  driftRelocLbl.position.set(0, 1.35, 0.65);
  const driftRefuseLbl = kit.label('466 REFUSED\n(REWRITTEN)', { height: 0.18, ground: 'shade', face: 'mono', weight: 700, pad: 0.18, align: 'center' });
  driftRefuseLbl.position.set(0, 3.25, 0.65);
  const driftZeroLbl = kit.label('0 WRONG ANSWERS', { height: 0.22, ground: 'ink', face: 'mono', weight: 700, pad: 0.2 });
  driftZeroLbl.position.set(0, 4.18, 0);
  driftGroup.add(driftStack.group, driftRelocLbl, driftRefuseLbl, driftZeroLbl);
  s4.add(driftGroup);

  // =========================================================================
  // STATION 5 (x = 64): MULTI-HARNESS TASK LEDGER & DETERMINISTIC STEWARD
  // =========================================================================
  const s5 = new THREE.Group();
  s5.position.set(STATIONS.handoff, BENCH_Y, 0);
  scene.add(s5);

  const harnessNames = ['CLAUDE', 'CODEX', 'ANTIGRAVITY'];
  const harnessXs = [-3.3, 0, 3.3];
  const shields = [];
  harnessNames.forEach((name, idx) => {
    const bx = harnessXs[idx];
    const booth = new THREE.Group();
    booth.position.set(bx, 0, -1.75);
    booth.add(kit.block(2.15, 2.25, 1.35, pLit, 0, 1.125, 0, { bevel: 0.06 }));
    booth.add(kit.block(2.22, 0.18, 1.42, pShade, 0, 2.3, 0, { bevel: 0.03 }));
    booth.add(kit.block(1.65, 0.12, 0.12, gAccent, 0, 1.85, 0.66, { bevel: 0.02 }));
    const lbl = kit.label(name, { height: 0.26, ground: 'ink', face: 'display', weight: 700, pad: 0.24 });
    lbl.position.set(0, 1.25, 0.72);
    booth.add(lbl);

    // Control shield rising on Beat 3 ("Your harness keeps its model, auth, and tools")
    const shield = kit.label('OWN MODEL\nAUTH · TOOLS', { height: 0.18, ground: 'accent', face: 'mono', weight: 700, pad: 0.2, align: 'center' });
    shield.position.set(0, 3.05, 0);
    booth.add(shield);
    shields.push(shield);
    s5.add(booth);
  });

  const moreHarnesses = kit.label('+ HERMES · OH MY PI · OPENCODE · DEEPSEEK HARNESS (ACP)', { height: 0.17, ground: 'shade', face: 'mono', weight: 600, pad: 0.2 });
  moreHarnesses.position.set(0, 0.28, -2.95);
  s5.add(moreHarnesses);

  // Chaotic crimson Transcript Bridge that drops/collapses on Beat 1
  const chatBridge = new THREE.Group();
  chatBridge.position.set(0, 1.45, -1.75);
  chatBridge.add(kit.block(6.2, 0.62, 0.42, pAlert, 0, 0, 0.1, { bevel: 0.03 }));
  const chatLbl = kit.label('FORWARDED CONVERSATION · 120K TOK', { height: 0.19, ground: 'accent-2', face: 'mono', weight: 700, pad: 0.18 });
  chatLbl.position.set(0, 0, 0.36);
  chatBridge.add(chatLbl);
  s5.add(chatBridge);

  // Shared Append-Only Task Ledger Rail in front of the booths
  const ledgerRail = kit.block(8.4, 0.46, 0.85, pShade, 0, 0.23, 0.55, { bevel: 0.04 });
  const ledgerStrip = kit.block(8.2, 0.1, 0.3, gAccent, 0, 0.48, 0.55, { bevel: 0.02 });
  const ledgerLbl = kit.label('TASK LEDGER · .ctx-session-reads/tasks/<id>.jsonl', { height: 0.19, ground: 'ink', face: 'mono', weight: 700, pad: 0.2 });
  ledgerLbl.position.set(0, 0.24, 1.02);
  s5.add(ledgerRail, ledgerStrip, ledgerLbl);

  // Three address tickets gliding across the Task Ledger rail on Beat 2
  const handoffTickets = ['run:8956c843', 'L6:7@07407f1c', 'verified:ed08'].map((txt) => {
    const g = new THREE.Group();
    g.add(kit.block(1.85, 0.36, 0.24, pAccent, 0, 0.72, 0.55, { bevel: 0.03 }));
    const l = kit.label(txt, { height: 0.17, ink: 'paper', ground: null, face: 'mono', weight: 700, pad: 0.1 });
    l.position.set(0, 0.72, 0.7);
    g.add(l);
    s5.add(g);
    return g;
  });

  // Ambient data stream along the ledger rail
  const ledgerStream = streams(kit, [
    { speed: 2.2, direction: [1, 0, 0], length: 7.8, across: [0.18, 0.12], count: 16, size: 0.075, streak: 2.8, seed: 11, paint: 'accent', at: [0, 0.62, 0.55] },
  ]);
  s5.add(ledgerStream.group);

  // Deterministic Steward monolith rising on Beat 3
  const stewardGroup = new THREE.Group();
  stewardGroup.position.set(0, 0, 1.65);
  stewardGroup.add(kit.block(2.6, 0.95, 0.65, pAccent, 0, 0.48, 0, { bevel: 0.05 }));
  const stewardLbl = kit.label('STEWARD · NO LLM\nRESUME · BUDGET · RECOVERY', { height: 0.16, ink: 'paper', ground: null, face: 'mono', weight: 700, pad: 0.12, align: 'center' });
  stewardLbl.position.set(0, 0.48, 0.35);
  stewardGroup.add(stewardLbl);
  s5.add(stewardGroup);

  // =========================================================================
  // STATION 6 (x = 80): RECEIPTS BEFORE PROMISES (DeepSWE, Ledger, Canary)
  // =========================================================================
  const s6 = new THREE.Group();
  s6.position.set(STATIONS.honest, BENCH_Y, 0);
  scene.add(s6);

  function metricBar(x, z, maxH, paintMat, topText, subText, topGround) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const col = kit.block(1.05, 1, 0.9, paintMat, 0, 0.5, 0, { bevel: 0.04 });
    const cap = kit.label(topText, { height: 0.22, ground: topGround, face: 'mono', weight: 700, pad: 0.18, align: 'center' });
    cap.position.set(0, maxH + 0.45, 0);
    const foot = kit.label(subText, { height: 0.17, ground: 'shade', face: 'mono', weight: 700, pad: 0.16, align: 'center' });
    foot.position.set(0, 0.18, 0.72);
    foot.rotation.x = -0.35;
    g.add(col, cap, foot);
    s6.add(g);
    return {
      group: g,
      set(p) {
        const h = Math.max(0.05, maxH * kit.ease(p));
        col.scale.y = h;
        col.position.y = h / 2;
        cap.position.y = h + 0.45;
        cap.visible = p > 0.35;
        g.visible = p > 0.01;
      },
    };
  }

  // Pair 1: DeepSWE 8 tasks (54 plain vs 177 wrapped)
  const barPlain = metricBar(-3.1, -0.5, (54 / 177) * 4.0, pShade, '54', 'PLAIN\nCLAUDE', 'shade');
  const barWrapped = metricBar(-1.85, -0.5, 4.0, pAccent, '177 TESTS', 'CTX WRAP\nDEEPSWE', 'accent');

  // Pair 2: Task Ledger Typed Recovery spend ($0.84 fixed vs $0.48 ledger = -43%)
  const barFixed = metricBar(-0.25, -0.5, 2.75, pAlert, '$0.84', 'FIXED\nESCALATE', 'accent-2');
  const barLedger = metricBar(1.0, -0.5, (0.48 / 0.84) * 2.75, pAccent, '$0.48 (-43%)', 'TASK\nLEDGER', 'accent');

  // Pair 3 (Beat 2 honest boundary): 3-task live canary ($0.67 native vs $0.92 wrapped)
  const barCanaryNative = metricBar(2.55, -0.5, (0.67 / 0.92) * 2.4, pLit, '$0.67', 'CANARY\nNATIVE', 'shade');
  const barCanarySj = metricBar(3.8, -0.5, 2.4, pAlert, '$0.92\nSTAY NATIVE', 'SMALL\nWRAPPED', 'accent-2');

  const honestGroupLabel = kit.label('DEEPSWE (60 TURNS)       TYPED RECOVERY', { height: 0.2, ground: 'ink', face: 'mono', weight: 700, pad: 0.2 });
  honestGroupLabel.position.set(-0.95, 4.75, -0.8);
  s6.add(honestGroupLabel);

  // =========================================================================
  // RESPONSIVE CAMERA VIEWS (fits both 16:9 desktop and 9:16 phone cleanly)
  // =========================================================================
  const a = new THREE.Vector3(), dir = new THREE.Vector3(), fwd = new THREE.Vector3();
  function captureView(view, d, near) {
    view.eye.copy(camera.position);
    fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
    view.aim.copy(camera.position).addScaledVector(fwd, d);
    view.fov = camera.fov;
    view.near = near;
    return view;
  }
  function place(view, aspect, atArr, w, h, fromArr, nxWide, nyWide, fovWide = 35, fovTall = 48, near = 0.25) {
    const wide = aspect >= 1;
    // Desktop: subject fills ~52% of frame on the side opposite the HTML text column.
    // Phone: subject fills upper ~52% of frame above the bottom HTML text block.
    const sx = wide ? 0.50 : 0.88;
    const sy = wide ? 0.74 : 0.50;
    a.set(atArr[0], atArr[1], atArr[2]);
    dir.set(fromArr[0], fromArr[1], fromArr[2]);
    const d = kit.fit(camera, aspect, w / sx, h / sy, fovWide, fovTall);
    kit.look(camera, a, dir, d, wide ? nxWide : 0, wide ? nyWide : 0.28);
    return captureView(view, d, near);
  }

  const views = {
    // Title vista: raw log tower + Evidence Vault + bench rail cleanly right of title
    intro: (v, aspect) => place(v, aspect, [0.1, 2.75, -0.3], 8.2, 6.2, [-0.26, 0.22, 0.94], 0.36, 0.06),
    // Station 1: left text -> subject cleanly right
    flood: (v, aspect) => place(v, aspect, [0.05, 2.65, -0.2], 8.2, 6.0, [-0.14, 0.16, 0.97], 0.40, 0.02),
    // Station 2: left big number -> subject cleanly right
    needle: (v, aspect) => place(v, aspect, [16.4, 2.55, -0.7], 8.8, 6.0, [-0.22, 0.22, 0.95], 0.40, 0.04),
    // Station 3: right text -> subject cleanly left
    find: (v, aspect) => place(v, aspect, [31.2, 2.35, -0.5], 7.4, 5.2, [0.16, 0.18, 0.97], -0.40, 0.02),
    // Station 4: left text -> subject cleanly right
    anchor: (v, aspect) => place(v, aspect, [48.1, 2.35, -0.2], 8.2, 5.2, [-0.14, 0.14, 0.98], 0.40, 0.02),
    anchorWide: (v, aspect) => place(v, aspect, [49.4, 2.35, -0.2], 9.4, 5.4, [-0.16, 0.15, 0.97], 0.42, 0.02),
    // Station 5: lower-left statement -> subject cleanly upper-right
    handoff: (v, aspect) => place(v, aspect, [64.0, 1.85, -0.3], 9.8, 4.6, [-0.14, 0.34, 0.93], 0.20, 0.24),
    // Station 6: right text -> subject cleanly left
    honest: (v, aspect) => place(v, aspect, [80.2, 2.4, -0.5], 9.6, 5.4, [0.20, 0.20, 0.96], -0.40, 0.03),
    // Close: bookend to intro — hero Evidence Vault, stowed flood, and full illuminated bus rail on the right
    close: (v, aspect) => place(v, aspect, [1.5, 1.5, 0.3], 6.4, 4.5, [-0.28, 0.24, 0.93], 0.40, 0.04),
  };

  // Wait for fonts used by kit.label / lines to arrive before first render
  await kit.faces();

  const world = {
    scene, camera, rig, views,
    // Shaders
    busShader, scanShader, chuteShader,
    // Motif
    setTicket,
    // Station 1
    floodStack, floodTag, vaultAnchor, vaultTag, chutePlane, logLines, truncWarn, digestLines,
    // Station 2
    rawMonolith, rawCap, pedTrunc, pedHeadroom, sjGroup, storeBox, storeTag, tether, sliceCard,
    // Station 3
    repoField, hitTiles, scanPlane, indexHeader, candTag, defLines,
    // Station 4
    mpyLines, insertLines, barePtr, bareTag, bareOkTag, anchorPtr, anchorTag, yL45, yL67, driftGroup, driftStack,
    // Station 5
    shields, chatBridge, handoffTickets, ledgerStream, stewardGroup,
    // Station 6
    barPlain, barWrapped, barFixed, barLedger, barCanaryNative, barCanarySj, honestGroupLabel,

    // Called by engine before every scene's update(s) so any beat renders identically from any order or link
    rest() {
      rig.haze(0);
      rig.cover(0, 0, 0, 22);
      busShader.uniforms.uProgress.value = 0.12;
      busShader.uniforms.uTime.value = 0;
      scanShader.uniforms.uOpacity.value = 0;
      scanShader.uniforms.uTime.value = 0;
      chuteShader.uniforms.uActive.value = 0;
      chuteShader.uniforms.uTime.value = 0;

      // Station 1 defaults
      floodStack.grow(1);
      floodStack.group.visible = true;
      floodTag.visible = true;
      logLines.rest();
      logLines.group.visible = false;
      truncWarn.visible = false;
      digestLines.rest();
      digestLines.group.visible = false;
      chutePlane.visible = false;

      // Station 2 defaults
      rawMonolith.scale.set(1, 1, 1);
      rawMonolith.position.y = 2.3;
      pedTrunc.scale.setScalar(1);
      pedHeadroom.scale.setScalar(1);
      sjGroup.scale.setScalar(1);
      tether.visible = false;
      sliceCard.rest();
      sliceCard.group.visible = false;

      // Station 3 defaults
      repoField.morph('repo', 'repo', 0);
      repoField.show(1);
      hitTiles.visible = false;
      scanPlane.visible = false;
      candTag.visible = false;
      defLines.rest();
      defLines.group.visible = false;

      // Station 4 defaults
      mpyLines.rest();
      insertLines.rest();
      insertLines.group.visible = false;
      barePtr.visible = true;
      barePtr.position.y = yL45;
      bareTag.visible = false;
      bareOkTag.visible = true;
      anchorPtr.visible = false;
      anchorPtr.position.y = yL45;
      driftGroup.visible = false;
      driftStack.grow(0);

      // Station 5 defaults
      chatBridge.visible = true;
      chatBridge.position.y = 1.45;
      chatBridge.rotation.set(0, 0, 0);
      chatBridge.scale.setScalar(1);
      handoffTickets.forEach((t, i) => {
        t.visible = false;
        t.position.set(-3.2 + i * 3.2, 0, 0);
      });
      ledgerStream.group.visible = false;
      stewardGroup.visible = false;
      shields.forEach((sh) => { sh.visible = false; });

      // Station 6 defaults
      barPlain.set(1);
      barWrapped.set(1);
      barFixed.set(1);
      barLedger.set(1);
      barCanaryNative.set(0);
      barCanarySj.set(0);
      honestGroupLabel.visible = true;

      setTicket(0, 0, 0);
    },
  };

  world.rest();
  return world;
}
