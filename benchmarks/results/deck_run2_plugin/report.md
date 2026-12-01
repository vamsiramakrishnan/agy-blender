### Claim (in one sentence)
**Straitjacket (`ctx-harness`) stops coding agents from drowning in raw tool output and losing context across harnesses by storing bytes once on local disk and passing small, verifiable, edit-resilient addresses instead.**

---

### What was built
A ~5-minute browser presentation deck in [`./site/`](file:///home/agent/project/site/index.html) (entry [`./site/index.html`](file:///home/agent/project/site/index.html), 63 self-contained files, 2.33 MB total, relative URLs only, zero external hosts or server code):

- **8 scenes, 18 beats** stepping smoothly along one continuous architectural 3D world — **The Evidence Bench** (`x = 0` to `80` across 6 stations: *01 Capture*, *02 Fates*, *03 Index*, *04 Anchor*, *05 Ledger*, *06 Receipts*, plus title & closing bookends), linked by a glowing cobalt **Address Bus Rail** and a traveling **Address Ticket** motif (`run:8956c843` → `ctx get L14238` → `sym:parse_ref` → `L6:7@07407f1c` → `checkpoint:4a91` → `verified:ed08`).
- **Concise slides + speaker's notes**: A few words per slide over the 3D stage; full spoken narration lives in `<aside data-notes>` (toggle with `N`). Every quoted figure is bound via `data-src` to [`public/facts.json`](file:///home/agent/project/public/facts.json) (copied into [`site/facts.json`](file:///home/agent/project/site/facts.json)), grounded directly in Straitjacket's checked-in evals (`field-needle-record.json`, `CODE-SEARCH.md`, `anchor-drift-2026-08-20.json`, `task-ledger-replay-2026-09-02.md`, `deepswe-2026-09-13.md`, `RESULTS.md`), including the honest caveat on small bounded canary tasks (`$0.67` native vs `$0.92` wrapped).
- **Navigation, themes, accessibility & fallbacks**:
  - Keyboard (`←`/`→`, `Space`, `T` to cycle 5 cohesive themes `paper`/`ink`/`poster`/`halftone`/`glyph`, `N` notes, `O` slide overview, `A` auto-play) and touch/tap + thumb controls on phone widths.
  - Responsive camera framing for both desktop (`1440×900`) and phone (`390×844`).
  - `prefers-reduced-motion` support and an automatic no-WebGL article fallback with 8 high-resolution WebP scene stills in [`site/stills/`](file:///home/agent/project/site/stills/intro.webp).
- Source files live in [`index.html`](file:///home/agent/project/index.html), [`PLAN.md`](file:///home/agent/project/PLAN.md), [`src/story.js`](file:///home/agent/project/src/story.js), [`src/worlds/bench.js`](file:///home/agent/project/src/worlds/bench.js), [`src/shaders.js`](file:///home/agent/project/src/shaders.js), [`src/scenes/`](file:///home/agent/project/src/scenes/intro.js), [`src/theme.css`](file:///home/agent/project/src/theme.css), [`src/theme.js`](file:///home/agent/project/src/theme.js), and [`src/props.js`](file:///home/agent/project/src/props.js). `./straitjacket/` was left completely untouched.

---

### Libraries used and what each is for
- **`three` (`0.187.0`)**: Real-time WebGL 2 stage, directional shadow rig, responsive camera choreography, instanced geometry, custom GLSL `ShaderMaterial`s (Address Bus Rail pulse shader, Code Index sweep scanner shader, Evidence Vault intake chute shader), post-processing print/grade treatments, and `GLTFLoader` for the hero 3D prop.
- **`vite` (`8.3.8`)**: Production bundler (`base: './'`) emitting the self-contained static build into [`./site/`](file:///home/agent/project/site/index.html) with relative asset URLs.
- **`@fontsource-variable/space-grotesk`**, **`@fontsource-variable/inter`**, **`@fontsource/jetbrains-mono`**: Locally bundled display, body, and monospace web fonts (no external CDN requests).

---

### 3D objects made and with what
1. **Hero Prop — `evidence_vault`** ([`src/agy3d/evidence_vault/index.js`](file:///home/agent/project/src/agy3d/evidence_vault/index.js) & [`public/agy3d/evidence_vault/`](file:///home/agent/project/public/agy3d/evidence_vault/evidence_vault.glb)):
   - Built via the **`antigravity-3d` plugin** (`open_asset_session` → `apply_scene_ir` OpenUSD stage → Blender 5.3 lookdev, LODs, UCX collision hulls, WebP atlas export via `deliver_package` → installed via `install_into_project`).
   - 45 parts (rubber feet, chamfered plinth, brushed-aluminum main chassis with recessed side panels and tie braces, corner structural ribs, top intake hopper with 5 baffle blades and brass guide rails, recessed dark-graphite ticket-dispenser bay with glowing cobalt status bar and dual brass latches, lower archival drawer with machined handle, brass lock cylinder and index-card holder, and rear ventilation louvres).
   - 4 LOD levels (`3,158 / 2,353 / 1,470 / 468` tris), 8 UCX collision hulls, `0.000` UV stretch, 1024 px WebP texture atlas (`412.9 kB` for LOD0), passing all 27 three.js validation checks (`silhouette IoU 0.9999`) and all 13 `install_into_project` checks.
2. **Stage mechanisms & architectural props** (built procedurally in Three.js via [`src/worlds/bench.js`](file:///home/agent/project/src/worlds/bench.js), [`src/shaders.js`](file:///home/agent/project/src/shaders.js), and [`src/mechanisms/`](file:///home/agent/project/src/mechanisms/lines.js)):
   - 96-unit Evidence Bench with milestone ribs and custom GLSL Address Bus Rail; traveling Address Ticket; stacked crimson residency tower (`stack`); live log/code/digest cards (`lines`); 192-tile repository field morphing down to 6 candidate files (`field`); live code insertion & content-anchor tracker (`L4:5` vs `L6:7@07407f1c`) + 1,920-lookup outcome bar; multi-harness cabinets (`Claude`, `Codex`, `Antigravity`) with collapsing transcript bridge, append-only Task Ledger rail (`streams`), and deterministic steward core; and scaled DeepSWE / Typed Recovery / Canary benchmark columns.

---

### How it was checked
- **Blender & three.js asset verification**: `render_preview` (5 orthographic/perspective views), `deliver_package` (USD validator `0 crit / 0 warn`, `blender_asset_qa` passed, three.js check `27/27 passed`, lookdev render inspected), and `install_into_project` (`13/13 checks passed`).
- **Automated headless Chromium deck verification via `check_site(target="site", sizes="desktop,phone")`**:
  - **Result**: `nothing broken, 0 things a viewer would notice`.
  - Photographed and visually inspected all **18/18 beats** on both desktop (`1440×900`) and phone (`390×844`) contact sheets (`sheet_desktop.jpg`, `sheet_phone.jpg`, `desktop_b17.jpg`, `phone_b17.jpg`, `nowebgl.jpg`).
  - **WCAG contrast**: 39/39 lines passed on desktop (lowest ratio `5.0`, threshold `4.5`) and 39/39 on phone (lowest `5.8`, threshold `4.5`).
  - **Interaction & deep linking**: verified `ArrowRight` advances `#intro-1` → `#flood-1`, URL hash `#anchor-2` opens directly on that beat, live ambient motion runs between beats, and `prefers-reduced-motion` freezes transitions (`0%` pixel delta).
  - **No-WebGL fallback**: verified clean fallback mode (`no-webgl`), 0 console errors, full article text + 8 scene stills visible.
  - **Fact & offline integrity**: all 21 `data-src` bindings matched `site/facts.json`; verified 0 external `http://`/`https://` references in `site/index.html`; verified `git -C straitjacket status` is clean.

---

### What could not be done
- **Verified native Decisions API approval & image-model PBR textures for `evidence_vault`**: Because the session ran offline / without native Decisions API access and with an image limit of `0`, `evidence_vault` was exported as an **unverified preview** (`verified: false`, judged by the uncalibrated fallback at `tier15 1.95` before manual visual inspection of the EEVEE lookdev render), and its PBR texture maps were procedurally synthesized from geometry and surface descriptions rather than generated by an image model.
- **KTX2 / meshopt GPU texture compression**: `install_into_project` skipped KTX2 compression because no native `ktx` / `gltfpack` binary or KTX2 transcoder was present in offline `node_modules` (the WebP-embedded GLBs were kept instead, keeping LOD0 at `413 kB`).