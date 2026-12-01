/**
 * Complete 9-scene, 27-beat narrative deck for Straitjacket.
 * ~5 minutes spoken aloud (~700 words total in speaker notes).
 * Every metric and handle syntax is grounded directly in ./straitjacket/.
 */

export const SCENES = [
  {
    index: 0,
    slug: 'the-flood',
    name: 'The Flood',
    theme: 'light',
    cut: 'caliper',
    summaryHandle: 'raw:302,628 tok',
  },
  {
    index: 1,
    slug: 'evidence-vs-context',
    name: 'Evidence vs. Context',
    theme: 'dark',
    cut: 'caliper',
    summaryHandle: 'run:ba3d1020#stdout',
  },
  {
    index: 2,
    slug: 'the-quiet-needle',
    name: 'The Quiet Needle',
    theme: 'dark',
    cut: 'scanline',
    summaryHandle: '570× · L14238',
  },
  {
    index: 3,
    slug: 'content-anchors',
    name: 'Content Anchors',
    theme: 'light',
    cut: 'shutter',
    summaryHandle: '--lines 4:5@07407f1c',
  },
  {
    index: 4,
    slug: 'symbol-navigation',
    name: 'Find Code Without Reading Files',
    theme: 'light',
    cut: 'scanline',
    summaryHandle: 'def:parse_ref',
  },
  {
    index: 5,
    slug: 'prefix-discipline',
    name: 'Keep the Prefix Intact',
    theme: 'dark',
    cut: 'caliper',
    summaryHandle: 'prefix:LOCKED',
  },
  {
    index: 6,
    slug: 'the-task-ledger',
    name: 'Seven Harnesses, One Ledger',
    theme: 'dark',
    cut: 'ledger',
    summaryHandle: 'tasks/01.jsonl · 7 hosts',
  },
  {
    index: 7,
    slug: 'deterministic-steward',
    name: 'A Steward, Not a Model',
    theme: 'dark',
    cut: 'shutter',
    summaryHandle: '177 vs 54 f2p',
  },
  {
    index: 8,
    slug: 'one-command',
    name: 'Start With One Command',
    theme: 'light',
    cut: 'caliper',
    summaryHandle: 'ctx run -- pytest -q',
  },
];

export const BEATS = [
  // ── SCENE 1: THE FLOOD ─────────────────────────────────────────────
  {
    id: '1.1',
    sceneIndex: 0,
    beatInScene: 0,
    kicker: 'OPEN-SOURCE SIDECAR FOR CODING AGENTS',
    title: 'Straitjacket',
    sub: 'Evidence containment and handoffs for coding harnesses',
    handleTag: 'ctx-harness v0.5.0',
    tagState: 'neutral',
    placement: 'bottom-left',
    notes:
      'Straitjacket is an open-source sidecar for coding agents. It does not replace your harness, your model, or your permissions—it keeps raw evidence from drowning the conversation.',
  },
  {
    id: '1.2',
    sceneIndex: 0,
    beatInScene: 1,
    kicker: 'THE PROBLEM',
    title: 'One failing test.',
    sub: '20,001 lines · 302,628 tokens before the first edit',
    handleTag: 'raw:302,628 tok',
    tagState: 'alert',
    placement: 'top-left',
    notes:
      'Watch what happens when an agent runs a noisy integration suite. One command dumps twenty thousand lines—over three hundred thousand tokens—straight into the prompt before a single edit happens.',
  },
  {
    id: '1.3',
    sceneIndex: 0,
    beatInScene: 2,
    kicker: 'THE COMPOUNDING COST',
    title: 'Paid on every turn.',
    sub: 'Raw output stays resident across every later model call',
    handleTag: 'raw:302,628 tok × N turns',
    tagState: 'alert',
    placement: 'bottom-left',
    notes:
      'Worst of all, that flood does not happen once. Every subsequent turn drags those same three hundred thousand tokens back through the window—crowding out signal and inflating every call.',
  },

  // ── SCENE 2: EVIDENCE VS. CONTEXT ──────────────────────────────────
  {
    id: '2.1',
    sceneIndex: 1,
    beatInScene: 0,
    kicker: 'THE CENTRAL DISTINCTION',
    title: 'Separate evidence from context.',
    sub: 'Complete evidence lives on disk · bounded views enter the prompt',
    handleTag: 'store:local · plaintext',
    tagState: 'neutral',
    placement: 'top-left',
    notes:
      'Straitjacket rests on one architectural split: complete evidence is not active context. Full command streams belong in a local artifact store on disk, not inside the live transcript.',
  },
  {
    id: '2.2',
    sceneIndex: 1,
    beatInScene: 1,
    kicker: 'CAPTURE ONCE',
    title: 'Store once. Show a digest.',
    sub: '302,628 tokens captured → 531-token deterministic digest',
    handleTag: 'ctx:531 tok · 570×',
    tagState: 'bounded',
    placement: 'bottom-left',
    notes:
      'Run the test through ctx. The clasp diverts all twenty thousand lines into the local vault and hands the model one deterministic 531-token digest: what failed, what was omitted, and where it lives.',
  },
  {
    id: '2.3',
    sceneIndex: 1,
    beatInScene: 2,
    kicker: 'REVERSIBLE OMISSION',
    title: 'Every omission keeps an address.',
    sub: 'ctx get run:ba3d1020ee8f#stdout --lines 1280:1300',
    handleTag: 'run:ba3d1020ee8f#stdout',
    tagState: 'bounded',
    placement: 'bottom-left',
    notes:
      'Nothing is thrown away. Every digest carries an immutable handle back to the vault. When the agent needs twenty lines of a traceback, it fetches exactly those twenty lines on demand.',
  },

  // ── SCENE 3: THE QUIET NEEDLE ──────────────────────────────────────
  {
    id: '3.1',
    sceneIndex: 2,
    beatInScene: 0,
    kicker: 'WHY SIMPLE FILTERS FAIL',
    title: 'Compression is a trap.',
    sub: '20,001-line log · 2 loud ERRORs · 1 quiet cause at L14238',
    handleTag: 'eval:field-needle · L14238',
    tagState: 'neutral',
    placement: 'top-left',
    notes:
      'Take a real benchmark fixture: twenty thousand lines with two loud error spikes, and one quiet info line at line 14,238—the circuit breaker fallback that actually caused the failure.',
  },
  {
    id: '3.2',
    sceneIndex: 2,
    beatInScene: 1,
    kicker: 'LOSSY SHORTCUTS',
    title: 'Truncate, and lose the cause.',
    sub: 'Head+tail (1,219 tok), grep hooks, and headroom all drop L14238',
    handleTag: 'L14238: DROPPED · no address',
    tagState: 'alert',
    placement: 'bottom-left',
    notes:
      'Every naive shortcut destroys that needle. Head-and-tail truncation cuts the middle out. Error-only filters ignore info lines. The shorter they compress, the more surely they erase the root cause.',
  },
  {
    id: '3.3',
    sceneIndex: 2,
    beatInScene: 2,
    kicker: 'STRUCTURAL PROFILES',
    title: '570× smaller. Needle intact.',
    sub: '531 tok · L14238 preserved · retrieval address emitted',
    handleTag: '531 tok · L14238 SURVIVED',
    tagState: 'locked',
    placement: 'bottom-left',
    notes:
      'Straitjacket uses structural log-template profiles instead of blind slicing. Nineteen thousand repetitive lines fold into a compact census—lifting the rare line 14,238 straight into view with a retrieval address.',
  },

  // ── SCENE 4: CONTENT ANCHORS ───────────────────────────────────────
  {
    id: '4.1',
    sceneIndex: 3,
    beatInScene: 0,
    kicker: 'THE MUTABLE FILE PROBLEM',
    title: 'Line numbers rot.',
    sub: 'repo:m.py --lines 4:5 names a position, not an identity',
    handleTag: 'repo:m.py --lines 4:5',
    tagState: 'neutral',
    placement: 'top-left',
    notes:
      'Captured logs are frozen, so their handles never move. Live source files are different: the agent is editing them right now, and a bare line number is only a position, never an identity.',
  },
  {
    id: '4.2',
    sceneIndex: 3,
    beatInScene: 1,
    kicker: 'SILENT DRIFT',
    title: '99.9% silently wrong.',
    sub: '1,918 of 1,920 unanchored lookups drifted · exit 0 · no warning',
    handleTag: 'drift:1,918/1,920 · exit 0',
    tagState: 'alert',
    placement: 'bottom-left',
    notes:
      'Insert three imports at the top of a file, and lines four to five now point at different code. Across 1,920 shifting edits in our benchmark, unanchored addresses returned wrong code 99.9 percent of the time—silently.',
  },
  {
    id: '4.3',
    sceneIndex: 3,
    beatInScene: 2,
    kicker: 'VERIFY · RELOCATE · REFUSE',
    title: 'Zero wrong answers.',
    sub: '1,452 relocated · 2 verified · 466 refused · 0 wrong across 1,920 reads',
    handleTag: '--lines 4:5@07407f1c',
    tagState: 'anchor',
    placement: 'bottom-left',
    notes:
      'Straitjacket rides an eight-hex content hash inside the selector. If the code moved, the anchor follows it—1,452 times. If it was rewritten, it refuses honestly. Across 1,920 reads: zero wrong answers.',
  },

  // ── SCENE 5: FIND CODE WITHOUT READING FILES ───────────────────────
  {
    id: '5.1',
    sceneIndex: 4,
    beatInScene: 0,
    kicker: 'TARGETED NAVIGATION',
    title: 'Stop reading whole files.',
    sub: 'ctx pack · ctx def · ctx refs · bounded source ranges',
    handleTag: 'repo:src/ctx/*.py',
    tagState: 'neutral',
    placement: 'top-left',
    notes:
      'The same discipline applies to exploring a codebase. Agents waste turns dumping entire multi-hundred-line files into context just to inspect one function or trace its callers.',
  },
  {
    id: '5.2',
    sceneIndex: 4,
    beatInScene: 1,
    kicker: 'SYMBOL PRECISION',
    title: 'Jump straight to the symbol.',
    sub: 'ctx def repo:src/ctx/refs.py:parse_ref',
    handleTag: 'def:parse_ref · L42:68',
    tagState: 'anchor',
    placement: 'bottom-left',
    notes:
      'Starting from a bug report, ctx pack ranks likely files with reasons. Once you know a symbol, ctx def opens just its definition slice—and explicitly labels whether SCIP or text fallback answered.',
  },
  {
    id: '5.3',
    sceneIndex: 4,
    beatInScene: 2,
    kicker: 'MEASURED RECALL',
    title: '54% recall in top eight.',
    sub: '14 DeepSWE tasks · ctx pack 54.0% vs grep count 42.9%',
    handleTag: 'pack:54.0% · grep:42.9%',
    tagState: 'locked',
    placement: 'bottom-left',
    notes:
      'Follow callers across the repo with ctx refs without reading surrounding noise. On fourteen DeepSWE tasks, ctx pack’s top eight files averaged 54 percent recall versus 42.9 percent for grep count.',
  },

  // ── SCENE 6: KEEP THE PREFIX INTACT ────────────────────────────────
  {
    id: '6.1',
    sceneIndex: 5,
    beatInScene: 0,
    kicker: 'PROMPT CACHE ECONOMICS',
    title: 'Caches hate surprises.',
    sub: 'Providers reuse matching prompt prefixes from byte zero',
    handleTag: 'cache:prefix-match',
    tagState: 'bounded',
    placement: 'top-left',
    notes:
      'Modern model pricing turns on prompt caching. As long as the beginning of a request matches the previous turn byte for byte, the provider reuses the cached prefix at a fraction of the cost.',
  },
  {
    id: '6.2',
    sceneIndex: 5,
    beatInScene: 1,
    kicker: 'INVALIDATION SHOCKWAVE',
    title: 'Rewrite the past, pay again.',
    sub: 'Mutating an earlier block breaks every token downstream',
    handleTag: 'prefix:INVALIDATED',
    tagState: 'alert',
    placement: 'bottom-left',
    notes:
      'Mutate an earlier tool output—or let non-deterministic summaries drift in the middle of the transcript—and the cache shatters from that byte forward. Every downstream token gets billed fresh.',
  },
  {
    id: '6.3',
    sceneIndex: 5,
    beatInScene: 2,
    kicker: 'DETERMINISTIC TAIL',
    title: 'Stable prefix. Bounded tail.',
    sub: 'Same evidence + same policy → identical bytes · ctx compress --cache-prefix',
    handleTag: 'prefix:LOCKED · deterministic',
    tagState: 'locked',
    placement: 'bottom-left',
    notes:
      'Straitjacket bounds new results before they enter the transcript and appends follow-up reads strictly to the tail. Same inputs render identical bytes—keeping the shared prompt prefix frozen and cheap.',
  },

  // ── SCENE 7: SEVEN HARNESSES, ONE LEDGER ───────────────────────────
  {
    id: '7.1',
    sceneIndex: 6,
    beatInScene: 0,
    kicker: 'CROSS-HARNESS COLLABORATION',
    title: "Don't forward conversations.",
    sub: 'Claude Code · Codex · Antigravity · Hermes · OMP · OpenCode · DSH',
    handleTag: 'acp:7 harnesses',
    tagState: 'alert',
    placement: 'top-left',
    notes:
      'Real work often spans multiple agents and models: one to explore, another to edit, a cheaper one to verify. Forwarding whole chat histories between seven different harnesses turns messy fast.',
  },
  {
    id: '7.2',
    sceneIndex: 6,
    beatInScene: 1,
    kicker: 'ONE APPEND-ONLY TRUTH',
    title: 'Harnesses talk to the ledger.',
    sub: 'tasks/<id>.jsonl · task · claim · handback · steward · verdict · inbox',
    handleTag: 'ledger:tasks/01.jsonl',
    tagState: 'ledger',
    placement: 'bottom-left',
    notes:
      'Straitjacket’s rule is simple: harnesses never talk directly to each other. They read and append six typed rows to one local JSONL task ledger. If a process dies, resuming is just replay.',
  },
  {
    id: '7.3',
    sceneIndex: 6,
    beatInScene: 2,
    kicker: 'CHECKPOINT HANDOFFS',
    title: 'Hand off evidence, not chat.',
    sub: 'ctx orchestrate · ACP over stdio · MCP bounded tools',
    handleTag: 'checkpoint:4a9f → codex',
    tagState: 'ledger',
    placement: 'bottom-left',
    notes:
      'Over Agent Client Protocol, Straitjacket launches fresh workers, checks exact model IDs, and hands them compact checkpoint addresses—failing tests, anchored spans, verified patches—never raw transcripts.',
  },

  // ── SCENE 8: A STEWARD, NOT A MODEL ────────────────────────────────
  {
    id: '8.1',
    sceneIndex: 7,
    beatInScene: 0,
    kicker: 'TYPED HANDBACKS',
    title: 'Recovery without guessing.',
    sub: 'done · failed · blocked · over_budget · over_turns · low_confidence',
    handleTag: 'steward:pure-function',
    tagState: 'ledger',
    placement: 'top-left',
    notes:
      'When a worker stops, it writes a typed handback to the ledger. What reads it is the Steward—not another LLM improvising recovery, but deterministic pure functions over ledger state.',
  },
  {
    id: '8.2',
    sceneIndex: 7,
    beatInScene: 1,
    kicker: 'LAWFUL POLICY',
    title: 'Every decision leaves a receipt.',
    sub: 'retry · escalate · replan · honest stop · refuses unpayable claims',
    handleTag: 'decision:logged-before-act',
    tagState: 'bounded',
    placement: 'bottom-left',
    notes:
      'The Steward only offers actions that actually exist—checking installed tiers and remaining budget—and writes its decision to the ledger before acting. It never starts work the budget cannot pay for.',
  },
  {
    id: '8.3',
    sceneIndex: 7,
    beatInScene: 2,
    kicker: 'MEASURED HONESTY',
    title: '177 tests passed vs 54.',
    sub: 'DeepSWE · 8 Python tasks · Haiku · 60-turn cap · $5.74 vs $5.42',
    handleTag: 'f2p:177 vs 54 · $5.74 vs $5.42',
    tagState: 'locked',
    placement: 'top-left',
    notes:
      'Every mechanism earns its keep on measured receipts. On eight DeepSWE tasks with Haiku under a 60-turn cap, neither arm solved a full task—but Straitjacket passed 177 held-out tests versus 54, at $5.74 versus $5.42.',
  },

  // ── SCENE 9: START WITH ONE COMMAND ────────────────────────────────
  {
    id: '9.1',
    sceneIndex: 8,
    beatInScene: 0,
    kicker: 'SIDECAR ARCHITECTURE',
    title: 'Your harness stays in charge.',
    sub: 'No daemon · local plaintext store · Apache-2.0 · Python 3.11+',
    handleTag: 'sidecar · zero-daemon',
    tagState: 'neutral',
    placement: 'top-left',
    notes:
      'No server to babysit, no vendor lock-in. Your coding harness still runs the model, authenticates you, and guards tool permissions. Straitjacket simply sits beside it and keeps evidence verifiable.',
  },
  {
    id: '9.2',
    sceneIndex: 8,
    beatInScene: 1,
    kicker: 'TWO MINUTES TO TRY',
    title: 'Try it on a failing test.',
    sub: "python -m pip install 'ctx-harness==0.5.0'",
    handleTag: 'pip install ctx-harness',
    tagState: 'bounded',
    placement: 'top-left',
    notes:
      'You do not need to adopt orchestration on day one. Install ctx-harness, wrap one noisy pytest run in your own repository, and watch a wall of output turn into a crisp, addressable receipt.',
  },
  {
    id: '9.3',
    sceneIndex: 8,
    beatInScene: 2,
    kicker: 'STRAITJACKET · CTX-HARNESS V0.5.0',
    title: 'Start with one command.',
    sub: 'Store evidence once · keep context small · cite everything',
    handleTag: 'ctx run -- pytest -q',
    tagState: 'locked',
    placement: 'top-center',
    notes:
      'Run ctx run dash-dash pytest dash-q. Keep the evidence on disk, keep the context sharp, and let every agent cite what it actually saw. Thank you.',
  },
];
