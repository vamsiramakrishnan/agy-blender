# Deck run 1, the stock agent (2026-11-28)

Antigravity on `gemini-4-neon` without the plugin, given the same `task.md` as `../deck_run1_plugin/` (its stock
block instead of the plugin block: Blender 5.3 is on the path). The round's report is `../../ROUND_NINE.md`.

| | |
|---|---|
| status | finished |
| wall time | 1,493 s |
| model calls / tool calls | 33 / 94 |
| tokens | 4,557,216 (input 4,433,426, of it cached 2,068,313; output 104,173; thinking 19,617) |
| the deck | 9 scenes, 27 beats, a set per scene, light and dark scenes in turn |
| objects modelled in Blender | 4 (`restraint_clasp`, `vault_cabinet`, `magnetic_tag`, `ledger_hub`), by one script |

## Files

As in `../deck_run1_plugin/`. `site_src/blender/build_models.py` is the script that made the four models.

## What the harness's check says

Little. The deck has no `window.__story`, so the check took it for a scrolling page and photographed its first
slide nine times. The frames the judge saw were taken by stepping both decks with the right arrow key, five seconds
a beat (`../round9/`).

## What it has and has not

- It has: a headline of one to five words on every beat, a picture that fills the frame, things with their names on
  them (lines of Python, harness name plates, a digest card), strong colour.
- It has not: a source a tool can check for any number, an article where WebGL is missing (it says "WEBGL
  REQUIRED"), one look (it changes between a light and a dark palette), words kept clear of the picture (they cross
  its 3D labels on six beats).

## What was changed to show it on a page host

As for the plugin's deck: a fragment, a shorter title, and its four `.glb` files rewritten losslessly as `.gltf`
with their names changed in the built script.
