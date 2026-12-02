# Deck run 1, with the plugin (2026-11-28)

Antigravity on `gemini-4-neon` with the `antigravity-3d` plugin attached, given `task.md`: make the talk about
Straitjacket as a deck that plays in the browser, with slides that are not boring. The plugin was the tree at commit
`9149790`. The round's report is `../../ROUND_NINE.md`.

| | |
|---|---|
| status | finished |
| wall time | 2,709 s |
| model calls / tool calls | 67 / 140 |
| tokens | 10,019,714 (input 9,636,476, of it cached 4,661,822; output 81,961; thinking 37,847) |
| the deck | 8 scenes, 23 beats, one world, the `paper` theme tuned to Straitjacket's palette |
| objects built with the plugin | 1 (`evidence_capsule`, delivered as an unverified preview) |

## Files

- `task.md`: the request as the agent got it. `report.md`: the agent's own report. `beat-sheet.md` is in `site_src/`.
- `run.json`, `record.json`, `events.jsonl`: the harness's record of the run (every tool call and its answer).
- `site_src/`: every file the agent made or changed (the built site is not kept).
- `site_check.txt`: the harness's own run of `check_site` on the built deck.

## What the harness's check says, and what that means

"21 things broken", all of one kind: `data-src="facts.json#/..."` and "there is no facts.json in the sources". The
deck keeps its numbers in a `facts.json` that ships with the site, as the starter's example does, and the harness
gave the check the project's folder as the place to look. The agent's own run of the check, which looked in the site
folder, verified all 21. Checked by hand against Straitjacket's files, the numbers are right (302,628 and 531 tokens
in `evals/field-needle-record.json`; 1,452, 466 and 1,918 of 1,920 in `evals/anchor-drift-2026-08-20.json`; 177
against 54 and 367 against 294 in `evals/agentbench/deepswe-2026-09-13.md`). The check now looks in the site folder
too and says so (this round).

## What the transcript shows

- Minute 2: the argument and the beat sheet, before any code. Minute 4: the starter read and copied. Minute 10: all
  eight scenes written, the first build and the first check.
- Minutes 15.6 to 28.1: one prop. The tools took about three minutes of it (`deliver_package` 150 s, most of it a
  review by a model; `install_into_project` 22 s; three `apply_scene_ir` and one `render_preview` under 10 s
  together). The other nine were the model's: reading the modelling skill and four tool schemas, writing 62 Scene IR
  operations, looking at the renders.
- Minutes 10 to 15 and 28 to 43: seven runs of `check_site` (about 40 s each) and some twenty edits. The first check
  named 14 things a viewer would notice, nearly all of them a line hard to read over the picture; the fifth named
  none. The edits' own descriptions are about clearing the words: "guaranteed quiet text regions", "so nothing
  enters the edges of adjacent scenes' frames", "so dark edge never crosses trap-3 source text".
- 74 of the 140 tool calls read a file (55 files). Twenty of them read the starter's own files: the kit four times,
  six mechanisms, the theme, and three files of the engine (`caption.js`, `main.js`, `style.css`).

## What was changed to show it on a page host

By hand, because the host requires it, and nothing else: the built `index.html` was turned into a fragment
(`../site_run2_plugin/harness/to_artifact.py`), its title was shortened, and the three `.glb` files were rewritten
losslessly as `.gltf` (`../site_run2_plugin/harness/glb_to_gltf.py`) with their names changed in the built script,
because the host does not serve `.glb`.
