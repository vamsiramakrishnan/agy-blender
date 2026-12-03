"""The stage of the story-slides-3d starter: one fluid three.js picture under a deck's slides.

Five things are held here (the contract: story/CONTRACT2.md, sections 2 to 5, and story/CONTRACT3.md, part K):

- **the deck the starter ships**, "How heavy is a cloud?": its page says what the contract's table says, its numbers
  follow from its premises and are the ones in ``facts.json`` (which the stage reads too), it boots clean, every beat
  draws a picture at a desktop and a phone size that differs from the beat before it or adds words, the same beat
  reached two ways gives the same pixels, and a frame stays under 80 draw calls;
- **themes**: a change of theme repaints what ``kit.paint`` made, re-lights what ``kit.rig`` made and switches the
  print's treatment; colours come from the page's CSS tokens, and a token the CSS leaves out from the built-in ones;
- **worlds, travel and the mechanisms**, on a small lab story this file lays over a copy of the starter: a world is
  built once; between two of its scenes the picture is not cut, the camera travels (at 0 the leaving scene's picture,
  at 1 the arriving scene's first state, between them a camera strictly between the two, one scene drawn per frame);
  and each of the six mechanisms is posed and gives its number back;
- **what makes a part say what it is**, on the same lab: a label shows its text in the page's faces and the theme's
  colours, follows a change of theme, and brings a frame when its face arrives late; a block has rounded edges and
  costs the triangles the kit says, and a glow is its colour whatever the light; the rows of ``lines`` are posed
  absolutely, each of its four poses changes the picture, a page of no rows is a page like any other, and a colour
  the theme has not is refused;
- **the second example**, "Find it in ten looks" (``examples/drawers``, laid over a copy of the starter as the film
  is): its numbers follow from its premises and the page shows them, every beat changes the picture and shows
  something in a sixth of the frame or more, within a budget of triangles, and it and the film run in all five
  themes without a console message.

Built and served as in ``tests/test_story_slides_starter.py`` (whose helpers this file uses); the browser tests skip
without Playwright's browser or a workspace with Vite and three.js.
"""

from __future__ import annotations

import html
import io
import json
import math
import re
import time
from pathlib import Path

import numpy as np
import pytest
from test_story_slides_starter import (  # noqa: F401  (browser is a fixture)
    DESKTOP,
    FILM,
    PHONE,
    SKILL,
    SMALL,
    STARTER,
    Page,
    _beats,
    _changed,
    _html_scenes,
    _project,
    _same,
    _shows_something,
    _vite_build,
    browser,
)

DRAWERS = SKILL / "examples" / "drawers"  # the example about a software claim: laid over a copy of the starter
THEMES = ["paper", "ink", "poster", "halftone", "glyph"]
MECHANISMS = ["field", "frame", "ruler", "stack", "streams", "bars", "lines", "cascade", "connections", "path"]
# The deck as the contract's table gives it: scene, layout, heading (its tag and whether it is a kicker), and the
# words of each beat.
DECK = [
    ("cloud", "title", ("h1", False, "How heavy is a cloud?"), [["A short talk with one cloud in it."]]),
    ("looks", "statement", ("h2", True, "What it looks like"),
     [["It looks like nothing at all."], ["Take an ordinary one: a kilometre long, wide and tall."]]),
    ("drops", "statement", ("h2", True, "What it is made of"),
     [["It is water. Drops a fiftieth of a millimetre across."], ["Half a gram of them in every cubic metre."],
      ["A hundred thousand million million drops in all."]]),
    ("weight", "number", ("h2", True, "What it weighs"),
     [["Pour them together."], ["A cube of water eight metres on a side."], ["500 tonnes", "1 km3 x 0.5 g per m3"]]),
    ("floats", "statement", ("h2", True, "Why it stays up"),
     [["So why is it up there?"], ["Each drop falls about a centimetre a second."],
      ["The air under the cloud rises a hundred times faster."]]),
    ("up", "end", ("h2", False, "Look up."), [["Five hundred tonnes, held up by a breeze."]]),
]
# What the deck's worded numbers say, each in its entry's unit in facts.json.
SAID = {
    "a kilometre long, wide and tall": 1000, "Half a gram": 0.5, "a fiftieth of a millimetre": 1 / 50,
    "Five hundred tonnes": 500, "eight metres": 8, "A hundred thousand million million": 1e5 * 1e6 * 1e6,
    "about a centimetre a second": 1, "a hundred times": 100,
}


def _text(markup: str) -> str:
    return " ".join(html.unescape(re.sub(r"<[^>]+>", "", markup)).split())


def _sections(page: Path) -> list[dict]:
    """Each section of a deck's page: its id, its layout, its heading and each beat's lines (notes left out)."""
    out = []
    # a section may carry more than its id and layout (class="scrim" asks for a label under its words)
    for m in re.finditer(r'<section data-scene="([a-z0-9-]+)"(?: data-layout="(\w+)")?(?: class="[\w -]+")?>(.*?)</section>', page.read_text(), re.S):
        head = re.search(r'<(h[12])( class="kicker")?>(.*?)</h[12]>', m.group(3), re.S)
        beats = []
        for b in re.finditer(r'<div data-beat(?:="\w+")?>(.*?)</div>', m.group(3), re.S):
            beats.append([_text(p) for p in re.findall(r"<p[^>]*>(.*?)</p>", b.group(1), re.S)])
        out.append({"id": m.group(1), "layout": m.group(2), "head": (head.group(1), bool(head.group(2)), _text(head.group(3))),
                    "beats": beats, "markup": m.group(3)})
    return out


def test_the_starter_ships_the_cloud_deck_as_the_contract_gives_it() -> None:
    names = {p.relative_to(STARTER).as_posix() for p in STARTER.rglob("*") if p.is_file()}
    ids = [d[0] for d in DECK]
    mine = {"index.html", "facts.json", "src/film.js", "src/kit.js", "src/theme.js", "src/print.js", "src/cuts.js",
            "src/props.js", "src/story.js", "src/worlds/sky.js", *(f"src/mechanisms/{m}.js" for m in MECHANISMS),
            *(f"src/scenes/{i}.js" for i in ids)}
    assert mine <= names, sorted(mine - names)
    # nothing else in the folders that are the stage's own
    assert {n for n in names if n.startswith(("src/scenes/", "src/worlds/", "src/mechanisms/"))} <= mine
    page = (STARTER / "index.html").read_text()
    assert '<html lang="en" data-story-theme="paper">' in page
    sections = _sections(STARTER / "index.html")
    assert [(s["id"], s["layout"], s["head"], s["beats"]) for s in sections] == [d for d in DECK]
    assert sum(len(s["beats"]) for s in sections) == 13
    assert 'class="lede"' in sections[0]["markup"] and 'class="big"' in sections[3]["markup"] and 'class="source"' in sections[3]["markup"]
    noted = [s["id"] for s in sections if "<aside data-notes>" in s["markup"]]
    assert {"cloud", "weight"} <= set(noted), noted  # speaker's notes on at least the first and the fourth scene
    story = (STARTER / "src" / "story.js").read_text()
    assert "form: 'deck'" in story and "worlds: { sky }" in story
    assert re.search(r"scenes: \[(.*)\]", story).group(1).split(", ") == ids
    assert "treatment:" not in story.split("export const film")[1], "the deck's look is the theme's"
    for scene, section in zip(ids, sections):
        src = (STARTER / "src" / "scenes" / f"{scene}.js").read_text()
        assert f"id: '{scene}'" in src and "world: 'sky'" in src, scene  # one world: every change of scene is a travel
        assert "enterWith" not in src, scene
        assert len(re.findall(r"\{ dur: [\d.]+, hold: [\d.]+ \}", src)) == len(section["beats"]), scene
    for path in [STARTER / "src" / "worlds" / "sky.js", *(STARTER / "src" / "scenes").glob("*.js"),
                 *(STARTER / "src" / "mechanisms").glob("*.js")]:
        src = path.read_text()
        assert "Math.random" not in src and "Date.now" not in src and "performance.now" not in src, path.name
        # the deck is painted and lit by the theme only, so it can be shown in any theme
        assert not re.search(r"kit\.(mat|spot)\(|#[0-9a-fA-F]{6}\b|new THREE\.\w*Light\(", src), path.name
    # the house is a prop with a stand-in
    assert re.search(r"house: \{ size: \[", (STARTER / "src" / "props.js").read_text())
    assert "kit.prop('house', { standIn:" in (STARTER / "src" / "worlds" / "sky.js").read_text()


def test_each_mechanism_is_one_small_file_that_says_what_claim_it_is_for() -> None:
    for name in MECHANISMS:
        src = (STARTER / "src" / "mechanisms" / f"{name}.js").read_text()
        head = " ".join(line.lstrip("/ ") for line in src.split("import ", 1)[0].splitlines())
        assert head.startswith(f"{name}.js: for ") and "the claim is" in head, name
        assert re.search(rf"export function {name}\(kit, ", src), name
        assert len(src.splitlines()) <= 90, f"{name}.js is {len(src.splitlines())} lines"
        # one draw for the many: instances, not a mesh apiece
        assert "InstancedMesh" in src, name


def test_the_decks_numbers_follow_from_its_premises_and_the_page_shows_them() -> None:
    facts = json.loads((STARTER / "facts.json").read_text())
    p, d = facts["premises"], facts["derived"]
    side, water, drop, rise = (p[k]["value"] for k in ("side", "water", "drop", "rise"))
    assert d["volume"]["value"] == side ** 3
    assert d["tonnes"]["value"] == pytest.approx(side ** 3 * water / 1e6)          # grams to tonnes
    assert d["liquid"]["value"] == d["tonnes"]["value"]                             # a tonne of water is a cubic metre
    assert d["cube"]["value"] == pytest.approx(d["liquid"]["value"] ** (1 / 3), abs=0.005)
    r = drop / 2 / 1000                                                             # the drop's radius, metres
    assert d["dropVolume"]["value"] == pytest.approx(4 / 3 * math.pi * r ** 3, rel=0.005)
    assert d["drops"]["value"] == pytest.approx(d["liquid"]["value"] / d["dropVolume"]["value"], rel=0.005)
    stokes = 2 * r ** 2 * 9.81 * 1000 / (9 * 1.8e-5) * 100                          # centimetres a second
    assert d["fall"]["value"] == pytest.approx(stokes, abs=0.05)
    assert d["times"]["value"] == pytest.approx(rise * 100 / d["fall"]["value"], abs=0.5)
    # the words say the numbers, to the roundness words have
    said = [e for e in (*p.values(), *d.values()) if "said" in e]
    assert sorted(e["said"] for e in said) == sorted(SAID)
    for e in said:
        assert e["value"] == pytest.approx(SAID[e["said"]], rel=0.25), e["said"]

    # the page: every number names its source, and shows what the source holds
    page = (STARTER / "index.html").read_text()
    article = page.split('<article id="story"', 1)[1].split("</article>", 1)[0]
    sourced = re.findall(r'<(\w+)[^>]*data-src="facts\.json#(/[\w/]+)"[^>]*>(.*?)</\1>', article, re.S)
    assert len(sourced) == 10, sourced
    for _tag, pointer, shown in sourced:
        value = facts
        for key in pointer.strip("/").split("/"):
            value = value[key]
        shown = _text(shown)
        if isinstance(value, str):
            assert shown == value, (pointer, shown)
        else:
            assert [float(n) for n in re.findall(r"\d+(?:\.\d+)?", shown)] == [float(value)], (pointer, shown)
    bare = re.sub(r"<aside data-notes>.*?</aside>", "", re.sub(r'<(\w+)[^>]*data-src=[^>]*>.*?</\1>', "", article, flags=re.S), flags=re.S)
    assert not re.search(r"\d", _text(bare)), "a number in the deck's words that names no source"
    # and the stage takes the same numbers from the same file
    sky = (STARTER / "src" / "worlds" / "sky.js").read_text()
    assert "import facts from '../../facts.json'" in sky
    for used in ("premises.side.value", "premises.water.value", "premises.rise.value", "derived.cube.value",
                 "derived.fall.value", "derived.drops.value"):
        assert f"facts.{used}" in sky, used


def _looks(drawers: int, wanted: int) -> list[tuple[int, int]]:
    """A binary search for one drawer of a sorted run, as the example makes it: each look opens the middle drawer of
    what is in play (of two middle drawers the later) and rules out that drawer and every drawer on the wrong side of
    it. (the drawer opened, how many are in play after it) for each look; the last one finds the drawer."""
    lo, hi, out = 1, drawers, []
    while True:
        at = (lo + hi + 1) // 2
        lo, hi = (at + 1, hi) if wanted > at else (lo, at - 1) if wanted < at else (at, at)
        out.append((at, hi - lo + 1))
        if at == wanted:
            return out


def test_the_drawers_example_holds_its_files_and_its_numbers_follow_from_its_premises() -> None:
    names = {p.relative_to(DRAWERS).as_posix() for p in DRAWERS.rglob("*") if p.is_file()}
    # what the example brings: its page, its facts, its story, its world and its two scenes; the engine, the kit and
    # the mechanisms are the starter's
    assert names == {"index.html", "facts.json", "src/story.js", "src/worlds/room.js", "src/scenes/cabinet.js",
                     "src/scenes/halving.js"}, names
    page = (DRAWERS / "index.html").read_text()
    assert '<html lang="en" data-story-theme="paper">' in page
    sections = _sections(DRAWERS / "index.html")
    assert [(s["id"], s["layout"], len(s["beats"])) for s in sections] == [("cabinet", "left", 2), ("halving", "left", 3)]
    for section in sections:
        assert section["head"][2] and all(beat and all(beat) for beat in section["beats"]), section["id"]  # words on every beat
        assert section["markup"].count("<aside data-notes>") == len(section["beats"]), section["id"]       # and a note
        # one claim a slide: the words are few (the notes carry what is said aloud)
        assert max(len(line.split()) for beat in section["beats"] for line in beat) <= 14, section["id"]
    story = (DRAWERS / "src" / "story.js").read_text()
    assert "form: 'deck'" in story and "worlds: { room }" in story
    assert re.search(r"scenes: \[(.*)\]", story).group(1).split(", ") == [s["id"] for s in sections]
    assert "treatment:" not in story.split("export const film")[1], "the deck's look is the theme's"
    for section in sections:
        src = (DRAWERS / "src" / "scenes" / f"{section['id']}.js").read_text()
        assert f"id: '{section['id']}'" in src and "world: 'room'" in src and "enterWith" not in src, section["id"]
        assert len(re.findall(r"\{ dur: [\d.]+, hold: [\d.]+ \}", src)) == len(section["beats"]), section["id"]
    room = (DRAWERS / "src" / "worlds" / "room.js").read_text()
    for path in [DRAWERS / "src" / "worlds" / "room.js", *(DRAWERS / "src" / "scenes").glob("*.js")]:
        src = path.read_text()
        assert "Math.random" not in src and "Date.now" not in src and "performance.now" not in src, path.name
        # painted and lit by the theme only, so it can be shown in any theme
        assert not re.search(r"kit\.(mat|spot)\(|#[0-9a-fA-F]{6}\b|new THREE\.\w*Light\(", src), path.name
    # the parts that say what they are: rounded blocks, labels, a glow, lines of text
    for used in ("kit.block(", "kit.label(", "kit.glow(", "lines(kit, "):
        assert used in room, used

    # the numbers: a thousand drawers, one wanted; the looks and what each leaves follow from a search for it
    facts = json.loads((DRAWERS / "facts.json").read_text())
    p, d = facts["premises"], facts["derived"]
    drawers, wanted = p["drawers"]["value"], p["wanted"]["value"]
    looks = _looks(drawers, wanted)
    assert (drawers, len(looks), looks[-1]) == (1000, 10, (wanted, 1))
    assert d["looks"]["value"] == len(looks) and d["left"]["value"] == [left for _, left in looks[:-1]]
    # no drawer takes more looks, and the page's reason holds: halved that many times a thousand is under one
    assert max(len(_looks(drawers, n)) for n in range(1, drawers + 1)) == d["looks"]["value"]
    assert drawers / 2 ** d["looks"]["value"] < 1 <= drawers / 2 ** (d["looks"]["value"] - 1)
    assert p["drawers"]["said"] == "A thousand drawers" and d["looks"]["said"] == "ten looks"
    # the page: every number names its source, and shows what the source holds
    article = page.split('<article id="story"', 1)[1].split("</article>", 1)[0]
    sourced = re.findall(r'<(\w+)[^>]*data-src="facts\.json#(/[\w/]+)"[^>]*>(.*?)</\1>', article, re.S)
    assert len(sourced) == 4, sourced
    for _tag, pointer, shown in sourced:
        value = facts
        for key in pointer.strip("/").split("/"):
            value = value[key]
        shown = _text(shown)
        if isinstance(value, str):
            assert shown == value, (pointer, shown)
        else:
            assert [float(n) for n in re.findall(r"\d+(?:\.\d+)?", shown)] == [float(value)], (pointer, shown)
    bare = re.sub(r"<aside data-notes>.*?</aside>", "", re.sub(r'<(\w+)[^>]*data-src=[^>]*>.*?</\1>', "", article, flags=re.S), flags=re.S)
    assert not re.search(r"\d", _text(bare)), "a number in the deck's words that names no source"
    # and the stage is built from the same file: it counts its own looks, and refuses a file that states another number
    assert "import facts from '../../facts.json'" in room
    for used in ("premises.drawers.value", "premises.wanted.value", "derived.looks.value"):
        assert f"facts.{used}" in room, used
    assert "throw new Error(`facts.json says" in room


# --------------------------------------------------------------------------- in a browser


@pytest.fixture(scope="module")
def deck(tmp_path_factory) -> Path:
    """The starter exactly as shipped, built with the workspace's Vite."""
    return _vite_build(_project(tmp_path_factory.mktemp("deck")))


# Only the canvas shows: whatever a page lays over its picture (words, a count, a progress line, controls) is not the
# stage's, and must not get into a comparison of pictures.
ONLY_THE_PICTURE = "body * { visibility: hidden !important } #stage { visibility: visible !important }"


def _frame(p: Page) -> np.ndarray:
    """The canvas as an RGB array, nothing over it."""
    from PIL import Image

    tag = p.page.add_style_tag(content=ONLY_THE_PICTURE)
    png = p.page.locator("#stage").screenshot()
    tag.evaluate("(e) => e.remove()")
    return np.asarray(Image.open(io.BytesIO(png)).convert("RGB")).astype(np.int16)


def _differs(a: np.ndarray, b: np.ndarray) -> float:
    """check_site's measure of two pictures (``picture_change``): the share of the pixels that differ by more than
    8 % of full scale in any channel. Under SAME they are the same picture to it."""
    return float((np.abs(a - b) > 0.08 * 255).any(axis=2).mean())


SAME = 0.0005


def _go(p: Page, scene: str, beat: int) -> tuple[np.ndarray, dict]:
    info = p.page.evaluate(f"__story.go('{scene}', {beat})")
    return _frame(p), info


def _theme(p: Page, name: str) -> dict:
    """Sets the page's theme as a page does (the attribute on <html>); the stage follows. Returns info() after a draw."""
    p.page.evaluate(f"document.documentElement.dataset.storyTheme = '{name}'")
    p.page.evaluate("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))")
    return p.info()


@pytest.mark.browser
@pytest.mark.parametrize("viewport", [DESKTOP, PHONE], ids=["desktop", "phone"])
def test_the_deck_boots_and_every_beat_draws_a_picture_that_changes_or_adds_words(browser, deck, viewport) -> None:
    p = Page(browser, deck, viewport=viewport)
    try:
        t0 = time.monotonic()
        state = p.open()
        ready = time.monotonic() - t0
        assert state["mode"] == "webgl", state
        assert [(s["id"], s["beats"]) for s in state["scenes"]] == [(d[0], len(d[3])) for d in DECK]
        info = state["info"]
        assert (info["scene"], info["beat"], info["form"], info["theme"], info["layout"]) == ("cloud", 0, "deck", "paper", "title"), info
        assert info["treatment"] == "grade" and info["props"] == {"house": "stand-in"}, info
        frames, infos = {}, {}
        for scene, beat in _beats(p):
            frames[scene, beat], infos[scene, beat] = _go(p, scene, beat)
        layouts = {scene: infos[scene, 0]["layout"] for scene, _ in frames}
        assert layouts == {d[0]: d[1] for d in DECK}, layouts
        shown = {k: round(_shows_something(f), 3) for k, f in frames.items()}
        assert min(shown.values()) > 0.03, shown  # check_site's floor is 1 %
        order = list(frames)
        for before, after in zip(order, order[1:]):
            change = _differs(frames[before], frames[after])
            if after[1] == 0:  # a new scene: the camera has travelled somewhere else
                assert change > 0.02, f"{after[0]} opens on the picture {before[0]} ended on ({change:.1%})"
            else:  # a beat: it changes the picture, or (a slide over a held picture) it adds words
                words = infos[after]["lines"] and infos[after]["lines"] != infos[before]["lines"]
                assert change > SAME or words, f"{after} changes {change:.2%} of the picture and adds no words"
        held = [k for k in order if k[1] and _differs(frames[k[0], k[1] - 1], frames[k]) <= SAME]
        assert held == [("weight", 2)], held  # the one beat the contract holds the picture for: the number
        calls = {k: i["calls"] for k, i in infos.items()}
        assert max(calls.values()) < 80, calls
        assert not [u for u in p.requested if not u.startswith("http://film.test")], p.requested
        assert p.messages == [], p.messages
        print(f"ready in {ready:.1f} s; shows {shown}; draw calls {calls}; triangles "
              f"{ {k: i['triangles'] for k, i in infos.items()} }")
    finally:
        p.close()


@pytest.mark.browser
def test_the_same_beat_reached_two_ways_gives_the_same_pixels(browser, deck) -> None:
    p = Page(browser, deck)
    try:
        p.open()
        first = {(s, b): _go(p, s, b)[0] for s, b in _beats(p)}
        # backwards through the whole deck, so every beat follows a different one from the first time
        again = {(s, b): _go(p, s, b)[0] for s, b in reversed(_beats(p))}
        worst = {k: int(np.abs(first[k] - again[k]).max()) for k in first}
        assert all(_same(first[k], again[k]) for k in first), worst
        # after playing through a travel into it, and after a theme and back
        for scene, beat in [("looks", 0), ("weight", 1), ("floats", 0)]:
            before = _beats(p)[_beats(p).index((scene, beat)) - 1]
            p.page.evaluate(f"__story.go('{before[0]}', {before[1]})")
            p.page.evaluate("__story.advance()")
            p.page.wait_for_timeout(250)
            assert _same(first[scene, beat], _go(p, scene, beat)[0]), (scene, beat)
        assert _theme(p, "ink")["theme"] == "ink"
        assert _theme(p, "paper")["theme"] == "paper"
        for key in [("cloud", 0), ("drops", 1), ("weight", 2)]:
            assert _same(first[key], _go(p, *key)[0]), key
        # a settled beat is held: the deck's scenes are ambient, but a beat shown with go() stands still
        frames = p.info()["frames"]
        p.page.wait_for_timeout(500)
        assert p.info()["frames"] == frames
        assert p.messages == [], p.messages
    finally:
        p.close()


@pytest.mark.browser
def test_the_deck_reads_in_every_theme_and_its_numbers_are_the_pages(browser, deck) -> None:
    p = Page(browser, deck)
    try:
        p.open()
        facts = json.loads((STARTER / "facts.json").read_text())
        shown = p.page.evaluate("[...document.querySelectorAll('#story [data-src]')].map((e) => [e.dataset.src, e.textContent.replace(/\\s+/g, ' ').trim()])")
        assert len(shown) == 10
        for src, text in shown:
            value = facts
            for key in src.split("#/")[1].split("/"):
                value = value[key]
            assert (text == value) if isinstance(value, str) else (str(value) in text), (src, text)
        pictures = {}
        for theme, treatment in zip(THEMES, ["grade", "grade", "poster", "halftone", "glyph"]):
            info = _theme(p, theme)
            assert (info["theme"], info["treatment"]) == (theme, treatment), info
            pictures[theme] = {key: _go(p, *key)[0] for key in [("cloud", 0), ("weight", 1), ("drops", 0)]}
            for key, frame in pictures[theme].items():
                assert _shows_something(frame) > 0.01, (theme, key)  # check_site's floor
            assert max(p.page.evaluate(f"__story.go('{s}', {b})")["calls"] for s, b in _beats(p)) < 80, theme
        for a, b in [(a, b) for i, a in enumerate(THEMES) for b in THEMES[i + 1:]]:
            assert _changed(pictures[a]["weight", 1], pictures[b]["weight", 1]) > 0.2, (a, b)
        assert p.messages == [], p.messages
    finally:
        p.close()


@pytest.mark.browser
def test_the_deck_travels_between_its_scenes_and_stands_still_under_reduced_motion(browser, deck) -> None:
    p = Page(browser, deck)
    try:
        p.open(query="?pace=6")
        p.page.evaluate("__story.go('cloud', 0)")
        # what runs between beats, noted frame by frame in the page (a travel at this pace is a quarter of a second)
        p.page.evaluate("""(() => { window.__ran = []; let last = null;
          const watch = () => { const i = __story.info(), now = i.cut && i.cut + ' into ' + i.scene;
            if (now && now !== last) window.__ran.push(now); last = now; requestAnimationFrame(watch); };
          watch(); })()""")
        for _ in range(len(_beats(p)) - 1):
            p.page.keyboard.press("ArrowRight")
            p.page.wait_for_function("() => !__story.info().cut")
            p.page.wait_for_timeout(60)
        assert (p.info()["scene"], p.info()["beat"]) == ("up", 0)
        # every change of scene in the one world is a travel, and nothing runs between two beats of a scene
        assert p.page.evaluate("window.__ran") == [f"travel into {d[0]}" for d in DECK[1:]]
        p.page.keyboard.press("ArrowLeft")
        p.page.wait_for_function("() => !__story.info().cut")
        p.page.wait_for_timeout(60)
        assert (p.info()["scene"], p.info()["beat"]) == ("floats", 2)
        assert p.page.evaluate("window.__ran")[-1] == "travel into floats"  # and so is the way back
        assert p.messages == [], p.messages
    finally:
        p.close()
    p = Page(browser, deck, reduced_motion="reduce")
    try:
        p.open()
        p.page.keyboard.press("ArrowRight")
        info = p.info()
        assert (info["scene"], info["cut"], info["playing"]) == ("looks", None, False), info
        a = _frame(p)
        p.page.wait_for_timeout(700)
        assert _same(a, _frame(p))
        assert p.messages == [], p.messages
    finally:
        p.close()


# --------------------------------------------------------------------------- the lab: a small story of this file's own

# The page of lines in the lab's scene k, as lines() is given it: a log of eight rows.
PAGE = {"rows": ["GET /index.html 200", "GET /app.js 200", "POST /login 401", "GET /favicon.ico 404", "retry in 2 s", "POST /login 200",
                 "GET /me 200", "done"], "width": 3.2, "rowHeight": 0.26, "gap": 0.07}
LAB_PAGE = """
    <section data-scene="a"><h2>A</h2><div data-beat><p>The first place in the world.</p></div></section>
    <section data-scene="b"><h2>B</h2><div data-beat><p>The second place.</p></div><div data-beat><p>A step in it.</p></div></section>
    <section data-scene="m"><h2>Bench</h2><div data-beat><p>Six mechanisms on a bench.</p></div></section>
    <section data-scene="c"><h2>C</h2><div data-beat><p>The world again, entered through a cut.</p></div></section>
    <section data-scene="k"><h2>Kit</h2><div data-beat><p>Labels, a block, a glow, lines of text.</p></div></section>
"""
LAB = {
    "src/story.js": """
import * as bench from './worlds/bench.js';
import a from './scenes/a.js';
import b from './scenes/b.js';
import m from './scenes/m.js';
import c from './scenes/c.js';
import k from './scenes/k.js';
export const film = { title: 'Lab', form: 'deck', worlds: { bench }, scenes: [a, b, m, c, k] };
""",
    # A world: a plain, a block painted `lit`, a marker painted `accent`, the theme's light. Built once.
    "src/worlds/bench.js": """
import * as THREE from 'three';
export async function create(kit) {
  const lab = (window.__lab ??= { worlds: 0 });
  lab.worlds++;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.5, 300);
  const rig = kit.rig(scene, { shadow: 1024, reach: 40 });
  const lit = kit.paint('lit'), accent = kit.paint('accent'), wire = kit.paint('ink', { flat: true });
  const block = kit.box(2, 2, 2, lit, -2, 1, 0), marker = kit.box(1, 1, 1, accent, 2, 0.5, 0), post = kit.box(0.1, 3, 0.1, wire, 0, 1.5, -2);
  scene.add(rig.plain(300), block, marker, post);
  Object.assign(lab, { rig, lit, accent, wire, marker, camera });
  return { scene, camera, marker, rest() { marker.position.set(2, 0.5, 0); } };
}
""",
    "src/scenes/a.js": """
export default {
  id: 'a', world: 'bench', beats: [{ dur: 1, hold: 1 }],
  create(kit, w) {
    return { update(s) {
      w.camera.fov = 40; w.camera.position.set(0, 3, 12); w.camera.lookAt(0, 1, 0);
      window.__lab.a = { enter: s.enter, exit: s.exit };
    } };
  },
};
""",
    # It moves the world's marker from where the last scene left it (the world's rest) with s.enter, and lifts it
    # with its first beat.
    "src/scenes/b.js": """
export default {
  id: 'b', world: 'bench', travel: 0.9, beats: [{ dur: 1, hold: 1 }, { dur: 1, hold: 1 }],
  create(kit, w) {
    return { update(s) {
      w.camera.fov = 28; w.camera.position.set(8, 6, 5); w.camera.lookAt(1, 0.5, 0);
      w.marker.position.x = 2 + 3 * s.enter - 2 * s.p[1];
      w.marker.position.y = 0.5 + s.p[0];
      window.__lab.b = { enter: s.enter, p: s.p[0], t: s.t };
    } };
  },
};
""",
    "src/scenes/c.js": """
export default {
  id: 'c', world: 'bench', enterWith: 'iris', beats: [{ dur: 1, hold: 1 }],
  create(kit, w) {
    return { update() { w.camera.fov = 50; w.camera.position.set(0, 16, 0.01); w.camera.lookAt(0, 0, 0); } };
  },
};
""",
    # A set of its own (no world): the six mechanisms, each posed by the beat's progress or the scene's time.
    "src/scenes/m.js": """
import * as THREE from 'three';
import { field } from '../mechanisms/field.js';
import { frame } from '../mechanisms/frame.js';
import { ruler } from '../mechanisms/ruler.js';
import { stack } from '../mechanisms/stack.js';
import { streams } from '../mechanisms/streams.js';
import { bars } from '../mechanisms/bars.js';
export default {
  id: 'm', ambient: true, beats: [{ dur: 2, hold: 1 }],
  create(kit) {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    const rig = kit.rig(scene, { shadow: 1024, reach: 20 });
    const f = field(kit, { count: 200, seed: 3, shape: 'dot' });
    f.layout('rows', (i, o) => { o.x = -5 + (i % 20) * 0.5; o.y = 0.2 + Math.floor(i / 20) * 0.3; o.z = 0; o.size = 0.2; });
    f.layout('pile', (i, o, r) => { o.x = r() - 0.5; o.y = 4 + r(); o.z = r() - 0.5; o.size = 0.1; });
    const fr = frame(kit, { size: [2, 3, 1], thickness: 0.05 }), ru = ruler(kit, { length: 8, step: 1 });
    const st = stack(kit, { parts: 10, marked: 3, size: [1, 4, 1] });
    const sm = streams(kit, [
      { speed: 0.5, direction: [0, 1, 0], length: 4, count: 12, at: [-6, 2, -2] },
      { speed: 2, direction: [1, 0, 0], length: 4, count: 12, streak: 4, at: [6, 2, -2], paint: 'accent-2' },
    ]);
    const ba = bars(kit, { values: [1, 2, 4, 3], height: 2, marked: [2] });
    fr.mesh.position.set(-4, 0, -3); ru.mesh.position.set(4, 0, -3); st.group.position.set(0, 0, -3); ba.group.position.set(-1, 0, 2);
    scene.add(rig.plain(100), f.mesh, fr.mesh, ru.mesh, st.group, sm.group, ba.group);
    window.__lab.m = { f, fr, ru, st, sm, ba };
    return { scene, camera, update(s) {
      camera.position.set(0, 5, 14); camera.lookAt(0, 2, 0);
      f.show(s.p[0]); f.morph('rows', 'pile', s.p[0]);
      window.__lab.grown = Array.from(fr.grow(s.p[0]));
      ru.grow(s.p[0]); st.grow(s.p[0]); ba.grow(s.p[0]); sm.flow(s.t);
    } };
  },
};
""",
    # A set of its own for what makes a part say what it is: four labels (letters alone, on a plate, in the display
    # face, two lines), two blocks, a glowing strip and a page of lines, none before another, and all but the blocks
    # against the sky. Its update places the camera, square on, and poses nothing: a test poses the parts itself and
    # asks for the picture. The air is clear (a far reach), so a colour that is not lit reaches the picture exactly.
    # place() says where a box of a part's own space lies in the picture, so a test can look at that part alone.
    "src/scenes/k.js": """
import * as THREE from 'three';
import { lines } from '../mechanisms/lines.js';
export default {
  id: 'k', beats: [{ dur: 1, hold: 1 }],
  async create(kit) {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    const rig = kit.rig(scene, { shadow: 1024, reach: 9000, height: 6 });
    const plain = kit.label('1 km', { height: 0.5 }), plate = kit.label('drawer 500', { height: 0.5, ground: 'accent' });
    const title = kit.label('Display', { height: 0.5, face: 'display', ground: 'lit' });
    const two = kit.label('two lines\\ncentred', { height: 0.3, ground: 'shade', align: 'center' });
    plain.position.set(-4.2, 4.6, 0); plate.position.set(-0.4, 4.6, 0); title.position.set(-3.9, 3.5, 0); two.position.set(-4, 2.6, 0);
    const lit = kit.paint('lit'), block = kit.block(1.2, 0.8, 0.6, lit, -4, 0.4, 0, { bevel: 0.1 }), slab = kit.block(1, 0.5, 0.25, lit, -2.6, 0.25, 0);
    const glow = kit.glow('accent'), hot = kit.glow('lit', { strength: 1.5 }), strip = kit.block(2, 0.3, 0.2, glow, -0.4, 3.5, 0);
    const page = lines(kit, PAGE);
    page.group.position.set(1.9, 5.1, 0);
    scene.add(rig.plain(100), plain, plate, title, two, block, slab, strip, page.group);
    await kit.faces();
    // [left, top, right, bottom] of the box (x0, y0, z0)..(x1, y1, z1) of `o`'s own space, as shares of the frame
    const corner = new THREE.Vector3(), seen = new THREE.Box3();
    const place = (o, x0, y0, z0, x1 = x0, y1 = y0, z1 = z0) => {
      o.updateWorldMatrix(true, false); camera.updateMatrixWorld(); seen.makeEmpty();
      for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) seen.expandByPoint(o.localToWorld(corner.set(x, y, z)).project(camera));
      return [(seen.min.x + 1) / 2, (1 - seen.max.y) / 2, (seen.max.x + 1) / 2, (1 - seen.min.y) / 2];
    };
    (window.__lab ??= {}).k = { kit, lines, scene, place, plain, plate, title, two, lit, block, slab, glow, hot, strip, page };
    return { scene, camera, update() { camera.position.set(0, 2.7, 9.5); camera.lookAt(0, 2.7, 0); rig.cover(0, 2, 0, 7); } };
  },
};
""".replace("lines(kit, PAGE)", f"lines(kit, {json.dumps(PAGE)})"),
}


@pytest.fixture(scope="module")
def lab(tmp_path_factory) -> Path:
    """The starter with this file's lab story laid over it: a world of two scenes (and a third entered by a cut), a
    bench of the six mechanisms, and a set of labels, blocks, a glow and lines. The engine, the kit and the page's
    script are the starter's own."""
    project = _project(tmp_path_factory.mktemp("lab"))
    page = project / "index.html"
    head, rest = page.read_text().split('<article id="story"', 1)
    page.write_text(head + '<article id="story" aria-live="polite">' + LAB_PAGE + "  </article>" + rest.split("</article>", 1)[1])
    for name, source in LAB.items():
        (project / name).parent.mkdir(parents=True, exist_ok=True)
        (project / name).write_text(source)
    return _vite_build(project)


def _lab(p: Page, expression: str):
    return p.page.evaluate(f"(() => {{ const lab = window.__lab; return {expression}; }})()")


def _rgb(colour: str) -> np.ndarray:
    return np.array([int(colour[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float64)


def _is(frame: np.ndarray, colour: str, tol: int = 3) -> float:
    """The share of a picture's pixels that are the colour 'rrggbb'."""
    return float((np.abs(frame - _rgb(colour)).max(axis=2) <= tol).mean())


def _inked(frame: np.ndarray, paper: str, ink: str) -> tuple[np.ndarray, np.ndarray]:
    """Each pixel of a picture against one ink on a paper: how far it is from being a mix of the two (in levels), and
    how much of the ink that mix has (0 the paper .. 1 the ink)."""
    px, p = frame.reshape(-1, 3).astype(np.float64), _rgb(paper)
    d = _rgb(ink) - p
    t = np.clip(((px - p) @ d) / (d @ d), 0, 1)
    return np.abs(px - (p + t[:, None] * d)).max(axis=1), t


def _off_inks(frame: np.ndarray, paper: str, inks: list[str], tol: int = 14) -> float:
    """The share of a picture's pixels that are not the paper, one of the inks, or a mix of the paper and one ink."""
    return float((np.minimum.reduce([_inked(frame, paper, ink)[0] for ink in inks]) > tol).mean())


def _in_ink(frame: np.ndarray, paper: str, ink: str, other: str, tol: int = 14) -> float:
    """The share of a picture's pixels that are printed in `ink` (more than half of it) and not in `other`."""
    off, t = _inked(frame, paper, ink)
    return float(((off <= tol) & (t > 0.5) & (_inked(frame, paper, other)[0] > tol)).mean())


@pytest.mark.browser
def test_a_world_is_built_once_and_the_camera_travels_between_its_scenes(browser, lab) -> None:
    p = Page(browser, lab)
    try:
        state = p.open()
        assert state["mode"] == "webgl" and [s["id"] for s in state["scenes"]] == ["a", "b", "m", "c", "k"], state
        assert _lab(p, "lab.worlds") == 1  # three scenes name it
        leaving, at_a = _go(p, "a", 0)
        arriving, at_b = _go(p, "b", 0)
        assert _lab(p, "lab.b.enter") == 1 and _lab(p, "lab.marker.position.x") == 5  # settled: the entrance is over
        assert at_a["shots"] == 1 and at_b["shots"] == 1 and at_a["cut"] is None
        a, b = at_a["camera"], at_b["camera"]
        assert a["position"] == [0, 3, 12] and a["fov"] == 40 and b["position"] == [8, 6, 5] and b["fov"] == 28
        # where a travel arrives: the scene's first state (its first beat has not begun: the marker is not lifted)
        p.page.evaluate("__story.at('b', 0, 0, 0)")
        first = _frame(p)
        assert _changed(first, arriving) > 0.001

        got = {}
        for q in (0, 0.25, 0.5, 0.75, 1):
            p.page.evaluate("__story.go('a', 0)")
            info = p.page.evaluate(f"__story.cutAt('travel', {q}, 'b', 0)")
            assert info["cut"] == "travel" and info["scene"] == "b", info
            # one picture: the world drawn once, with the camera between the two scenes' cameras
            assert info["shots"] == 1, (q, info["shots"])
            got[q] = (_frame(p), info["camera"], _lab(p, "[lab.marker.position.x, lab.marker.position.y]"))
        assert _same(got[0][0], leaving), int(np.abs(got[0][0] - leaving).max())
        assert _same(got[1][0], first), int(np.abs(got[1][0] - first).max())
        gone = []
        for q in (0.25, 0.5, 0.75):
            frame, camera, marker = got[q]
            for axis in range(3):
                lo, hi = sorted((a["position"][axis], b["position"][axis]))
                assert lo < camera["position"][axis] < hi, (q, camera)
            assert b["fov"] < camera["fov"] < a["fov"], (q, camera)
            assert _changed(frame, leaving) > 0.02 and _changed(frame, first) > 0.02, q
            # the arriving scene poses the world at its first state, with s.enter the travel's progress
            assert marker == pytest.approx([2 + 3 * q, 0.5]), (q, marker)
            gone.append(math.dist(camera["position"], a["position"]) / math.dist(b["position"], a["position"]))
        assert gone == sorted(gone) and gone[1] == pytest.approx(0.5, abs=0.01), gone  # eased: halfway at half time
        # the camera goes straight from one place to the other
        mid = got[0.5][1]["position"]
        assert mid == pytest.approx([4, 4.5, 8.5], abs=0.01), mid

        # a cut draws both scenes; a travel between two sets that are not one world is refused
        p.page.evaluate("__story.go('a', 0)")
        assert p.page.evaluate("__story.cutAt('fade', 0.5, 'b', 0)")["shots"] == 2
        p.page.evaluate("__story.go('m', 0)")
        refused = p.page.evaluate("__story.cutAt('travel', 0.5, 'b', 0).then(() => 'resolved', (e) => e.message)")
        assert "not one world" in refused, refused
        assert p.info()["scene"] == "m"
        # from a scene to a later one of the same world, whatever lies between
        p.page.evaluate("__story.go('b', 1)")
        assert p.page.evaluate("__story.cutAt('travel', 0.5, 'c', 0)")["shots"] == 1
        assert p.messages == [], p.messages
    finally:
        p.close()


@pytest.mark.browser
def test_a_travel_is_the_default_entrance_within_a_world_and_a_named_cut_still_cuts(browser, lab) -> None:
    p = Page(browser, lab)
    try:
        p.open()
        p.page.evaluate("__story.at('a', 0, 1, 5)")  # scene a, five seconds into the world's time
        t0 = time.monotonic()
        p.page.evaluate("__story.advance()")
        first = p.info()
        assert (first["scene"], first["cut"], first["playing"]) == ("b", "travel", True), first
        # on its way: read in one go, in the page, so that the travel cannot end between two questions
        way = p.page.evaluate("""new Promise((resolve) => {
          const look = () => { const b = window.__lab.b, i = __story.info();
            if (b && b.enter > 0.15 && b.enter < 1 && i.cut) resolve({ enter: b.enter, p: b.p, t: b.t, cut: i.cut, shots: i.shots });
            else requestAnimationFrame(look); };
          look(); })""")
        # the travel is the entrance: the beat has not begun (its progress is 0) while the camera is on its way; one
        # scene is drawn per frame; and the world's time carries on from scene to scene
        assert way["cut"] == "travel" and way["p"] == 0 and way["shots"] == 1 and 5 < way["t"] < 6.5, way
        p.page.wait_for_function("() => !__story.info().cut")
        took = time.monotonic() - t0
        assert 0.7 <= took <= 3, took  # scene b says travel: 0.9
        after_a_frame = "new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(__story.info()))))"
        p.page.wait_for_function("() => !__story.info().playing")
        p.page.evaluate(after_a_frame)
        # the beat's last frame is its end, exactly (scene b is not ambient: nothing is drawn after it)
        assert _lab(p, "lab.b.p") == 1 and _lab(p, "lab.b.enter") == 1
        # going back is a quick travel to the scene as it was left
        p.page.evaluate("__story.back()")
        back = p.info()
        assert (back["scene"], back["cut"], back["playing"]) == ("a", "travel", False), back
        p.page.wait_for_function("() => !__story.info().cut", timeout=5000)
        # a set of its own is entered by a cut; so is a scene of the world that names one
        p.page.evaluate("__story.go('b', 1)")
        p.page.evaluate("__story.advance()")
        info = p.page.evaluate(after_a_frame)
        assert (info["scene"], info["cut"], info["shots"]) == ("m", "fade", 2), info
        p.page.wait_for_function("() => !__story.info().cut", timeout=5000)
        p.page.evaluate("__story.advance()")
        info = p.page.evaluate(after_a_frame)
        assert (info["scene"], info["cut"], info["shots"]) == ("c", "iris", 2), info
        assert p.messages == [], p.messages
    finally:
        p.close()


@pytest.mark.browser
def test_a_theme_change_repaints_relights_and_switches_the_treatment(browser, lab) -> None:
    p = Page(browser, lab)
    paints = "({ lit: lab.lit.color.getHexString(), accent: lab.accent.color.getHexString(), wire: lab.wire.color.getHexString(), rough: lab.lit.roughness })"
    light = ("({ key: lab.rig.key.color.getHexString(), power: lab.rig.key.intensity, fill: lab.rig.fill.color.getHexString(),"
             " soft: lab.rig.key.shadow.radius, air: lab.rig.fog.color.getHexString(), thick: lab.rig.fog.density,"
             " sky: lab.rig.sky.material.uniforms.top.value.getHexString(), from: lab.rig.direction.toArray() })")
    try:
        p.open()
        assert p.page.evaluate("document.documentElement.dataset.storyTheme") == "paper"
        seen = {}
        for theme, treatment in zip(THEMES, ["grade", "grade", "poster", "halftone", "glyph"]):
            info = _theme(p, theme)
            assert (info["theme"], info["treatment"]) == (theme, treatment), info
            frame, _ = _go(p, "a", 0)
            seen[theme] = {"paints": _lab(p, paints), "light": _lab(p, light), "frame": frame}
        for i, a in enumerate(THEMES):
            for b in THEMES[i + 1:]:
                assert seen[a]["paints"] != seen[b]["paints"], (a, b)  # the paints took the theme's colours
                assert {k: seen[a]["light"][k] for k in ("key", "fill", "air", "sky")} != {k: seen[b]["light"][k] for k in ("key", "fill", "air", "sky")}, (a, b)
                assert seen[a]["light"]["from"] != seen[b]["light"]["from"], (a, b)  # this rig leaves the light where the theme puts it
                assert _changed(seen[a]["frame"], seen[b]["frame"]) > 0.1, (a, b)
        # the prints. A poster is flat colours: a handful of them cover the picture, and a painted surface is exactly
        # its paint where the light falls on it (the block is `lit`, the marker `accent`).
        flat = seen["poster"]["frame"]
        counts = np.unique(flat.reshape(-1, 3), axis=0, return_counts=True)[1]
        assert np.sort(counts)[-10:].sum() > 0.93 * counts.sum(), np.sort(counts)[-12:]
        assert _is(flat, seen["poster"]["paints"]["lit"]) > 0.005 and _is(flat, seen["poster"]["paints"]["accent"]) > 0.001
        # A print of dots or of characters has two inks: every pixel is the paper, the theme's ink or the accent's
        # (or between the paper and one of them, at a dot's edge), and what is painted in the accent is in the accent's.
        for theme in ("halftone", "glyph"):
            paper, ink, accent = seen[theme]["light"]["sky"], seen[theme]["paints"]["wire"], seen[theme]["paints"]["accent"]
            frame = seen[theme]["frame"]
            assert _off_inks(frame, paper, [ink, accent]) < 0.01, theme
            assert _in_ink(frame, paper, accent, ink) > 0.0005, theme  # the marker, in the second ink
            assert _in_ink(frame, paper, ink, accent) > 0.003, theme   # and the rest in the first
        # the numbers a theme carries: a poster's shadows are hard and its air is clear
        assert seen["poster"]["light"]["soft"] == 0 and seen["poster"]["light"]["thick"] == 0
        assert seen["paper"]["light"]["soft"] > 1 and seen["paper"]["light"]["thick"] > 0
        assert seen["poster"]["paints"]["rough"] == 1 and seen["ink"]["paints"]["rough"] < 1
        # the key and the fill are made from the lit colour and its shade: together they are white light
        for theme in THEMES:
            key, fill = (int(seen[theme]["light"][k], 16) for k in ("key", "fill"))
            assert key != 0xFFFFFF and fill != 0, theme

        # a name that is no theme is the default one; back in a theme the picture is the picture it was
        assert _theme(p, "nonsense")["theme"] == "paper"
        assert _theme(p, "ink")["theme"] == "ink"
        assert _same(_go(p, "a", 0)[0], seen["ink"]["frame"])

        # the colours are the page's: a token the CSS gives is taken, in whatever notation; one it leaves out stays
        before = _lab(p, paints)
        p.page.add_style_tag(content='html[data-story-theme="ink"] { --lit: rgb(18, 52, 86); --accent: hsl(120 100% 25%); --paper-2: #445566; }'
                                     ' html[data-story-theme="poster"] { --lit: #abcdef; --shade: #123123; }')
        assert _theme(p, "paper")["theme"] == "paper"
        assert _theme(p, "ink")["theme"] == "ink"
        after = _lab(p, paints)
        assert after["lit"] == "123456" and after["accent"] == "008000", after
        assert after["wire"] == before["wire"]  # --ink was not touched
        assert _changed(_go(p, "a", 0)[0], seen["ink"]["frame"]) > 0.1
        assert _theme(p, "poster")["theme"] == "poster" and _lab(p, paints)["lit"] == "abcdef"
        assert p.messages == [], p.messages
    finally:
        p.close()


@pytest.mark.browser
def test_each_mechanism_is_posed_and_gives_its_number_back(browser, lab) -> None:
    p = Page(browser, lab)
    numbers = """({
      shown: lab.m.f.mesh.count, first: lab.m.f.at(0).toArray(), last: lab.m.f.at(199).toArray(), size: lab.m.f.sizeOf(0),
      grown: lab.grown, upright: lab.m.fr.mesh.instanceMatrix.array[8 * 16 + 5], frame: lab.m.fr.size,
      reached: lab.m.ru.reached, ticks: lab.m.ru.shown, of: lab.m.ru.ticks,
      raised: lab.m.st.raised, marked: lab.m.st.group.children[0].count, plain: lab.m.st.group.children[1].count,
      slow: lab.m.sm.each[0].at(0).toArray(), fast: lab.m.sm.each[1].at(0).toArray(), gone: lab.m.sm.each.map((s) => s.gone(1)),
      tops: Array.from(lab.m.ba.tops), heights: lab.m.ba.heights, draws: [lab.m.f.mesh, lab.m.fr.mesh, lab.m.ru.mesh].every((m) => m.isInstancedMesh),
    })"""
    try:
        p.open()
        got = {}
        for x, t in [(0, 0), (0.5, 0), (1, 0), (1, 1)]:
            info = p.page.evaluate(f"__story.at('m', 0, {x}, {t})")
            got[x, t] = _lab(p, numbers)
            assert info["scene"] == "m" and info["calls"] < 40, info
        none, half, full, later = got[0, 0], got[0.5, 0], got[1, 0], got[1, 1]
        assert all(g["draws"] for g in got.values())
        # field: a count. The first share x of them is shown; a morph moves every one between two layouts.
        assert (none["shown"], half["shown"], full["shown"]) == (0, 100, 200)
        assert none["first"] == pytest.approx([-5, 0.2, 0]) and none["size"] == pytest.approx(0.2)
        assert full["size"] == pytest.approx(0.1) and 4 <= full["first"][1] <= 5 and abs(full["first"][0]) <= 0.5
        assert none["first"][1] < half["first"][1] < full["first"][1]
        way = [(half[k][1] - none[k][1]) / (full[k][1] - none[k][1]) for k in ("first", "last")]
        assert way[0] > 0.8 and way[1] < 0.2, way  # they go in turn: the first has nearly arrived, the last has barely set off
        # frame: an extent. The base is drawn, then the uprights rise to the box's height.
        assert none["grown"] == [0, 0, 0] and full["grown"] == [1, 1, 1] and half["grown"][0] == 1 and half["grown"][2] == 0
        assert full["frame"] == [2, 3, 1] and full["upright"] == pytest.approx(3 + 0.05, abs=1e-6)
        assert half["upright"] == pytest.approx(3 * half["grown"][1] + 0.05, abs=1e-6) and 0 < half["grown"][1] < 1
        # ruler: a length in metres, a tick each metre
        assert (none["reached"], half["reached"], full["reached"]) == (0, 4, 8)
        assert (none["ticks"], half["ticks"], full["ticks"], full["of"]) == (0, 5, 9, 9)
        # stack: a part of a whole. Three of ten are marked; half of them stand at one half.
        assert (full["marked"], full["plain"]) == (3, 7) and (none["raised"], half["raised"], full["raised"]) == (0, 5, 10)
        # streams: two rates. After a second each speck has gone its speed in metres, along its direction.
        assert full["gone"] == [0.5, 2]
        assert later["slow"][1] - full["slow"][1] == pytest.approx(0.5, abs=1e-5) and later["slow"][0] == pytest.approx(full["slow"][0])
        moved = (later["fast"][0] - full["fast"][0]) % 4  # it comes round again at the end of its stretch
        assert moved == pytest.approx(2, abs=1e-5) and later["fast"][1] == pytest.approx(full["fast"][1])
        # bars: a few numbers compared. Their heights are the numbers; they rise in turn.
        assert full["heights"] == [0.5, 1, 2, 1.5] and full["tops"] == pytest.approx([0.5, 1, 2, 1.5])
        assert none["tops"] == [0, 0, 0, 0] and half["tops"][0] == pytest.approx(0.5) and half["tops"][3] == 0
        # and the bench is a picture: something of every mechanism shows, and the beat moves it
        p.page.evaluate("__story.at('m', 0, 0.3, 0)")
        early = _frame(p)
        p.page.evaluate("__story.at('m', 0, 1, 0)")
        end = _frame(p)
        assert _shows_something(end) > 0.05 and _changed(early, end) > 0.01
        assert p.messages == [], p.messages
    finally:
        p.close()


# --------------------------------------------------------------------------- what makes a part say what it is

# The lab's labels as its scene k makes them: the words, a line's height in metres, the face, the plate's theme colour
# (None: letters alone) and how the lines are aligned.
LABELS = {
    "plain": ("1 km", 0.5, "mono", None, "left"),
    "plate": ("drawer 500", 0.5, "mono", "accent", "left"),
    "title": ("Display", 0.5, "display", "lit", "left"),
    "two": ("two lines\ncentred", 0.3, "mono", "shade", "center"),
}
PAD = 0.35  # the padding of a label that names none, in line heights (the contract)


def _tokens(p: Page) -> dict[str, str]:
    """The theme's colours as the page's CSS has them now, each 'rrggbb'."""
    return p.page.evaluate("(() => { const css = getComputedStyle(document.documentElement); return Object.fromEntries("
                           "['paper', 'paper-2', 'ink', 'accent', 'lit', 'shade'].map((t) => [t, css.getPropertyValue('--' + t).trim().slice(1)])); })()")


def _tone(colour: str) -> float:
    """WCAG's relative luminance of a colour 'rrggbb'."""
    c = _rgb(colour) / 255
    return float(np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4) @ np.array([0.2126, 0.7152, 0.0722]))


def _reads(a: str, b: str) -> float:
    """WCAG's contrast ratio of two colours: how well type in one reads on the other."""
    light, dark = sorted((_tone(a), _tone(b)), reverse=True)
    return (light + 0.05) / (dark + 0.05)


def _reads_on(colours: dict[str, str], ground: str) -> str:
    """Which of a theme's ink and its paper reads better on one of its colours, as 'rrggbb'."""
    return max((colours["ink"], colours["paper"]), key=lambda c: _reads(c, colours[ground]))


def _cut(frame: np.ndarray, place: list[float], grow: int = 0) -> np.ndarray:
    """The part of a picture at a place ([left, top, right, bottom] as shares of the frame, as the lab's place()
    gives it), `grow` pixels larger all round (smaller, when negative)."""
    h, w = frame.shape[:2]
    return frame[max(round(place[1] * h) - grow, 0):round(place[3] * h) + grow, max(round(place[0] * w) - grow, 0):round(place[2] * w) + grow]


def _rim(part: np.ndarray, width: int = 3) -> np.ndarray:
    """The outermost `width` pixels of a part of a picture, all the way round."""
    return np.concatenate([part[:width].reshape(-1, 3), part[-width:].reshape(-1, 3), part[width:-width, :width].reshape(-1, 3),
                           part[width:-width, -width:].reshape(-1, 3)])[None]


def _hue_of(frame: np.ndarray, colour: str, least: float = 40) -> np.ndarray:
    """Which pixels of a picture are in a colour's hue: `least` levels or more from grey, on that colour's side (a
    surface painted in it, lit or in shade, and nothing grey)."""
    px, c = frame.reshape(-1, 3).astype(np.float64), _rgb(colour)
    from_grey, side = px - px.mean(axis=1, keepdims=True), (c - c.mean()) / np.linalg.norm(c - c.mean())
    along = from_grey @ side
    return ((along > least) & (along > 0.9 * np.linalg.norm(from_grey, axis=1))).reshape(frame.shape[:2])


def _label(p: Page, name: str) -> dict:
    """One of the lab's labels as it is now: its size in metres, how many pixels wide its texture is, its type's
    colour 'rrggbb', whether it casts a shadow, and its place in the picture."""
    return _lab(p, f"(({{ userData: u, material: m, castShadow }}) => ({{ width: u.width, height: u.height, texels: m.map.image.width,"
                   f" type: m.color.getHexString(), casts: castShadow,"
                   f" place: lab.k.place(lab.k.{name}, -u.width / 2, -u.height / 2, 0, u.width / 2, u.height / 2, 0) }}))(lab.k.{name})")


# The page's own setting of some words: an element in one of the theme's faces (theme.css's tokens; the display face
# with the style and the case the page gives it), white on black, with a label's padding round the words. It resolves,
# when the face is there, with how wide the words are in ems of the type (measured large: at a small size a browser
# rounds each letter's width), and leaves the element up at `px` pixels to the line for a photograph.
SET_BY_PAGE = """async ([text, face, weight, px, pad, align]) => {
  const e = document.body.appendChild(document.createElement('div'));
  e.id = 'set-by-page';
  e.textContent = text;
  e.style.cssText = `position: fixed; left: 0; top: 0; z-index: 99999; background: #000; color: #fff; white-space: pre; text-align: ${align};`
    + ` padding: ${pad}em; font: ${weight} ${px}px/1.2 var(--font-${face});`
    + (face === 'display' ? ' font-style: var(--style-display); text-transform: var(--case-display);' : '');
  e.style.fontSize = '200px';
  e.getBoundingClientRect();
  await document.fonts.ready;
  const wide = e.getBoundingClientRect().width / 200 - 2 * pad;
  e.style.fontSize = px + 'px';
  return wide;
}"""


def _set_by_page(p: Page, text: str, face: str, px: float, align: str = "left", weight: int = 600) -> tuple[float, np.ndarray]:
    """(how wide the page sets the words in one of its faces, in ems; a picture of them at `px` pixels to the line: 0
    where there is no type .. 1 where there is). 600 is the weight of a label that names none."""
    from PIL import Image

    wide = p.page.evaluate(SET_BY_PAGE, [text, face, weight, px, PAD, align])
    png = p.page.locator("#set-by-page").screenshot()
    p.page.evaluate("document.getElementById('set-by-page').remove()")
    return wide, np.asarray(Image.open(io.BytesIO(png)).convert("L")).astype(np.float64) / 255


def _alike(a: np.ndarray, b: np.ndarray, across: int = 3, down: int = 10) -> float:
    """How alike two pictures of type are (each 0 where there is none .. 1), -1..1: their correlation at the best of
    the small shifts of one against the other (they were set by two hands: a baseline may lie a few pixels apart).
    The same words in the same face give 0.9 and more; other words, or the same words mirrored or upside down, 0.7
    at most."""
    h, w = min(a.shape[0], b.shape[0]) - 2 * down, min(a.shape[1], b.shape[1]) - 2 * across

    def middle(m: np.ndarray, dy: int = 0, dx: int = 0) -> np.ndarray:
        part = m[(m.shape[0] - h) // 2 + dy:, (m.shape[1] - w) // 2 + dx:][:h, :w]
        return part - part.mean()

    x, best = middle(a), -1.0
    for dy in range(-down, down + 1):
        for dx in range(-across, across + 1):
            y = middle(b, dy, dx)
            best = max(best, float((x * y).sum() / (np.sqrt((x * x).sum() * (y * y).sum()) or 1.0)))
    return best


@pytest.mark.browser
def test_a_label_is_its_words_in_the_pages_type_on_a_plate_as_large_as_they_are(browser, lab) -> None:
    p = Page(browser, lab)
    try:
        p.open()
        _lab(p, "lab.k.kit.faces()")
        frame, info = _go(p, "k", 0)
        assert info["theme"] == "paper"  # a print that shows a colour which is not lit exactly as it is
        colours = _tokens(p)
        for name, (text, height, face, ground, align) in LABELS.items():
            label = _label(p, name)
            part = _cut(frame, label["place"])
            # Its colours are the theme's and no others. Letters alone are the theme's ink, which reads on its paper
            # (behind them is the sky, which is the page's paper). On a plate they are whichever of the ink and the
            # paper reads on the plate: a theme's ink is chosen for its paper, and on its accent may hardly show.
            type_, on = (_reads_on(colours, ground), colours[ground]) if ground else (colours["ink"], colours["paper"])
            assert label["type"] == type_, (name, label["type"])
            assert _is(part, type_, 4) > 0.02 and _off_inks(part, on, [type_]) < 0.01, name
            assert not label["casts"], name  # a sign turned to the camera, the light behind it, would lay a slab of shadow on the set
            if ground:
                # the plate is as large as the label says it is: it fills its place in the picture and ends there
                assert _is(part, on, 4) > 0.7, name
                assert _is(_rim(_cut(frame, label["place"], -2)), on, 4) > 0.98 and _is(_rim(_cut(frame, label["place"], 5)), on, 4) < 0.02, name
            # The words are the label's, the right way up and round, in the page's own type: the picture of them is
            # the picture of the same words set by the page in that face, and they are as wide, to a pixel or so of
            # the label's texture. A deck's labels are part of its typography: one in another face than the slide's,
            # or on a plate cut for another face's letters, is seen at once.
            line = (label["place"][3] - label["place"][1]) * frame.shape[0] * height / label["height"]
            wide, by_page = _set_by_page(p, text, face, line, align)
            assert _alike(_inked(part, on, type_)[1].reshape(part.shape[:2]), by_page) > 0.8, name
            assert abs(label["width"] / height - 2 * PAD - wide) <= 1.5 * label["width"] / height / label["texels"], name
            if "\n" not in text:  # one line is a line high, and the padding
                assert label["height"] / height == pytest.approx(1 + 2 * PAD, abs=0.02), name
        # A second line makes a label taller by about a line (its leading) and no wider, and the padding is in line
        # heights: a label is sized by saying how tall its type is, and takes the room its words need.
        one, two, bare, padded = _lab(p, r"""[['two lines', {}], ['two lines\ncentred', {}], ['two lines', { pad: 0 }], ['two lines', { pad: 1 }]]
          .map(([text, options]) => lab.k.kit.label(text, { height: 0.3, ...options }).userData).map((u) => [u.width / 0.3, u.height / 0.3])""")
        assert two[0] == pytest.approx(one[0], abs=0.02) and 1 <= two[1] - one[1] <= 1.5, (one, two)
        assert bare[1] == pytest.approx(1, abs=0.02) and [padded[k] - bare[k] for k in (0, 1)] == pytest.approx([2, 2], abs=0.03), (bare, padded)
        # A label made while its face was still on its way ends the same as one made once it has come. The lab's were
        # made as the page loaded, before the weight they are set in had been fetched: a deck's first picture must
        # not show its labels in whatever face the machine had to hand.
        assert _lab(p, "(() => { const now = lab.k.kit.label('drawer 500', { height: 0.5, ground: 'accent' }), then = lab.k.plate;"
                       " return now.userData.width === then.userData.width && now.material.map.image.toDataURL() === then.material.map.image.toDataURL(); })()")
        assert p.messages == [], p.messages
    finally:
        p.close()


@pytest.mark.browser
def test_a_label_follows_the_theme_and_its_type_reads_on_its_plate_in_every_theme(browser, lab) -> None:
    p = Page(browser, lab)
    show = "(() => {{ for (const name of ['plain', 'plate', 'title', 'two']) lab.k[name].visible = {}; }})()"
    try:
        p.open()
        _lab(p, "lab.k.kit.faces()")
        first, _ = _go(p, "k", 0)
        sets = {}
        for theme in THEMES:
            assert _theme(p, theme)["theme"] == theme
            _lab(p, "lab.k.kit.faces()")  # the theme may set its display type in another face, still on its way
            frame, _ = _go(p, "k", 0)
            _lab(p, show.format("false"))
            without, _ = _go(p, "k", 0)
            _lab(p, show.format("true"))
            colours = _tokens(p)
            for name, (_, _, _, ground, _) in LABELS.items():
                label = _label(p, name)
                part = _cut(frame, label["place"])
                # It is in the picture in every print (dots and characters too): with the labels away, a twentieth
                # of its place or more is another picture.
                assert _differs(part, _cut(without, label["place"])) > 0.05, (theme, name)
                # Its type took the new theme's colour: the ink for letters alone, and on a plate whichever of the
                # ink and the paper reads on it (in `ink` and `glyph` the ink is as light as the paint that sets
                # are made of, and on a plate of that paint it would not show).
                assert label["type"] == (_reads_on(colours, ground) if ground else colours["ink"]), (theme, name, label["type"])
                if theme == "poster":  # a print of flat colours: in the picture they are the new theme's, exactly
                    assert _is(part, label["type"], 4) > 0.02 and (ground is None or _is(part, colours[ground], 4) > 0.7), name
            # The label in the display face is set again in the theme's own (an italic serif in `ink`, capitals in
            # `poster`): it is as wide as the page now sets the word, and its plate with it.
            title, (text, height, face, ground, _) = _label(p, "title"), LABELS["title"]
            part = _cut(frame, title["place"])
            sets[theme], by_page = _set_by_page(p, text, face, part.shape[0] * height / title["height"])
            assert abs(title["width"] / height - 2 * PAD - sets[theme]) <= 1.5 * title["width"] / height / title["texels"], theme
            if theme == "poster":
                assert _alike(_inked(part, colours[ground], title["type"])[1].reshape(part.shape[:2]), by_page) > 0.8
        assert len({round(wide, 1) for wide in sets.values()}) >= 3, sets  # the themes' display faces are not one face
        # and back in the first theme the picture is the picture it was
        assert _theme(p, "paper")["theme"] == "paper"
        _lab(p, "lab.k.kit.faces()")
        assert _same(_go(p, "k", 0)[0], first)
        assert p.messages == [], p.messages
    finally:
        p.close()


@pytest.mark.browser
def test_a_face_that_arrives_late_brings_a_frame_though_the_beat_is_held(browser, lab) -> None:
    # A face for the test to keep back: one of the build's own that has Latin letters, under a name of its own.
    face = next((f for f in sorted((lab / "assets").glob("*.woff2")) if "-latin-" in f.name and "-ext-" not in f.name), None)
    if face is None:
        pytest.skip("this workspace has no font packages: the page has no face that could come late")
    p = Page(browser, lab)
    held = []
    p.ctx.route("**/late-face.woff2", lambda route: held.append(route))  # its request waits until the test lets it through
    try:
        p.open()
        _lab(p, "lab.k.kit.faces()")
        p.page.add_style_tag(content='@font-face { font-family: "Late"; src: url("./late-face.woff2") format("woff2"); }'
                                     ' html[data-story-theme="ink"] { --font-display: "Late", serif; }')
        _go(p, "k", 0)  # a beat shown and held: nothing moves, so nothing is drawn
        # In this theme the page sets its display type in the face that is kept back, and the label in that face is
        # drawn in the stack's next one meanwhile. (No photograph here: the browser will not take one while a face
        # is on its way.)
        with p.page.expect_request("**/late-face.woff2"):
            assert _theme(p, "ink")["theme"] == "ink"
        stood_in, drawn = _label(p, "title")["width"], p.info()["frames"]
        for route in held:
            route.fulfill(status=200, body=face.read_bytes(), headers={"content-type": "font/woff2"})
        # The face is there, the kit has set the label again in it (another face: another width), and two frames'
        # time has passed: with no move of the viewer's, the engine has drawn again. It draws only while something
        # moves, so a label that changed by itself would otherwise show the stand-in face until the next key: on a
        # slow host, for the whole first slide of a talk.
        after = p.page.evaluate("document.fonts.load('600 16px Late', 'Display').then(() => window.__lab.k.kit.faces())"
                                ".then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(__story.info().frames)))))")
        assert abs(_label(p, "title")["width"] / stood_in - 1) > 0.02
        assert after > drawn, "the face came, the label was set in it, and no frame was drawn"
        assert _same(_frame(p), _go(p, "k", 0)[0])  # and what the screen shows is what a move would have brought
        assert p.messages == [], p.messages
    finally:
        p.close()


def _slots(p: Page, n: int) -> list[list[float]]:
    """Where the first n rows of the lab's page of lines are in the picture when nothing has moved them: a row's
    place whether or not a row is in it (the rows run from the page's origin downwards, a row and a gap apart)."""
    pitch = PAGE["rowHeight"] + PAGE["gap"]
    return _lab(p, f"Array.from({{ length: {n} }}, (_, k) => lab.k.place(lab.k.page.group, 0, -(k * {pitch} + {PAGE['rowHeight']}), 0, {PAGE['width']}, -k * {pitch}, 0))")


def _posed(p: Page, pose: str) -> np.ndarray:
    """The lab's picture of its scene k after these calls on its page of lines (the scene's update poses nothing)."""
    _lab(p, f"(({{ page }}) => {{ {pose} }})(lab.k)")
    return _go(p, "k", 0)[0]


@pytest.mark.browser
def test_each_pose_of_lines_changes_the_picture_as_it_says_and_at_follows_a_row(browser, lab) -> None:
    p = Page(browser, lab)
    strings, row, pitch = PAGE["rows"], PAGE["rowHeight"], PAGE["rowHeight"] + PAGE["gap"]
    rows = len(strings)
    try:
        p.open()
        assert _go(p, "k", 0)[1]["theme"] == "paper"
        slots, colours = _slots(p, rows + 3), _tokens(p)
        empty = _posed(p, "page.group.visible = false;")
        _lab(p, "lab.k.page.group.visible = true")

        def there(frame: np.ndarray) -> list[int]:
            """Which of the rows' places hold a row: most of the place is not the sky that is behind the page."""
            return [k for k, slot in enumerate(slots) if _differs(_cut(frame, slot), _cut(empty, slot)) > 0.5]

        def changed(frame: np.ndarray, since: np.ndarray) -> list[int]:
            """Which of the rows' places are another picture than they were."""
            return [k for k, slot in enumerate(slots) if _differs(_cut(frame, slot), _cut(since, slot)) > 0]

        rest = _posed(p, "page.rest();")
        assert there(rest) == list(range(rows))
        # Each row is its own string, in type: it begins where every row's does and is as long as its string has
        # letters (the face is a mono). Rows of grey bars, or a log out of its order, would say nothing.
        ends = []
        for slot in slots[:rows]:
            face = _cut(rest, slot, -3).astype(np.float64)
            columns = np.nonzero((np.abs(face - np.median(face.reshape(-1, 3), axis=0)).max(axis=2) > 50).any(axis=0))[0]
            ends.append((int(columns.min()), int(columns.max()) + 1))
        long, short = max(range(rows), key=lambda k: len(strings[k])), min(range(rows), key=lambda k: len(strings[k]))
        letter = ((ends[long][1] - ends[long][0]) - (ends[short][1] - ends[short][0])) / (len(strings[long]) - len(strings[short]))
        assert max(a for a, _ in ends) - min(a for a, _ in ends) <= 1, ends
        assert [b - a for a, b in ends] == pytest.approx([ends[short][1] - ends[short][0] + (len(s) - len(strings[short])) * letter for s in strings], abs=2), ends

        # grow: the rows arrive one after another from the top, and the call says how many are there in full
        assert _lab(p, "lab.k.page.grow(0)") == 0 and _same(_go(p, "k", 0)[0], empty)
        assert _lab(p, "lab.k.page.grow(0.5)") == rows // 2 and there(_go(p, "k", 0)[0]) == list(range(rows // 2))
        assert _lab(p, "lab.k.page.grow(1)") == rows and _same(_go(p, "k", 0)[0], rest)

        # mark: those rows turn to the mark colour (the accent), and no other row changes
        marked = _posed(p, "page.mark([2, 5]);")
        assert changed(marked, rest) == [2, 5] and there(marked) == list(range(rows))
        assert all(_hue_of(_cut(marked, slots[k], -3), colours["accent"]).mean() > 0.5 for k in (2, 5))

        # shift: the rows from one on move down by so many rows, and where something went in there is room for it
        assert there(_posed(p, "page.rest(); page.shift(3, 2);")) == [0, 1, 2, 5, 6, 7, 8, 9]

        # drop: those rows fall away and fade, and the rest stay as they were
        dropped = _posed(p, "page.rest(); page.drop([6, 7]);")
        assert there(dropped) == list(range(6)) and changed(dropped, rest) == [6, 7]
        falling = _posed(p, "page.drop([6, 7], 0.5);")  # half-way they have left their places and are still to be seen
        assert there(falling) == list(range(6)) and _differs(falling, dropped) > 0.001

        # at(i): where a row's middle is now, in the page's own space, for a pointer or a camera to follow. It goes
        # with the row when rows go in above it (half of the way at half), and a row above them stays.
        at = lambda i: _lab(p, f"lab.k.page.at({i}).toArray()")  # noqa: E731
        assert at(7)[1] < -(7 * pitch + row / 2)  # the row that is falling
        _lab(p, "lab.k.page.rest()")
        assert at(0)[:2] == pytest.approx([PAGE["width"] / 2, -row / 2]) and at(3)[1] == pytest.approx(-(3 * pitch + row / 2))
        frame = _posed(p, "page.mark([3]); page.shift(3, 2);")
        assert at(3)[1] == pytest.approx(-(5 * pitch + row / 2)) and at(2)[1] == pytest.approx(-(2 * pitch + row / 2))
        # and a pointer put there is on the row: the marked row's middle in the picture is where at(3) lies in it
        h, w = frame.shape[:2]
        page = [slots[0][0], slots[0][1], slots[-1][2], slots[-1][3]]
        ys, xs = np.nonzero(_hue_of(_cut(frame, page, 8), colours["accent"]))
        point = _lab(p, "lab.k.place(lab.k.page.group, ...lab.k.page.at(3).toArray())")
        assert [round(page[0] * w) - 8 + (xs.min() + xs.max() + 1) / 2, round(page[1] * h) - 8 + (ys.min() + ys.max() + 1) / 2] == pytest.approx([point[0] * w, point[1] * h], abs=2)
        _lab(p, "lab.k.page.shift(3, 2, 0.5)")
        assert at(3)[1] == pytest.approx(-(4 * pitch + row / 2))
        assert p.messages == [], p.messages
    finally:
        p.close()


@pytest.mark.browser
def test_the_poses_of_lines_are_absolute_and_its_rows_follow_the_theme(browser, lab) -> None:
    p = Page(browser, lab)
    try:
        p.open()
        rest = _posed(p, "page.rest();")
        # A pose is a function of what it is given: the same four calls give the same picture when they are made
        # again on the page as they left it, and when they are made, in another order, after other poses. A scene's
        # update calls them with functions of the beat's progress, forwards, backwards and from anywhere (a hash, the
        # overview, the check's photograph of one beat): a pose that added to the last one would show a beat
        # differently each time it was reached.
        pose = "page.grow(0.75); page.mark([1, 4]); page.shift(3, 1, 0.5); page.drop([5], 0.4);"
        direct = _posed(p, "page.rest(); " + pose)
        twice = _posed(p, pose)
        after = _posed(p, "page.grow(0.2); page.mark([0, 6], 0.5); page.shift(1, 3); page.drop([2, 3], 0.9);"
                          " page.drop([5], 0.4); page.shift(3, 1, 0.5); page.mark([1, 4]); page.grow(0.75);")
        assert _differs(direct, rest) > 0.02
        assert _same(direct, twice) and _same(direct, after), (int(np.abs(direct - twice).max()), int(np.abs(direct - after).max()))
        assert _same(_posed(p, "page.rest();"), rest)  # and rest() undoes all four
        # The rows take a new theme's colours by themselves, in a scene that does not pose them again: the marked row
        # is the new accent, the others the new paint that sets are made of, and each row's type whichever of the
        # theme's ink and paper reads on it (a flat print: the colours exactly).
        slots = _slots(p, len(PAGE["rows"]))
        _posed(p, "page.mark([2]);")
        assert _theme(p, "poster")["theme"] == "poster"
        frame, colours = _frame(p), _tokens(p)
        for k, slot in enumerate(slots):
            part, paint = _cut(frame, slot, -3), "accent" if k == 2 else "lit"
            assert _is(part, colours[paint], 4) > 0.5 and _is(part, _reads_on(colours, paint), 4) > 0.005, (k, paint)
        assert p.messages == [], p.messages
    finally:
        p.close()


@pytest.mark.browser
def test_a_page_of_no_lines_is_built_and_posed_like_any_other_and_draws_nothing(browser, lab) -> None:
    p = Page(browser, lab)
    try:
        p.open()
        before = _go(p, "k", 0)[0]
        # A list that grows is given what it has so far, and a list laid out over two pages (as the drawers
        # example lays out its looks) has nothing for its second page while it is short. Such a page is a page:
        # if making it threw, the world that makes it would fail and the deck would fall back to its article.
        got = _lab(p, """(({ kit, lines, scene }) => { const page = lines(kit, { rows: [] }); scene.add(page.group);
          const shown = [page.grow(0), page.grow(0.5), page.grow(1)];
          page.mark([0]); page.shift(0, 2, 0.5); page.drop([0], 0.5); page.rest();
          return { rows: page.rows, shown, draws: page.group.children.map((mesh) => mesh.count), at: page.at(0).toArray() }; })(lab.k)""")
        assert (got["rows"], got["shown"], got["draws"]) == (0, [0, 0, 0], [0, 0]), got
        assert got["at"][:2] == pytest.approx([1.5, -0.1]), got  # where its first row would be: a pointer has a place to wait
        assert _same(_go(p, "k", 0)[0], before)
        assert _theme(p, "ink")["theme"] == "ink"  # and it takes a change of theme as any page does
        assert p.messages == [], p.messages
    finally:
        p.close()


@pytest.mark.browser
def test_lines_refuses_a_colour_the_theme_has_not_as_the_kit_does(browser, lab) -> None:
    p = Page(browser, lab)

    def made(call: str) -> str:
        """'made', or what the call threw."""
        return _lab(p, f"(({{ kit, lines }}) => {{ try {{ {call}; return 'made'; }} catch (e) {{ return e.message; }} }})(lab.k)")

    try:
        p.open()
        # A colour is named by a word, and a word is misspelt. Every entry of the kit that takes one says so where
        # it was written; a page of lines that took 'inc' for its type without a word would be set in a colour
        # nobody chose (and with paint: 'lit2', white), and the deck's author would look for the fault in the theme.
        assert made("kit.paint('inc')") == 'no theme colour "inc"'
        for options, wrong in [("ink: 'inc'", "inc"), ("paint: 'lit2'", "lit2"), ("paint: 'lit2', ink: 'ink'", "lit2"), ("mark: 'acent'", "acent"),
                               ("mark: 'acent', ink: 'ink'", "acent")]:
            assert made(f"lines(kit, {{ rows: ['a', 'b'], {options} }})") == f'no theme colour "{wrong}"', options
        assert made("lines(kit, { rows: ['a', 'b'], paint: 'shade', ink: 'paper', mark: 'accent-2' })") == "made"  # what the theme has is taken
        assert p.messages == [], p.messages
    finally:
        p.close()


# What a block is made of, as numbers: its bounds' size and their middle, how many points and triangles it has, how
# many of the points lie on an edge of its bounds (on two of their faces at once), how far short of the bounds' edges
# its flat front stops, where it stands, and whether it casts and takes shadow.
MADE = """(mesh) => { const g = mesh.geometry, at = g.attributes.position; g.computeBoundingBox();
  const size = g.boundingBox.max.clone().sub(g.boundingBox.min).toArray(), half = size.map((s) => s / 2), flat = [0, 0]; let edge = 0;
  for (let i = 0; i < at.count; i++) { const v = [at.getX(i), at.getY(i), at.getZ(i)], on = v.map((c, k) => Math.abs(Math.abs(c) - half[k]) < 1e-6);
    if (on.filter(Boolean).length > 1) edge++;
    if (on[2]) { flat[0] = Math.max(flat[0], Math.abs(v[0])); flat[1] = Math.max(flat[1], Math.abs(v[1])); } }
  return { size, middle: g.boundingBox.max.clone().add(g.boundingBox.min).toArray(), points: at.count, triangles: (g.index ?? at).count / 3, edge,
    bevel: [half[0] - flat[0], half[1] - flat[1]], at: mesh.position.toArray(), shadow: [mesh.castShadow, mesh.receiveShadow] }; }"""


@pytest.mark.browser
def test_a_block_has_rounded_edges_and_a_glow_is_its_colour_whatever_the_light(browser, lab) -> None:
    p = Page(browser, lab)
    try:
        p.open()
        frame, info = _go(p, "k", 0)
        assert info["theme"] == "paper"
        # A block is a box of the size asked for, about the point it was given, casting and taking shadow as every
        # part does, with its edges turned: no point of it lies on an edge of its bounds (every point of a box
        # does), and its flat faces stop a bevel short of them. The bevel is in metres; a twentieth of the least
        # side when none is asked for, so every made thing has an edge that catches a line of light; and never
        # more than half the least side (a pill), whatever is asked, so the block keeps its size.
        made = {name: _lab(p, f"({MADE})({mesh})") for name, mesh in {
            "block": "lab.k.block", "slab": "lab.k.slab", "pill": "lab.k.kit.block(1, 0.4, 0.2, lab.k.lit, 0, 0, 0, { bevel: 5 })",
            "box": "lab.k.kit.box(1.2, 0.8, 0.6, lab.k.lit, -4, 0.4, 0)"}.items()}
        for name, size, bevel in [("block", [1.2, 0.8, 0.6], 0.1), ("slab", [1, 0.5, 0.25], 0.25 / 20), ("pill", [1, 0.4, 0.2], 0.1)]:
            m = made[name]
            assert m["size"] == pytest.approx(size, abs=1e-6) and m["middle"] == pytest.approx([0, 0, 0], abs=1e-6), (name, m)
            assert m["bevel"] == pytest.approx([bevel, bevel], abs=1e-6) and m["edge"] == 0 and m["points"] > made["box"]["points"], (name, m)
        assert made["box"]["edge"] == made["box"]["points"] and made["box"]["bevel"] == [0, 0], made["box"]
        assert made["block"]["at"] == made["box"]["at"] == [-4, 0.4, 0] and made["block"]["shadow"] == made["box"]["shadow"] == [True, True]
        # What a block costs is what the kit says it costs: a deck may draw a thousand of them. An edge is turned in
        # as few steps as its outline needs to look round (the light goes round it by the surface's normals, however
        # few flats it has): with the default bevel a block is 108 triangles at most, nine boxes; with a bevel of a
        # sixth of its side 300; and only a pill, whose outline is all bevel, takes the 972 of a finely turned one.
        triangles = {name: m["triangles"] for name, m in made.items()}
        assert triangles["box"] == 12 < triangles["slab"] <= 108 < triangles["block"] <= 300 < triangles["pill"] <= 972, triangles

        # A glow is its colour everywhere, whatever light or shadow falls on it: a lamp, a screen, a lit edge is
        # read as giving light because no side of it is darker. A paint of the same colour in its place, under the
        # same light, is that colour nowhere (the key does not fall squarely on any side of it).
        strip = _lab(p, "(({ strip, place }) => { strip.geometry.computeBoundingBox(); const b = strip.geometry.boundingBox;"
                        " return place(strip, ...b.min.toArray(), ...b.max.toArray()); })(lab.k)")
        colours = _tokens(p)
        assert _is(_cut(frame, strip, -2), colours["accent"], 4) > 0.98
        _lab(p, "lab.k.strip.material = lab.k.kit.paint('accent')")
        assert _is(_cut(_go(p, "k", 0)[0], strip, -2), colours["accent"], 4) < 0.1
        # with a strength above 1 it is brighter than any painted surface: nowhere darker than the paint fully lit
        _lab(p, "lab.k.strip.material = lab.k.hot")
        assert (_cut(_go(p, "k", 0)[0], strip, -2) >= _rgb(colours["lit"]) - 4).all(axis=2).mean() > 0.98
        # It follows the theme, and every print shows it as lit: the colour itself where a print shows colours (to
        # within the grading in `ink`: a tenth of the way to its two inks, and grain), the paint fully lit in a
        # flat print though it is brighter than that, and the accent's own ink in a print of two inks.
        for theme in THEMES[1:]:
            assert _theme(p, theme)["theme"] == theme
            frame, colours = _frame(p), _tokens(p)
            if theme == "poster":
                assert _is(_cut(frame, strip, -2), colours["lit"], 4) > 0.98
            _lab(p, "lab.k.strip.material = lab.k.glow")
            frame = _go(p, "k", 0)[0]
            if theme in ("halftone", "glyph"):
                assert _in_ink(_cut(frame, strip), colours["paper"], colours["accent"], colours["ink"]) > 0.2, theme
            else:
                assert _is(_cut(frame, strip, -2), colours["accent"], 24 if theme == "ink" else 4) > 0.98, theme
            _lab(p, "lab.k.strip.material = lab.k.hot")
        assert p.messages == [], p.messages
    finally:
        p.close()


# --------------------------------------------------------------------------- the second example: "Find it in ten looks"


@pytest.fixture(scope="module")
def drawers(tmp_path_factory) -> Path:
    """The example about a software claim as shipped (the starter with examples/drawers laid over it), built with the
    workspace's Vite."""
    return _vite_build(_project(tmp_path_factory.mktemp("drawers"), DRAWERS))


@pytest.fixture(scope="module")
def film(tmp_path_factory) -> Path:
    """The example film as shipped (the starter with examples/film laid over it), built with the workspace's Vite."""
    return _vite_build(_project(tmp_path_factory.mktemp("film"), FILM))


# The most triangles a frame of the drawers example may draw. It draws 250,552 at its heaviest (a thousand drawers of
# 108, twice with the shadow pass, and the room), which is what the starter's own deck draws (260,444).
DRAWERS_TRIANGLES = 300_000


def _shown(frame: np.ndarray) -> float:
    """How much of a picture shows something, as check_site measures it when it names a deck's frame that is mostly
    empty (``canvas_content``: what differs from the picture's commonest colour, at an eighth of its size)."""
    from PIL import Image

    from antigravity3d.deliver.site_check import canvas_content

    png = io.BytesIO()
    Image.fromarray(frame.astype(np.uint8)).save(png, "PNG")
    return canvas_content(png.getvalue())


@pytest.mark.browser
@pytest.mark.parametrize("viewport", [DESKTOP, PHONE], ids=["desktop", "phone"])
def test_the_drawers_example_boots_and_every_beat_changes_the_picture_and_fills_a_sixth_of_the_frame(browser, drawers, viewport) -> None:
    p = Page(browser, drawers, viewport=viewport)
    try:
        state = p.open()
        assert state["mode"] == "webgl", state
        assert [(s["id"], s["beats"]) for s in state["scenes"]] == _html_scenes(DRAWERS / "index.html") == [("cabinet", 2), ("halving", 3)]
        info = state["info"]
        assert (info["scene"], info["beat"], info["form"], info["theme"], info["layout"], info["treatment"]) == ("cabinet", 0, "deck", "paper", "left", "grade"), info
        frames, infos = {}, {}
        for scene, beat in _beats(p):
            frames[scene, beat], infos[scene, beat] = _go(p, scene, beat)
        order = list(frames)
        # Every beat is a picture of its own: a slide whose picture stands still is a slide of words.
        change = {after: round(_differs(frames[before], frames[after]), 3) for before, after in zip(order, order[1:])}
        assert min(change.values()) > 0.02, change
        # Its subject is large in the frame, at both shapes: check_site names a deck's frame "mostly empty" under a
        # tenth, and an example is what a deck is copied from, so it stands well clear of that.
        shown = {k: round(_shown(f), 3) for k, f in frames.items()}
        assert min(shown.values()) >= 1 / 6, shown
        # And its colour means something: what is still in play is in the accent. All of the cabinet at first; after
        # the first look half as much of the picture; after four looks little of it. The halving is seen, not said.
        accent = {k: float(_hue_of(f, _tokens(p)["accent"]).mean()) for k, f in frames.items()}
        assert 0.4 < accent["cabinet", 1] / accent["cabinet", 0] < 0.65 and accent["halving", 0] < 0.2 * accent["cabinet", 0], accent
        # It stays light: an example is what a deck is copied from, and a thousand drawers whose edges are each
        # turned in two steps were 650,000 triangles a frame, two and a half times the starter's own deck.
        triangles = {k: i["triangles"] for k, i in infos.items()}
        assert max(triangles.values()) < DRAWERS_TRIANGLES, triangles
        assert not [u for u in p.requested if not u.startswith("http://film.test")], p.requested
        assert p.messages == [], p.messages
        print(f"shows {shown}; changes {change}; draw calls { {k: i['calls'] for k, i in infos.items()} }; triangles {triangles}")
    finally:
        p.close()


@pytest.mark.browser
def test_both_examples_run_in_all_five_themes_without_a_message(browser, drawers, film) -> None:
    # The deck takes each theme's look: every beat is drawn in it, and the picture is that theme's own.
    p = Page(browser, drawers)
    try:
        p.open()
        pictures = {}
        for theme, treatment in zip(THEMES, ["grade", "grade", "poster", "halftone", "glyph"]):
            info = _theme(p, theme)
            assert (info["theme"], info["treatment"]) == (theme, treatment), info
            for scene, beat in _beats(p):
                assert p.page.evaluate(f"__story.go('{scene}', {beat})")["theme"] == theme
            pictures[theme] = _frame(p)  # the last beat: one drawer in the accent in a cabinet in the shade
            assert _shown(pictures[theme]) > 0.01, theme  # check_site's floor: under it a picture shows nothing
        for a, b in [(a, b) for i, a in enumerate(THEMES) for b in THEMES[i + 1:]]:
            assert _changed(pictures[a], pictures[b]) > 0.2, (a, b)
        assert p.messages == [], p.messages
    finally:
        p.close()
    # The film keeps its own treatment and its own two inks, whatever theme the page round it takes.
    p = Page(browser, film)
    try:
        assert p.open()["info"]["theme"] == "ink"
        for theme in THEMES:
            info = _theme(p, theme)
            assert (info["theme"], info["treatment"]) == (theme, "halftone"), info
            for scene, beat in _beats(p):
                assert p.page.evaluate(f"__story.go('{scene}', {beat})")["theme"] == theme
            # (the picture's box ends part of a pixel below the picture: its last row shows the page under it)
            frame = _go(p, "room", 0)[0][:-1]
            assert _shown(frame) > 0.01 and _off_inks(frame, "0b0f17", ["efe4cb"]) < 0.01, theme
        assert p.messages == [], p.messages
    finally:
        p.close()
