Running headless Chromium verification across all 9 scenes (desktop and phone-width viewports) and capturing screenshots to inspect the 3D scenes, typography, and interactions.Rebuilding `./site/` and running the second headless Chromium verification pass across all polished scenes and phone-width viewports.### The Talk’s Claim (One Sentence)

Straitjacket separates durable stored evidence from active context so coding agents stay bounded, retrieve exact facts by verifiable address, and hand work across harnesses through a shared task ledger without forwarding transcripts.

---

### What Was Built

A self-contained, browser-playable 3D presentation deck built into [site/index.html](file:///home/agent/project/site/index.html) (source in [src/](file:///home/agent/project/src), built via Vite with relative base `./`). Every script, stylesheet, font, and `.glb` model lives inside `./site/` and loads via relative URLs with zero external network requests.

- **Narrative Structure ([src/data/deck.js](file:///home/agent/project/src/data/deck.js)):** 9 scenes, 27 beats (~5 minutes spoken aloud, ~700 words in speaker notes), each scene advancing one claim with 1–6 words on screen, an optional receipt/citation line grounded in `./straitjacket/` docs and evals, and an evolving bottom-right **handle motif** (`raw:302,628 tok` → `ctx:531 tok · 570×` → `--lines 4:5@07407f1c` → `prefix:LOCKED` → `ledger:tasks/01.jsonl` → `ctx run -- pytest -q`):
  1. **The Flood** ([Scene01Flood.js](file:///home/agent/project/src/stage/scenes/Scene01Flood.js)) — `restraint_clasp` beside a glass context vessel flooding with 302,628 tokens across 20,001 lines, then duplicating across subsequent turns.
  2. **Evidence vs. Context** ([Scene02Vault.js](file:///home/agent/project/src/stage/scenes/Scene02Vault.js)) — `restraint_clasp` clamps the stream into `vault_cabinet` (`Drawer_4`) on disk, stamps a 531-token digest card, and links it back via a glowing `run:ba3d1020ee8f#stdout` optical tether.
  3. **The Quiet Needle** ([Scene03Needle.js](file:///home/agent/project/src/stage/scenes/Scene03Needle.js)) — GPU-instanced 20,001-line log strata canyon showing head+tail truncation shearing away the quiet `L14238` cause, contrasted with Straitjacket’s structural log-template profile collapsing noise and lifting `L14238` with its retrieval address (`570×` smaller).
  4. **Content Anchors** ([Scene04Anchors.js](file:///home/agent/project/src/stage/scenes/Scene04Anchors.js)) — Shifting source-file stone slabs showing bare line-number laser drift (`99.9%` silently wrong, `exit 0`) vs. `magnetic_tag` (`@07407f1c`) tracking moved code down a rail (`1,452` relocated, `466` refused, `0` wrong across `1,920` reads).
  5. **Find Code Without Reading Files** ([Scene05CodeGraph.js](file:///home/agent/project/src/stage/scenes/Scene05CodeGraph.js)) — 36 frosted-glass file monoliths where `ctx pack` scans candidates, `ctx def` opens one glowing `parse_ref` slice, and `ctx refs` arcs directly to call sites (`54.0%` vs `42.9%` grep recall on 14 DeepSWE tasks).
  6. **Keep the Prefix Intact** ([Scene06Prefix.js](file:///home/agent/project/src/stage/scenes/Scene06Prefix.js)) — 22-block crystalline prompt-cache wall showing mid-prefix mutation shattering downstream tokens vs. a brass-locked byte-identical prefix with bounded deterministic tail digests.
  7. **Seven Harnesses, One Ledger** ([Scene07Ledger.js](file:///home/agent/project/src/stage/scenes/Scene07Ledger.js)) — `ledger_hub` surrounded by 7 labeled harness monoliths (Claude Code, Codex, Antigravity, Hermes, Oh My Pi, OpenCode, DeepSeek), replacing tangled peer-to-peer chat cords with radial conduits and gliding `checkpoint:` capsules.
  8. **A Steward, Not a Model** ([Scene08Steward.js](file:///home/agent/project/src/stage/scenes/Scene08Steward.js)) — Close-up on the deterministic mechanical `StewardRing` escapement routing typed handbacks into four decision chutes (`RETRY_SAME`, `ESCALATE`, `REPLAN`, `HONEST_STOP`), widening to sculptural DeepSWE proof bars (`177` vs `54` held-out fail-to-pass tests on Haiku, `$5.74` vs `$5.42`).
  9. **Start With One Command** ([Scene09Start.js](file:///home/agent/project/src/stage/scenes/Scene09Start.js)) — Return to warm archival daylight aligning all four Blender instruments along a gallery rail, then framing `restraint_clasp` opening around `$ ctx run -- pytest -q`.
- **Designed Scene Cuts & Controls ([StageEngine.js](file:///home/agent/project/src/stage/StageEngine.js), [TransitionCompositor.js](file:///home/agent/project/src/stage/TransitionCompositor.js), [src/main.js](file:///home/agent/project/src/main.js)):**
  - Four custom WebGL dual-target transition shaders (`caliper`, `scanline`, `shutter`, `ledger`) run across scene boundaries.
  - Supports keyboard stepping (`ArrowRight`/`Space`/`PageDown`, `ArrowLeft`/`PageUp`, `N` for speaker notes, `A` for auto-play, `G` for scene outline, `1`–`9` direct scene jump), tap-to-step (left 28% back, right 72% forward), horizontal touch swipe, URL hash deep-links (`#s4-b3`), `prefers-reduced-motion`, portrait phone camera framing, and a WebGL fallback view.

---

### Libraries Used and For What

- **`three` (`0.187.0`):** 3D WebGL stage, PBR lighting, procedural `PMREMGenerator` studio environments ([EnvironmentStudio.js](file:///home/agent/project/src/stage/EnvironmentStudio.js)), `GLTFLoader` ([ModelLoader.js](file:///home/agent/project/src/stage/ModelLoader.js)), `InstancedMesh`, procedural `CanvasTexture` plaques, and custom GLSL shaders (liquid meniscus fill, architectural grid floor, animated optical tethers, 600-strata log canyon, and dual-target transition cuts).
- **`gsap` (`3.15.1`):** Slow, deliberate per-beat camera choreography (`pos` + `lookAt`), articulated jaw/drawer/anchor/crystal animations, and WebGL scene-cut easing.
- **`@fontsource-variable/space-grotesk`, `@fontsource-variable/inter`, `@fontsource/jetbrains-mono`:** Bundled locally into `./site/assets/` for display headlines, speaker notes, and monospace handles/commands with zero external font requests.
- **`vite` (`8.3.8`):** Build bundler configured in [vite.config.js](file:///home/agent/project/vite.config.js) with `base: './'` and `outDir: 'site'`.

---

### 3D Objects Made and With What

Four bespoke multi-material, beveled PBR hero models authored headlessly in **Blender 5.3.0** via [blender/build_models.py](file:///home/agent/project/blender/build_models.py) (`bmesh`, bevel modifiers, named animated sub-assemblies) and exported as glTF binary `.glb` files into `./site/models/`:

1. **`restraint_clasp.glb` (129 KB):** Precision-machined containment caliper with independently animated `JawLeft` and `JawRight` halves, guide rails, brushed brass collars, titanium bolts, grip flutes, vermilion inner liners, and cobalt status bars.
2. **`vault_cabinet.glb` (283 KB):** Monolithic 12-drawer archival specimen cabinet with recessed wall geometry, brass crown/base trim, frosted window strips, and individually addressable drawers (`Drawer_0`–`Drawer_11`, animated `Drawer_4`).
3. **`magnetic_tag.glb` (68 KB):** Keyed content-anchor prism (`@07407f1c`) with 6 asymmetric machined dovetail key-teeth, brass rail carriage shoe, recessed hash plates, and a dynamically recolored luminous `StatusRing`.
4. **`ledger_hub.glb` (423 KB):** Cylindrical 6-layer append-only JSONL relay core (`LedgerCore`), 7 radial harness docking ports (`Dock_0`–`Dock_6`), and an independently animated outer 28-tooth brass `StewardRing` escapement with 4 decision gate paddles.

All supporting architectural environments (context vessel, instanced log ribbons, 600-strata log canyon, shifting stone code slabs, 36 frosted-glass file monoliths, 22-block prompt-cache crystal wall, 7 harness beacons, Steward decision chutes, and DeepSWE proof monoliths) were constructed procedurally in Three.js with custom GLSL shaders.

---

### How It Was Checked

- Built `./site/` cleanly with `npm run build` and confirmed [site/index.html](file:///home/agent/project/site/index.html) references only relative URLs (`./assets/...`, `./models/...`).
- Verified `./straitjacket/` was completely unmodified (`find straitjacket -newer package.json` returned empty).
- Served `./site/` locally under nested subpaths (`/nested/talk/` and `/sub/deck/`) to confirm relative-base portability, then drove `$CHROMIUM_BIN --headless=new --no-sandbox` via Chrome DevTools Protocol across two QA passes:
  - Confirmed **0 console errors**, **0 uncaught exceptions**, **0 failed requests**, and **0 external host requests**.
  - Tested keyboard navigation (`ArrowRight`, `ArrowLeft`, `N` notes toggle), mobile tap-to-advance, URL hash deep-linking (`#s4-b3`), and responsive viewports on both desktop (`1440×900`) and phone (`390×844`, `deviceScaleFactor: 2`).
  - Visually inspected 32 rendered screenshots across all 9 scenes and mobile views, fixing every visual defect found in pass 1 (instant light/dark theme text switch, opaque liquid meniscus fill inside non-depth-writing glass in Scene 1, Scene 2 digest card framing, Scene 3 dropped-middle indicator and needle plaque framing, Scene 4/6/7/8/9 desktop + portrait pullback, top-anchored tap hint, and speaker-notes clearance).

---

### What Could Not Be Done

- **Real GPU hardware / physical mobile device testing:** Verification ran in headless Chromium using SwiftShader software WebGL (`--use-angle=swiftshader`) at emulated desktop (`1440×900`) and phone (`390×844`) viewports rather than on a physical touchscreen phone or hardware GPU, so real-device frame timing and hardware touch feel could not be measured directly.
- **Audio / voice narration:** No synthesized audio or voiceover track was bundled; the spoken track is provided in the toggleable speaker notes drawer (`N`).