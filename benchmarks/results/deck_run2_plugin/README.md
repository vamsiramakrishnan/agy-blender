# Deck run 2, with the plugin (2026-11-28)

Antigravity on `gemini-4-neon` with the `antigravity-3d` plugin attached, given the same `task.md` as run 1
(`../deck_run1_plugin/`). The plugin, the skill and the check were this round's, as of commit `1d03dfd`: a kit that
puts a name on a part, `lines`, the second example, the skill's text rewritten against the first run's causes, and a
check that names a frame that is mostly empty. The round's report is `../../ROUND_NINE.md`.

| | run 2 | run 1 |
|---|---|---|
| status | finished | finished |
| wall time | 2,553 s | 2,709 s |
| model calls / tool calls | 65 / 143 | 67 / 140 |
| tokens | 8,988,258 (input 8,880,950, of it cached 2,964,528; output 72,215; thinking 35,093) | 10,019,714 |
| the deck | 8 scenes, 18 beats, one world, the `paper` theme tuned to Straitjacket's palette | 8 scenes, 23 beats |
| objects built with the plugin | 1 (`evidence_vault`, delivered as an unverified preview) | 1 |
| share of a frame that shows something | 13 to 41 % at 1440 x 900, 13 to 32 % at 390 x 844 | 7 to 26 %, 4 to 38 % |

## Files

- `task.md`: the request as the agent got it. `report.md`: the agent's own report. `PLAN.md`, the argument and the
  beat sheet it wrote first, is in `site_src/`.
- `run.json`, `record.json`, `events.jsonl`: the harness's record of the run (every tool call and its answer).
- `site_src/`: every file the agent made or changed (the built site is not kept).
- `site_check.txt`: the harness's own run of `check_site` on the built deck.

## What the harness's check says

"Nothing broken, 0 things a viewer would notice." Its 21 facts match, and the check now says what they were held to:
"a file that ships with the site (facts.json ...): what it holds is the site's own, and was not checked against the
project the site is about". So they were checked by hand against Straitjacket at `50f8e60`. All are in the files the
deck names: 20,001 lines, 302,628, 1,219, 357 and 531 tokens and line 14,238 in `evals/field-needle-record.json`
(570 times is 302,628 over 531); 868 files, 45 ms and 6 candidates in `docs/CODE-SEARCH.md`; 1,920, 1,452, 466, 2 and
0 in `evals/anchor-drift-2026-08-20.json` (99.9 % is its 1,918 of 1,920); $0.48 against $0.84 and 43 % in
`evals/task-ledger-replay-2026-09-02.md`; 177 against 54 and $5.74 against $5.42 in
`evals/agentbench/deepswe-2026-09-13.md`; $0.92 against $0.67 in `evals/agentbench/RESULTS.md` and the README.

## What the transcript shows

- Minute 4: the argument, the project's summary copied with the slide that covers each of its clauses, and the beat
  sheet. The last clause ("Your harness still runs the model ...") has a slide, which run 1 had left out.
- Minute 5: the starter copied, not read. No file of the engine was opened. Of 69 file reads (run 1: 74), 44 are
  Straitjacket's own documents and results, 5 the deck's own files, and 3 the plugin's (the skill, its guide, one
  more).
- Minute 14: the world and all eight scenes written. They use the kit's `block` 36 times, `label` 28 times, `lines`
  6 times and `glow` 3 times, and three shaders of the agent's own.
- Eight runs of `check_site`, about 35 s each. The first named a shader that did not compile and 8 things a viewer
  would notice, all of them lines hard to read over the picture. The third named one. A look at the deck in the
  `ink` theme named 7 and the agent went back to `paper`. The last two named none.
- The new finding was given once, after the prop went in: "the picture is mostly empty at #close-1: 8% of it shows
  something". The next check measured 26 % there.
- Minutes 24.7 to 31.4: the one prop, in 6.7 minutes where run 1's took 12.5. The tools took 2.3 of them
  (`deliver_package` 113 s, `install_into_project` 19 s, two `apply_scene_ir` and a `render_preview` 7 s together).

This deck was not put on a page host.
