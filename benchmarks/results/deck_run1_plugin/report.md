### The Talk's Claim
Straitjacket (`ctx-harness` v0.5.0) solves context rot by separating evidence from prompts: raw command output stays in a local content-addressed vault while only a compact, reversible digest and handle enter the prompt—keeping coding agents bounded without silently losing quiet clues or breaking prompt prefix caches.

---

### What Was Built
An interactive, ~5-minute developer slide deck built into [`./site/`](file:///home/agent/project/site/index.html) (entry point [`site/index.html`](file:///home/agent/project/site/index.html)), self-contained with relative URLs and zero external hosts, leaving `./straitjacket` untouched:

- **Argument & Story Structure ([`beat-sheet.md`](file:///home/agent/project/beat-sheet.md), [`index.html`](file:///home/agent/project/index.html))**: 8 scenes and 23 beats following one causal chain—from the 20,001-line / 302,628-token flood (`flood`), through the compression trap and quiet `INFO` line at `L14,238` (`trap`), separating evidence into a local vault with a 531-token digest and `run:8956c843e556` handle (`separate`), bounded 21-line retrieval, frozen prefix cache, and `ctx def` symbol outlines (`retrieve`), content-hash anchors against post-edit drift (`anchors`: 1,452 relocated, 466 refused, 0 wrong vs. 99.9% silent failure), cross-harness ACP relay and task ledger across 7 harnesses (`handoff`), honest whole-task cost/progress receipts (`measure`: Canary `$0.67 -> $0.92` caveat and DeepSWE `177 vs 54` / `367 vs 294`), to a return to the cleared opening desk (`start`).
- **One Continuous Architectural 3D World ([`src/worlds/desk.js`](file:///home/agent/project/src/worlds/desk.js), [`src/scenes/`](file:///home/agent/project/src/scenes/flood.js))**: Five connected zones (*Prompt Desk*, *Artifact Vault*, *Mutable Source Stack*, *Cross-Harness Relay Track*, and *Receipt Stage*) set on an architectural drafting floor with custom GLSL shaders:
  - A distance-faded derivative drafting-grid floor shader (`createDraftingGrid`) with a central axis rule.
  - Animated pulse conduit shaders (`createConduitMaterial`) driving the Vault Address Rail, Retrieval Rail, and overhead Relay Rail.
  - Instanced 960-slab log field (`field`), articulated bar comparisons (`bars`), rulers (`ruler`), prefix cache lock (`frame`), packet streams (`streams`), and isolated worker transcript stacks (`stack`).
  - A recurring amber clue motif (`L14,238`) that persists across scenes.
- **Addressable Evidence Visual System ([`src/theme.css`](file:///home/agent/project/src/theme.css), [`src/theme.js`](file:///home/agent/project/src/theme.js), [`src/style.css`](file:///home/agent/project/src/style.css))**: Defaults to the warm archival `paper` theme tuned to Straitjacket's exact `VISUAL-DESIGN.md` semantic palette (blue = bounded/addressed, amber = identity/receipt/quiet clue, neutral = storage/structure), with a live `Theme` toggle (including matching `ink` dark palette), live telemetry corner readout (`#readout`), keyboard (`←`/ `→` / `Space` / `n` notes / `o` overview) and tap navigation, auto-play, responsive phone portrait layout, `prefers-reduced-motion` support, and a full illustrated no-WebGL article fallback backed by 8 local WebP scene stills ([`site/stills/`](file:///home/agent/project/site/stills/flood.webp)) and verified data bindings ([`site/facts.json`](file:///home/agent/project/site/facts.json)).

---

### Libraries Used and For What
All dependencies come strictly from the pre-installed `./node_modules` and are bundled into `./site/assets/`:
- **`three` (`0.187.0`)**: Real-time WebGL 2 stage, directional shadow-mapped architectural lighting, custom GLSL `ShaderMaterial`s, `InstancedMesh` log flood, smooth camera transitions, and `THREE.LOD` / `GLTFLoader` prop rendering.
- **`vite` (`8.3.8`)**: Production bundler configured with relative asset paths (`base: './'`) so `./site/` runs cleanly from any path with no server code.
- **`@fontsource-variable/space-grotesk`**, **`@fontsource-variable/inter`**, **`@fontsource/jetbrains-mono`**: Self-hosted variable display, body, and monospace fonts bundled directly into `./site/assets/` (no external font requests).

---

### 3D Objects Made and With What
- **Bespoke Hero Prop — `evidence_capsule` (built with `antigravity-3d` / Blender 5.3 via Scene IR, installed via `install_into_project`)**:
  - Authored in OpenUSD via `apply_scene_ir` (`evidence_capsule-5efdb8`, 44 nodes, 0 detached parts, 1 draw call): matte ivory bevelled cartridge body with recessed side panels, dark anodized chassis base with rubber feet and side bumpers, cobalt blue clamping collar with side ears, twin top rail rollers on corner posts, 6 top ventilation slats with hex bolts, twin machined side grip handles, front latch plate with lever, rear hinge barrel, 3 front index pips, and front/back recessed amber brass receipt plates.
  - Exported via `deliver_package` for `web_three` with 3 LOD levels (`2,988 / 2,145 / 1,190` triangles), 8 UCX collision hulls, `0.000` UV stretch, `1024×1024` WebP texture atlas (`evidence_capsule.glb` 496 KB; 25/25 three.js checks passed, silhouette IoU `0.9996`).
  - Installed into [`src/agy3d/evidence_capsule/index.js`](file:///home/agent/project/src/agy3d/evidence_capsule/index.js) and [`public/agy3d/evidence_capsule/`](file:///home/agent/project/public/agy3d/evidence_capsule/evidence_capsule.glb) (13/13 install checks passed) and wired via [`src/props.js`](file:///home/agent/project/src/props.js) to represent the compact addressable evidence handle across Scenes 3 (`separate`), 4 (`retrieve`), 6 (`handoff`), and 8 (`start`).
- **Procedural Architectural Stage & Mechanisms (three.js)**: Built directly in [`src/worlds/desk.js`](file:///home/agent/project/src/worlds/desk.js) and [`src/mechanisms/`](file:///home/agent/project/src/mechanisms/field.js) for the Prompt Desk, 5-shelf Artifact Vault, Mutable Source Stack + content-hash anchor clamp + refusal gate, 3 Cross-Harness Relay Bays + Task Ledger seals, calibrated Receipt Stage bench, and GLSL drafting floor and pulse rails.

---

### How It Was Checked
- **Production Build & Offline Audit**: Built with `npx vite build --outDir site`; verified all generated assets reside inside `./site/` with relative URLs, zero `http://`/`https://` references in HTML/CSS, and `./straitjacket` untouched.
- **Automated Headless Browser Verification (`check_site` on `site`, desktop `1440×900` + phone `390×844`)**:
  - **Result**: **Nothing broken, 0 viewer notices.**
  - **All 23 beats photographed & visually inspected** on both [`sheet_desktop.jpg`](file:///home/agent/project/agy3d_site_check/site/sheet_desktop.jpg) and [`sheet_phone.jpg`](file:///home/agent/project/agy3d_site_check/site/sheet_phone.jpg) after comparing `paper` vs. `ink` themes and fixing screen-plane camera framing (`view.aim` offset) and zone separation.
  - **WCAG Contrast**: 40/40 lines passed on desktop (lowest ratio **6.2:1**, bar 4.5) and 40/40 lines passed on phone (lowest ratio **6.4:1**, bar 4.5).
  - **Performance & Footprint**: Ready in 4.2 s (desktop); heaviest frame 142 draw calls and 24,536 triangles (`#retrieve-3`); 1.8 MB total download across 26 files (including all 8 WebP fallback stills and `evidence_capsule` GLBs).
  - **Interaction & Accessibility**: Right-arrow navigation (`#flood-1 -> #flood-2`) verified; deep linking (`#retrieve-3`) verified; `prefers-reduced-motion` settles immediately with 0% frame drift; no-WebGL mode degrades cleanly to the full illustrated article (`window.__story.mode === 'no-webgl'`, 23/23 beats + 8 WebP stills verified in [`nowebgl.jpg`](file:///home/agent/project/agy3d_site_check/site/nowebgl.jpg)); **21/21 `data-src` factual claims** verified against [`site/facts.json`](file:///home/agent/project/site/facts.json).

---

### What Could Not Be Done
- **Verified Native Decisions API Export & Image-Model Textures for `evidence_capsule`**: Because this machine is offline and has no access to the Decisions API or image generation (`image_limit = 0`), `evidence_capsule` was delivered as an **UNVERIFIED preview** (`verified: false`, reviewed by the uncalibrated generative fallback at `tier15 = 2.17`) with procedural geometry-driven PBR surfaces generated from the stage geometry rather than image-model albedo synthesis. Its lit lookdev render ([`lookdev_eevee_459cbab24a7245a6b1dcde06412c6b1e.png`](file:///home/agent/project/agy3d_assets/evidence_capsule-5efdb8/artifacts/lookdev_eevee_459cbab24a7245a6b1dcde06412c6b1e.png)) and in-scene desktop/phone renders were inspected directly, and all USD, Blender QA, web_three, and three.js install checks passed.
- **KTX2 Texture Transcoding**: Because the project does not include a KTX2 transcoder package in `./node_modules` (and nothing can be installed offline), `install_into_project` shipped the smaller native WebP-backed GLBs (`496 KB` LOD0) rather than KTX2-transcoded textures.