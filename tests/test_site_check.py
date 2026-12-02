"""check_site (deliver/site_check.py): the agent's eyes for a website it builds.

Run 1 (benchmarks/results/site_run1) is why it exists: the agent wrote four throw-away Playwright scripts, looked at six
chapter stops and never saw the empty grid between them. The fixtures in tests/fixtures/site_check are one small page
per finding; the tests without a browser hold the parts that need none (facts, pictures, the answer's shape).
"""

from __future__ import annotations

import io
import json
import os
import re
import shutil
import time
import urllib.error
import urllib.request
from pathlib import Path

import numpy as np
import pytest
from PIL import Image

from antigravity3d.deliver import site_check as sc

FIX = Path(__file__).parent / "fixtures" / "site_check"


@pytest.fixture(autouse=True)
def _a_browser_test_runs_only_where_there_is_a_browser(request):
    """The marker alone skips nothing: CI's first job runs every test not marked live or blender, and has no Playwright."""
    if request.node.get_closest_marker("browser"):
        from antigravity3d.adapters.engines.web_three import WebThreeValidator

        if (why := WebThreeValidator()._unavailable()) is not None:
            pytest.skip(why)


def test_without_a_browser_the_answer_says_not_checked_and_nothing_about_the_site(tmp_path, monkeypatch):
    from antigravity3d.adapters.engines.web_three import WebThreeValidator

    monkeypatch.setattr(WebThreeValidator, "_unavailable", lambda self: "web_three needs the Python 'playwright' package")
    text = sc.check_site(str(site(tmp_path, "careful")), out_dir=tmp_path / "out").text()
    assert text.startswith("NOT CHECKED: No browser to look with: web_three needs the Python 'playwright' package.")
    assert "broken" not in text and "SITE CHECKED" not in text


def site(tmp_path: Path, name: str) -> Path:
    """A fixture copied into its own folder with the shared gl.js, as a built site would be."""
    dest = tmp_path / "sites" / name
    shutil.copytree(FIX / name, dest)
    shutil.copy(FIX / "gl.js", dest / "gl.js")
    return dest


def jpeg(a: np.ndarray) -> bytes:
    buf = io.BytesIO()
    Image.fromarray(a.astype(np.uint8)).save(buf, "JPEG", quality=90)
    return buf.getvalue()


# --------------------------------------------------------------------------- without a browser


def test_numbers_are_read_as_numbers():
    got = [(v, d, u) for v, d, u, _ in sc._numbers("1,234 tokens in 12.5 ms, 99.82% kept, 1 815 768 turns")]
    assert got == [(1234.0, 0, "tokens"), (12.5, 1, "ms"), (99.82, 2, "%"), (1815768.0, 0, "turns")]
    assert sc._number_matches(20001, sc._numbers("20,001 lines"))
    assert sc._number_matches(0.37, sc._numbers("37 %"))            # a fraction shown as a percentage
    assert sc._number_matches(1815768, sc._numbers("1.8 M"))        # rounded to what is shown
    assert not sc._number_matches(20001, sc._numbers("19,999"))
    assert not sc._number_matches(1815768, sc._numbers("1.7 M"))


def test_a_fact_is_checked_against_its_source(tmp_path):
    src = tmp_path / "src"
    (src / "eval").mkdir(parents=True)
    (src / "eval" / "run.json").write_text(json.dumps({"runs": [{"tokens": 302628}], "name": "field needle", "ok": True}))
    (src / "eval" / "digest.txt").write_text("header\n  line one\n    line two\nfooter\n")
    (src / "README.md").write_text("Capture once,\nretrieve the line that matters.\n")
    check = lambda s, text: sc.check_fact(s, text, src)  # noqa: E731
    assert check("eval/run.json#/runs/0/tokens", "302,628") is None
    assert "holds '302628'" in check("eval/run.json#/runs/0/tokens", "302,629")
    assert check("eval/run.json#/name", "the field needle run") is None
    # a string value: all of it, or one unbroken passage long enough not to be there by chance (run 2: the first five
    # lines of a 400-character digest, exact, were called broken and the agent took the digest off the page)
    digest = ("[ctx run:8956c843e556 profile=logtemplate/v1]\ncwd: .\ncommand: cat corpus.log\nexit: 0\n"
              "stdout: 20,001 lines · 979.1 KiB · est 250,648 tokens\nstderr: 0 lines · 0 B\n" + "templates: 11 cover 20,001 lines\n" * 8)
    (src / "eval" / "record.json").write_text(json.dumps({"arms": [{"output_excerpt": digest}]}))
    at = "eval/record.json#/arms/0/output_excerpt"
    first_five = "\n".join(digest.split("\n")[:5])
    assert len(first_five) < 0.5 * len(digest) and check(at, first_five) is None
    assert check(at, "exit: 0\nstdout: 20,001 lines") is None  # from the middle, whitespace aside
    left_out = check(at, "[ctx run:8956c843e556 profile=logtemplate/v1]\nstdout: 20,001 lines · 979.1 KiB")
    assert "agrees with eval/record.json#/arms/0/output_excerpt for 46 characters" in left_out and "'cwd: . command" in left_out
    assert "one unbroken passage" in left_out and '\\n' not in left_out and '"[' not in left_out  # the text, not its JSON spelling
    short = check(at, "exit: 0")
    assert "shows only 'exit: 0', 7 of the" in short and "at least 20 characters" in short
    assert "holds '[ctx run:8956c843e556" in check(at, "something else entirely")
    assert check("eval/run.json#/name", "needle") is None and "shows only 'ne'" in check("eval/run.json#/name", "ne")  # a short value: half of it
    assert check("eval/run.json#/ok", "true") is None
    assert "nothing at /runs/3" in check("eval/run.json#/runs/3/tokens", "1")
    assert "point at the one value" in check("eval/run.json#/runs", "1")
    # lines: the specimen equals them (indentation in common does not matter), or one shown line occurs in them
    assert check("eval/digest.txt#L2-L3", "line one\n  line two") is None
    assert check("eval/digest.txt#L3", "line two") is None
    bad = check("eval/digest.txt#L2-L3", "line one\n  line 2")
    assert "differs from the file at line 3" in bad and "'line 2'" in bad
    assert "has 4 lines" in check("eval/digest.txt#L3-L9", "x")
    # a quote must occur in the file, whitespace aside
    assert check("README.md", "Capture once, retrieve the line that matters.") is None
    assert "does not occur in README.md" in check("README.md", "Capture everything.")
    # what cannot be checked says why
    assert "there is no missing.json" in check("missing.json#/a", "1")
    assert "outside the sources folder" in check("../etc/passwd", "root")
    assert "names no file" in check("https://example.com/a.json#/a", "1")
    assert "JSON pointer" in check("README.md#line3", "x")
    assert "no sources folder" in sc.check_fact("a.json#/a", "1", None)


def test_unsourced_numbers_and_code_are_listed_and_years_are_not():
    raw = {"sourced": [{"src": "a.json#/x", "text": "5", "sel": "span#a"}],
           "code": ["$ ctx run -- pytest / [ctx run:8956c843e556]"],
           "texts": [{"text": "We saved 4,321 tokens in 12 ms.", "sel": "p"}, {"text": "© 2026", "sel": "footer"},
                     {"text": "Step 3 of 7", "sel": "p"}, {"text": "531", "sel": "span"}]}
    f = sc.judge_facts(raw, None)
    assert f["checked"] == 1 and len(f["mismatches"]) == 1  # no sources folder: it says it cannot check
    assert [n.split(" in ")[0] for n in f["unsourced_numbers"]] == ["4,321 tokens", "12 ms", "531"]
    assert f["unsourced_code"] == ["$ ctx run -- pytest / [ctx run:8956c843e556]"]


def test_a_fact_whose_file_ships_with_the_site_is_held_to_it_and_counted(tmp_path):
    """The first deck built with the story skill kept its numbers in a facts.json that it built into the site. Checked
    against the project it is about, which has no such file, all 21 of its facts read "broken"; checked with no
    sources folder, they read "all match" with no word that the file was the site's own."""
    project, built = tmp_path / "project", tmp_path / "project" / "site"
    built.mkdir(parents=True)
    (built / "facts.json").write_text(json.dumps({"tokens": {"said": "302,628 tokens"}, "lines": 20001, "ratio": 570}))
    (project / "README.md").write_text("Capture once,\nretrieve the line that matters.\n")
    (tmp_path / "secret.json").write_text(json.dumps({"x": 1}))
    # where a data-src leads: the sources folder first, then the site's own folder by the same path
    assert sc.fact_file("README.md", project, built) == ((project / "README.md").resolve(), "sources", "")
    assert sc.fact_file("facts.json#/lines", project, built) == ((built / "facts.json").resolve(), "site only", "")
    assert sc.fact_file("site/facts.json#/lines", project, built)[1] == "site"     # the sources folder holds the site
    assert sc.fact_file("facts.json#/lines", built, built)[1] == "site"            # no sources given: the site folder
    assert sc.fact_file("facts.json#/lines", project)[2] == f'data-src="facts.json#/lines": there is no facts.json in {project}'
    # in neither place: broken, as before, and the answer says both were looked in; never a file outside the two
    assert sc.fact_file("results.json#/x", project, built) == (
        None, "", f'data-src="results.json#/x": there is no results.json in {project}, nor in the site\'s folder')
    assert sc.fact_file("../../secret.json#/x", built, built)[2].endswith('"../../secret.json#/x" points outside the sources folder')
    (built / "link.json").symlink_to(tmp_path / "secret.json")                     # a link out of the site is not the site's
    assert sc.fact_file("link.json#/x", project, built) == (
        None, "", f'data-src="link.json#/x": there is no link.json in {project}, nor in the site\'s folder')
    # the site's file is a source like any other: what the page shows must agree with it
    assert sc.check_fact("facts.json#/lines", "20,001", project, built) is None
    assert sc.check_fact("facts.json#/ratio", "571", project, built) == "the page shows '571' where facts.json#/ratio holds '570'"
    raw = {"sourced": [{"src": "facts.json#/tokens/said", "text": "302,628 tokens", "sel": "span#tokens"},
                       {"src": "facts.json#/lines", "text": "20,001", "sel": "span#lines"},
                       {"src": "facts.json#/ratio", "text": "571", "sel": "span#wrong"},
                       {"src": "README.md", "text": "Capture once, retrieve the line that matters.", "sel": "span#readme"},
                       {"src": "results.json#/x", "text": "12", "sel": "span#gone"}], "code": [], "texts": []}
    rep = sc.SiteReport("site", tmp_path)
    rep.facts = sc.judge_facts(raw, project, built)
    assert (rep.facts["checked"], rep.facts["shipped"], rep.facts["shipped_only"], rep.facts["shipped_files"]) == (
        5, 3, 3, ["facts.json"])
    assert rep.facts["mismatches"] == [
        "Fact span#wrong: the page shows '571' where facts.json#/ratio holds '570'.",
        f'Fact span#gone: data-src="results.json#/x": there is no results.json in {project}, nor in the site\'s folder.']
    assert rep.facts_lines() == [
        f"Facts: 5 elements name a source (data-src) against {project}; 2 do not match it (listed above). 3 of them are "
        "held to a file that ships with the site (facts.json, which is not in that folder): what it holds is the "
        "site's own, and was not checked against the project the site is about."]
    # every fact held to the site's file, as the deck's 21 were
    rep.facts = sc.judge_facts({**raw, "sourced": raw["sourced"][:2]}, project, built)
    assert rep.facts_lines() == [
        f"Facts: 2 elements name a source (data-src) against {project}; all match. All 2 are held to a file that ships "
        "with the site (facts.json, which is not in that folder): what it holds is the site's own, and was not "
        "checked against the project the site is about."]
    # no sources folder given: the site's folder is the sources folder, and the measure says whose file that is
    (built / "runs.json").write_text(json.dumps({"n": 7}))
    rep.facts = sc.judge_facts({**raw, "sourced": [raw["sourced"][1], {"src": "runs.json#/n", "text": "7", "sel": "b"}]},
                               built, built)
    assert rep.facts_lines() == [
        f"Facts: 2 elements name a source (data-src) against {built}; all match. All 2 are held to files that ship with "
        "the site (facts.json and runs.json): what they hold is the site's own, and was not checked against the "
        "project the site is about."]
    rep.facts = sc.judge_facts({**raw, "sourced": [raw["sourced"][1]]}, built, built)
    assert rep.facts_lines()[0].endswith("all match. It is held to a file that ships with the site (facts.json): what it "
                                         "holds is the site's own, and was not checked against the project the site is "
                                         "about.")
    # facts held to the project's files alone, or a page served from a URL (no folder of its own): the line as it was
    rep.facts = sc.judge_facts({**raw, "sourced": [raw["sourced"][3]]}, project, built)
    assert rep.facts["shipped"] == 0 and rep.facts_lines() == [
        f"Facts: 1 element names a source (data-src) against {project}; all match."]
    rep.facts = sc.judge_facts({**raw, "sourced": [raw["sourced"][3]]}, project, None)
    assert rep.facts_lines() == [f"Facts: 1 element names a source (data-src) against {project}; all match."]


def test_canvas_content_ignores_a_helper_grid_and_sees_an_object():
    bg = np.full((400, 640, 3), 30)
    assert sc.canvas_content(jpeg(bg)) == 0.0
    grid = bg.copy()
    grid[::40, :] = 90
    grid[:, ::40] = 90                                       # a 1 px grid: an "almost empty grid" is still empty
    assert sc.canvas_content(jpeg(grid)) < sc.EMPTY_CONTENT
    obj = bg.copy()
    obj[100:300, 200:440] = (200, 120, 40)                   # an object covering 19 % of the canvas
    assert 0.17 < sc.canvas_content(jpeg(obj)) < 0.21


def test_steps_go_coarse_to_fine_so_a_cut_short_check_still_covers_the_scroll():
    assert sc.step_order(9) == [0, 8, 4, 2, 6, 1, 3, 5, 7]
    for n in range(2, 26):
        assert sorted(sc.step_order(n)) == list(range(n))
        first = sorted(sc.step_order(n)[:3])
        assert first[0] == 0 and first[-1] == n - 1


def test_the_folder_is_served_under_a_sub_path(tmp_path):
    root = tmp_path / "s"
    (root / "assets").mkdir(parents=True)
    (root / "index.html").write_text("<p>hi</p>")
    (root / "assets" / "a.css").write_text("p{}")
    (tmp_path / "secret.txt").write_text("no")
    srv = sc._SiteServer(root)
    try:
        get = lambda url: urllib.request.urlopen(url, timeout=5)  # noqa: E731
        assert srv.url.startswith(srv.origin + "/site-") and srv.url.endswith("/")
        assert get(srv.url).read() == b"<p>hi</p>"                      # a folder is its index.html
        r = get(srv.url + "assets/a.css")
        assert r.headers["Content-Type"] == "text/css"
        for url in (srv.origin + "/assets/a.css", srv.url + "../secret.txt", srv.url + "%2e%2e/secret.txt"):
            with pytest.raises(urllib.error.HTTPError):
                get(url)
        assert srv.missing[0] == "/assets/a.css (asked at the server root)"
    finally:
        srv.close()


def test_contact_sheet_labels_every_frame(tmp_path):
    frames = []
    for i in range(5):
        p = tmp_path / f"f{i}.jpg"
        p.write_bytes(jpeg(np.full((90, 144, 3), 40 * i)))
        frames.append((str(p), f"{i + 1}/5", i == 2))
    sc.contact_sheet(frames, tmp_path / "sheet.jpg", 100, 3)
    im = Image.open(tmp_path / "sheet.jpg")
    assert im.size == (3 * 106 + 6, 2 * (62 + 22 + 6) + 6)  # 90 x 144 frames at 100 px wide are 62 px high


def _report(tmp_path: Path) -> sc.SiteReport:
    rep = sc.SiteReport("site", tmp_path, steps=9, seconds=42.0)
    d = sc.Visit("desktop", load_s=3.0, loaded=True, page_errors=["TypeError: boom"], failed=["x.png (HTTP 404)"],
                 other_hosts={"fonts.googleapis.com": 2}, idle={"seconds": 1.5, "frames": 90, "drawn": 90, "changed": False},
                 memory={"texture_bytes": 9_000_000, "uploaded_bytes": 8_000_000, "textures": 4, "renderbuffer_bytes": 0},
                 probe={"contexts": 1, "notices": []}, text_chars=4000)
    d.requests = {f"http://h/site/m{i}.glb": {"kind": "models", "bytes": 3_000_000, "status": 200, "own": True} for i in range(3)}
    for i in range(9):
        d.steps.append(sc.Step(i, i / 8, i * 100, frame=str(tmp_path / f"desktop_{i:02d}.jpg"), canvas_content=0.003 if i == 5 else 0.3,
                               draws=12, triangles=40_000))
    p = sc.Visit("phone", load_s=2.0, loaded=True, probe={"contexts": 1})
    for i in range(9):
        p.steps.append(sc.Step(i, i / 8, i * 100, frame=str(tmp_path / f"phone_{i:02d}.jpg"), canvas_content=0.3, sideways_px=40))
    p.overflow = ["div#wide (40 px)"]
    r = sc.Visit("reduced", loaded=True, probe={"reducedMotionQueried": False}, idle={"changed": True})
    w = sc.Visit("nowebgl", loaded=True, page_errors=["Error creating WebGL context."], text_chars=3900, probe={"notices": [], "images": 0})
    rep.visits = {"desktop": d, "phone": p, "reduced": r, "nowebgl": w}
    rep.sheets = {"desktop": str(tmp_path / "sheet_desktop.jpg"), "phone": str(tmp_path / "sheet_phone.jpg")}
    rep.facts = sc.judge_facts({"sourced": [], "code": ["$ made up"], "texts": [{"text": "531 tokens", "sel": "p"}]}, tmp_path)
    return rep


def test_the_answer_leads_with_the_outcome_and_keeps_its_order(tmp_path):
    text = _report(tmp_path).text()
    lines = text.splitlines()
    assert lines[0].startswith("SITE CHECKED in 42 s: 2 things broken, ") and "contact sheets" in lines[0]
    heads = [lines.index(h) for h in ("Broken:", "A visitor would notice:", "Measures:", "Pictures:")]
    assert heads == sorted(heads)
    assert len(lines) <= 60
    assert "step 6 of 9 (62%)" in text                                  # the empty canvas
    assert "shows little" not in text                                    # every other step shows 30 %
    assert "scrolls sideways by up to 40 px; widest: div#wide" in text
    assert "about 7 s on a 10 Mbit/s connection" in text                 # 9 MB, over the stated threshold
    assert "keeps drawing an unchanging picture" in text
    assert "never asks for it" in text and "Without WebGL: 1 uncaught error" in text
    assert "Shown without a source: 1 code specimen" in text
    assert str(tmp_path / "sheet_desktop.jpg") in text


def test_a_remote_url_or_a_folder_without_a_page_is_refused(tmp_path):
    with pytest.raises(ValueError, match="not a localhost URL"):
        sc._resolve_target("https://example.com/")
    with pytest.raises(ValueError, match="holds no index.html"):
        sc._resolve_target(str(tmp_path))
    assert sc._resolve_target("http://localhost:5173/") == (None, "http://localhost:5173/")
    assert sc.out_dir_for(tmp_path, "http://localhost:5173/") == tmp_path / "agy3d_site_check" / "localhost-5173"
    assert sc.out_dir_for(tmp_path, str(tmp_path / "dist")) == tmp_path / "agy3d_site_check" / "dist"


def test_check_site_is_a_tool_in_both_modes_and_a_command():
    from antigravity3d.cli import build_parser
    from antigravity3d.runtime import mcp_server as M

    assert "check_site" in M.MANAGEMENT_TOOLS and "check_site" in M.SCRIPT_MANAGEMENT_TOOLS
    for script in (False, True):
        host = M.StudioHost()
        host.script = script
        tools = M._management(host)
        assert "check_site" in tools and "data-src" in tools["check_site"][1]
    a = build_parser().parse_args(["check-site", "dist", "--steps", "5", "--sizes", "desktop"])
    assert (a.target, a.steps, a.sizes) == ("dist", 5, "desktop")


# --------------------------------------------------------------------------- in the browser


def run(target: Path, tmp_path: Path, **kw) -> sc.SiteReport:
    kw.setdefault("steps", 3)
    kw.setdefault("sizes", ("desktop",))
    kw.setdefault("variants", ())
    return sc.check_site(str(target), out_dir=tmp_path / "out", **kw)


def test_a_sources_folder_that_is_not_there_is_said_and_no_fact_passes(tmp_path):
    """Once the site's own files were looked in too, a mistyped sources folder read "all match": every fact was found
    in the site, and nothing said that the project it was to be held to had never been opened."""
    built, typo = tmp_path / "project" / "site", tmp_path / "projct"
    built.mkdir(parents=True)
    (built / "index.html").write_text("<!doctype html><title>Numbers</title><p>20,001</p>")
    (built / "facts.json").write_text(json.dumps({"lines": 20001}))
    assert sc.fact_file("facts.json#/lines", typo, built) == (
        None, "", f'data-src="facts.json#/lines" cannot be checked: the sources folder {typo} does not exist')
    facts = sc.judge_facts({"sourced": [{"src": "facts.json#/lines", "text": "20,001", "sel": "span#lines"}]}, typo, built)
    assert (facts["shipped"], len(facts["mismatches"])) == (0, 1)
    # and the check itself refuses the folder before it opens the site or clears the last check's pictures
    out = tmp_path / "out"
    out.mkdir()
    (out / "sheet_desktop.jpg").write_bytes(b"the last check's sheet")
    with pytest.raises(ValueError, match="the sources folder .*projct does not exist"):
        sc.check_site(str(built), sources=str(typo), out_dir=out)
    assert (out / "sheet_desktop.jpg").read_bytes() == b"the last check's sheet"
    (tmp_path / "a_file").write_text("not a folder")
    with pytest.raises(ValueError, match="does not exist"):
        sc.check_site(str(built), sources=str(tmp_path / "a_file"), out_dir=out)


def test_a_data_src_no_system_can_open_is_one_broken_fact_and_the_answer_is_kept(tmp_path):
    """A data-src with a null character in it, or a name longer than a file's name may be, raised out of the facts
    after every visit had been made: the whole answer was lost to one attribute."""
    built = tmp_path / "site"
    built.mkdir()
    (built / "facts.json").write_text(json.dumps({"lines": 20001}))
    for src in ("a%00b.json#/x", "x" * 300 + ".json#/x"):
        assert sc.fact_file(src, built, built) == (None, "", f'data-src="{src}" names no file this system can open'), src
    raw = {"sourced": [{"src": "a%00b.json#/x", "text": "1", "sel": "span#null"},
                       {"src": "x" * 300 + ".json#/x", "text": "2", "sel": "span#long"},
                       {"src": "facts.json#/lines", "text": "20,001", "sel": "span#lines"}]}
    facts = sc.judge_facts(raw, built, built)
    assert facts["checked"] == 3 and [m.split(":")[0] for m in facts["mismatches"]] == ["Fact span#null", "Fact span#long"]


def test_a_site_checked_by_its_url_is_asked_for_its_own_fact_files(tmp_path):
    """A deck served by a dev server has no folder to look in. Its own facts.json, which a built folder's check finds
    on disk, was not found, and every fact read "there is no facts.json in <project>"."""
    project, built = tmp_path / "project", tmp_path / "served"
    project.mkdir()
    (built / "data").mkdir(parents=True)
    (built / "index.html").write_text("<!doctype html><title>Numbers</title>")
    (built / "facts.json").write_text(json.dumps({"lines": 20001, "ratio": 570}))
    (built / "data" / "runs.json").write_text(json.dumps({"runs": 12}))
    (built / "README.md").write_text("the site's copy\n")
    (project / "README.md").write_text("Capture once,\nretrieve the line that matters.\n")
    (tmp_path / "secret.json").write_text(json.dumps({"x": 1}))
    raw = {"sourced": [{"src": "facts.json#/lines", "text": "20,001", "sel": "span#lines"},
                       {"src": "facts.json#/ratio", "text": "571", "sel": "span#wrong"},
                       {"src": "data/runs.json#/runs", "text": "12", "sel": "span#runs"},
                       {"src": "README.md", "text": "Capture once, retrieve the line that matters.", "sel": "span#readme"},
                       {"src": "gone.json#/x", "text": "1", "sel": "span#gone"},
                       {"src": "../secret.json#/x", "text": "1", "sel": "span#out"},
                       {"src": "http://127.0.0.1:9/facts.json#/lines", "text": "1", "sel": "span#url"}],
           "code": [], "texts": []}
    srv = sc._SiteServer(built)
    try:
        own = tmp_path / "own"
        own.mkdir()
        # the files the project lacks are asked of the site by the same path; the one the project holds is not, and
        # nothing is asked outside the page's folder or of another address
        assert sc.fetch_fact_files(raw, project, srv.url, own) == 2
        assert sorted(p.relative_to(own).as_posix() for p in own.rglob("*") if p.is_file()) == ["data/runs.json", "facts.json"]
        facts = sc.judge_facts(raw, project, own)
        assert (facts["checked"], facts["shipped"], facts["shipped_only"], facts["shipped_files"]) == (
            7, 3, 3, ["facts.json", "data/runs.json"])
        assert [m.split(":")[0] for m in facts["mismatches"]] == ["Fact span#wrong", "Fact span#gone", "Fact span#out", "Fact span#url"]
        # with no sources folder the site's own files are all there is, as for a built folder
        alone = tmp_path / "alone"
        alone.mkdir()
        assert sc.fetch_fact_files(raw, None, srv.url, alone) == 3
        assert (alone / "README.md").read_text() == "the site's copy\n"
    finally:
        srv.close()

    # a dev server answers a path it does not have with its page: that page is not the file
    import http.server
    import threading

    class Fallback(http.server.BaseHTTPRequestHandler):
        def do_GET(self) -> None:  # the method name http.server dispatches a GET to
            body = b"<!doctype html><title>the app</title>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *args) -> None:
            pass

    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Fallback)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        spa = tmp_path / "spa"
        spa.mkdir()
        assert sc.fetch_fact_files(raw, project, f"http://127.0.0.1:{httpd.server_address[1]}/", spa) == 0
        assert not list(spa.rglob("*"))
    finally:
        httpd.shutdown()
        httpd.server_close()


@pytest.mark.browser
def test_the_scene_cost_is_counted_exactly_on_a_page_whose_counts_are_known(tmp_path):
    r = run(site(tmp_path, "known_counts"), tmp_path)
    d = r.visits["desktop"]
    assert {(s.draws, s.triangles) for s in d.steps} == {(4, 118)}
    # 256 x 256 RGBA8 + a third for its mipmaps, 128 x 128 RGBA16F with no data, one 64 x 64 DEPTH_COMPONENT16
    assert d.memory == {"texture_bytes": 262144 + 87381 + 131072, "uploaded_bytes": 262144 + 87381, "textures": 2,
                        "renderbuffer_bytes": 8192}
    assert d.idle["drawn"] == d.idle["frames"] > 0 and not d.idle["changed"]
    assert "keeps drawing an unchanging picture" in r.text()
    assert all(0.3 < s.canvas_content < 0.45 for s in d.steps)     # read from the drawing buffer (it draws every frame)


@pytest.mark.browser
def test_the_count_agrees_with_three_js_own(tmp_path):
    """The probe's numbers against renderer.info on a three.js scene: meshes, an InstancedMesh and line segments."""
    import asyncio

    three = os.environ.get("AGY3D_THREE_JS")
    if not three:
        pytest.skip("set AGY3D_THREE_JS to a local three.module.js")
    from playwright.async_api import async_playwright

    from antigravity3d.adapters.engines.web_three import WebThreeValidator, _launch_args

    root = site(tmp_path, "three_counts")
    shutil.copy(three, root / "three.module.js")

    async def go():
        srv = sc._SiteServer(root)
        try:
            async with async_playwright() as pw:
                b = await pw.chromium.launch(executable_path=WebThreeValidator().binary(), args=list(_launch_args()))
                page = await b.new_page(viewport={"width": 800, "height": 600})
                await page.add_init_script(sc._probe_script(False))
                await page.goto(srv.url)
                await page.wait_for_function("window.__info && window.__info.calls > 0")
                await page.evaluate("window.__agySite.mark()")
                await page.wait_for_timeout(300)
                win, info = await page.evaluate("[window.__agySite.mark(), window.__info]")
                await b.close()
                return win, info
        finally:
            srv.close()

    win, info = asyncio.run(go())
    assert (win["maxDraws"], win["maxTris"]) == (info["calls"], info["triangles"])
    assert info["calls"] == 7  # five boxes, the instanced spheres, the lines


@pytest.mark.browser
def test_the_empty_canvas_steps_are_found_with_the_html_hidden(tmp_path):
    r = run(site(tmp_path, "empty_middle"), tmp_path, steps=9)
    d = r.visits["desktop"]
    empty = [s.index for s in d.steps if s.canvas_content < sc.EMPTY_CONTENT]
    assert empty == [4, 5], [(s.index, s.canvas_content) for s in d.steps]   # 50 % and 62 %
    assert "the 3D canvas shows nothing but its background at step 5 of 9 (50%), step 6 of 9 (62%)" in r.text()
    assert Path(d.steps[4].canvas_frame).is_file() and Path(r.sheets["desktop"]).is_file()


@pytest.mark.browser
def test_a_page_that_does_not_change_on_scroll_is_called_frozen(tmp_path):
    r = run(site(tmp_path, "frozen"), tmp_path)
    assert [s.unchanged for s in r.visits["desktop"].steps] == [False, True, True]


@pytest.mark.browser
def test_a_slow_first_frame_after_a_jump_is_waited_for_and_the_picture_is_the_arrived_one(tmp_path):
    """The check goes from the top of the page straight to its end. Run 4's site took 3.5 s to draw there, the check
    counted its four seconds from the scroll, and the frame it kept showed the first chapter's panel over the last
    one's, half a second into their cross-fade. The four seconds count from the page's first frames at the new place."""
    t0 = time.monotonic()
    r = run(site(tmp_path, "slow_arrival"), tmp_path)
    steps = {round(s.share, 2): s for s in r.visits["desktop"].steps}
    end = steps[1.0]
    assert end.motion == "still" and 4.3 < end.settle_s < sc.SETTLE_HARD_S, (end.motion, end.settle_s)
    # the wait for the page's first frame there is no motion of the page: once drawn, the picture did not go on gliding
    assert end.changing_s < sc.GLIDE_S, end.changing_s
    px = np.asarray(Image.open(end.frame).convert("RGB")).astype(int)[140, 190]  # inside both panels' box
    assert px[1] > px[0] + 80, f"the last frame shows the first panel still: {px.tolist()}"
    back = np.asarray(Image.open(steps[0.5].frame).convert("RGB")).astype(int)[140, 190]
    assert back[0] > back[1] + 80, f"and after the jump back, the second: {back.tolist()}"
    assert "Still changing" not in r.text()
    assert time.monotonic() - t0 < 60


@pytest.mark.browser
def test_errors_failed_requests_the_server_root_and_other_hosts(tmp_path):
    r = run(site(tmp_path, "broken"), tmp_path)
    broken, text = r.broken(), r.text()
    assert any("uncaught error" in b and "fixture boom" in b for b in broken)
    assert any("console error" in b and "fixture console error" in b for b in broken)
    failed = next(b for b in broken if "requests for the site's own files failed" in b)
    assert "/app.js (asked at the server root)" in failed and "missing.png" in failed and "base: './'" in failed
    assert "never created a WebGL context" in text
    assert r.other_hosts() == {"fonts.example.com": 1} and "not requested by this check" in text


@pytest.mark.browser
def test_sideways_scroll_on_a_phone(tmp_path):
    r = run(site(tmp_path, "phone_overflow"), tmp_path, sizes=("phone",))
    assert max(s.sideways_px for s in r.visits["phone"].steps) == 210
    assert "scrolls sideways by up to 210 px; widest: div#wide (210 px)" in r.text()


@pytest.mark.browser
def test_reduce_motion_and_no_webgl_ignored(tmp_path):
    r = run(site(tmp_path, "careless"), tmp_path, steps=2, variants=("reduced", "nowebgl"))
    reduced, nowebgl = r.reduced_line(), r.nowebgl_line()
    assert not reduced[1] and "never asks for it" in reduced[0] and "movement while nothing is touched" in reduced[0]
    assert not nowebgl[1] and "1 uncaught error" in nowebgl[0] and "no message about the missing 3D" in nowebgl[0]
    assert Path(r.visits["nowebgl"].frame).is_file()


def test_a_motion_that_repeats_is_not_called_still_because_two_pictures_happened_to_match():
    """The idle measure compared two pictures 1.5 s apart. The "careful" fixture cycles its colour every 0.94 s, and on
    a loaded machine the two pictures fell two cycles apart: the same colour, so a moving page was called still."""
    import asyncio

    frames = [jpeg(np.full((90, 144, 3), v)) for v in (40, 200, 40)]  # first and last alike, the middle one not

    class Page:
        async def evaluate(self, _):
            return {"frames": 90, "drawn": 90}

    class V:
        def __init__(self, shots):
            self.shots = list(shots)

        async def shot(self):
            return self.shots.pop(0)

    moving = asyncio.run(sc._Visitor.idle(V(frames), Page(), seconds=0.05))
    assert moving["changed"] is True and moving["drawn"] == 90
    still = asyncio.run(sc._Visitor.idle(V([frames[0]] * 3), Page(), seconds=0.05))
    assert still["changed"] is False


@pytest.mark.browser
def test_reduce_motion_and_no_webgl_handled(tmp_path):
    r = run(site(tmp_path, "careful"), tmp_path, steps=2, variants=("reduced", "nowebgl"))
    reduced, nowebgl = r.reduced_line(), r.nowebgl_line()
    assert reduced[1] and "asks matchMedia" in reduced[0] and "stays still (without the setting it changes)" in reduced[0]
    assert nowebgl[1] and "says so on screen ('The 3D view is unavailable: WebGL is off" in nowebgl[0]
    assert not [n for n in r.noticed() if "reduce motion" in n or "Without WebGL" in n]


@pytest.mark.browser
def test_facts_on_the_page_against_their_sources(tmp_path):
    r = run(site(tmp_path, "facts"), tmp_path)
    f = r.facts
    assert f["checked"] == 7
    assert [m.split(":")[0] for m in f["mismatches"]] == ["Fact span#bad-num", "Fact pre#bad-code", "Fact blockquote#bad-quote"]
    assert [n.split(" in ")[0] for n in f["unsourced_numbers"]] == ["4,321 tokens", "12 ms"]
    assert f["unsourced_code"] == ["$ invented --command / result 42"]
    # no sources folder was given: the files these facts were held to are the site's own, and the measure says so
    assert r.facts_lines()[0] == (
        f"Facts: 7 elements name a source (data-src) against {tmp_path / 'sites' / 'facts'}; 3 do not match it (listed "
        "above). All 7 are held to files that ship with the site (sources/data.json, sources/code.py and "
        "sources/notes.md): what they hold is the site's own, and was not checked against the project the site is "
        "about.")


@pytest.mark.browser
def test_a_facts_file_built_into_the_site_is_checked_where_the_project_has_none(tmp_path):
    """A deck keeps its numbers in one facts.json that its page and its stage both read, and builds it into the site.
    Checked against the project the deck is about, each such fact was "broken: there is no facts.json in ..."."""
    project, built = tmp_path / "project", tmp_path / "project" / "site"
    built.mkdir(parents=True)
    (built / "facts.json").write_text(json.dumps({"tokens": {"said": "302,628 tokens"}, "lines": 20001, "ratio": 570}))
    (project / "README.md").write_text("Capture once,\nretrieve the line that matters.\n")
    (built / "index.html").write_text(
        '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Numbers</title></head><body>'
        '<h1>One failing test</h1>'
        '<p><span id="tokens" data-src="facts.json#/tokens/said">302,628 tokens</span> ride every turn after.</p>'
        '<p>It dumps <span id="lines" data-src="facts.json#/lines">20,001</span> lines.</p>'
        '<p><span id="wrong" data-src="facts.json#/ratio">571</span> times smaller.</p>'
        '<blockquote id="readme" data-src="README.md">Capture once, retrieve the line that matters.</blockquote>'
        '<p>Runs: <span id="gone" data-src="results.json#/runs">12</span>.</p></body></html>')
    r = run(built, tmp_path, steps=2, sources=str(project))
    f = r.facts
    assert (f["checked"], f["shipped"], f["shipped_only"], f["shipped_files"]) == (5, 3, 3, ["facts.json"]), f
    # a wrong number in the site's own file is still a mismatch, and a file in neither place is still broken
    assert f["mismatches"] == [
        "Fact span#wrong: the page shows '571' where facts.json#/ratio holds '570'.",
        f'Fact span#gone: data-src="results.json#/runs": there is no results.json in {project}, nor in the site\'s folder.']
    assert all(m in r.broken() for m in f["mismatches"]) and not [b for b in r.broken() if "facts.json in" in b]
    assert (f"- Facts: 5 elements name a source (data-src) against {project}; 2 do not match it (listed above). 3 of "
            "them are held to a file that ships with the site (facts.json, which is not in that folder): what it holds "
            "is the site's own, and was not checked against the project the site is about.") in r.text()


@pytest.mark.browser
def test_a_deck_checked_by_its_url_has_its_own_facts_file_read_from_the_site(tmp_path):
    """The same deck as the test above, checked as a dev server serves it: by URL, where there is no folder."""
    project, built = tmp_path / "project", tmp_path / "served"
    project.mkdir()
    built.mkdir()
    (built / "facts.json").write_text(json.dumps({"lines": 20001, "ratio": 570}))
    (project / "README.md").write_text("Capture once,\nretrieve the line that matters.\n")
    (built / "index.html").write_text(
        '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Numbers</title></head><body>'
        '<h1>One failing test</h1>'
        '<p>It dumps <span id="lines" data-src="facts.json#/lines">20,001</span> lines.</p>'
        '<p><span id="wrong" data-src="facts.json#/ratio">571</span> times smaller.</p>'
        '<blockquote id="readme" data-src="README.md">Capture once, retrieve the line that matters.</blockquote>'
        '</body></html>')
    srv = sc._SiteServer(built)
    try:
        r = sc.check_site(srv.url, out_dir=tmp_path / "out", steps=2, sizes=("desktop",), variants=(), sources=str(project))
        f = r.facts
        assert (f["checked"], f["shipped"], f["shipped_only"], f["shipped_files"]) == (3, 2, 2, ["facts.json"]), f
        assert f["mismatches"] == ["Fact span#wrong: the page shows '571' where facts.json#/ratio holds '570'."]
        assert (f"- Facts: 3 elements name a source (data-src) against {project}; 1 does not match it (listed above). 2 of "
                "them are held to a file that ships with the site (facts.json, which is not in that folder)") in r.text()
        # with no sources folder the site's own files are what the facts are held to, and no folder is named
        r = sc.check_site(srv.url, out_dir=tmp_path / "out2", steps=2, sizes=("desktop",), variants=())
        assert r.facts["mismatches"] == [
            "Fact span#wrong: the page shows '571' where facts.json#/ratio holds '570'.",
            f'Fact blockquote#readme: data-src="README.md": there is no README.md in the site at {srv.url}.']
        assert "- Facts: 3 elements name a source (data-src); 2 do not match it (listed above). 2 of them are held to" in r.text()
        assert "agy3d-site-files-" not in r.text()
    finally:
        srv.close()


@pytest.mark.browser
def test_weight_by_type_and_the_largest_files(tmp_path):
    root = tmp_path / "heavy"
    (root / "models").mkdir(parents=True)
    (root / "models" / "big.glb").write_bytes(os.urandom(7_000_000))
    (root / "index.html").write_text("<!doctype html><title>Heavy</title><p>heavy</p>"
                                     "<script>fetch('models/big.glb').then((r) => r.arrayBuffer())</script>")
    r = run(root, tmp_path, steps=2)
    line = r.bytes_line()
    assert r.total_bytes() > 7_000_000 and "models 7.0 MB" in line and "Largest: models/big.glb 7.0 MB" in line
    assert any("downloads 7.0 MB: about 6 s on a 10 Mbit/s connection" in n for n in r.noticed())


@pytest.mark.browser
def test_it_answers_within_its_budget_with_what_it_has(tmp_path):
    t0 = time.monotonic()
    budget = sc.WRAP_UP_S + 10
    r = run(site(tmp_path, "known_counts"), tmp_path, steps=25, budget_s=budget)
    assert time.monotonic() - t0 < budget + 5
    d = r.visits["desktop"]
    assert d.loaded and 0 < len(d.steps) < 25
    assert any(f"{len(d.steps)} of 25 steps photographed" in u for u in r.unfinished)
    assert f"stopped at its {budget:.0f} s limit" in r.text() and "steps=5" in r.text()


async def test_the_tool_refuses_a_remote_url_in_one_line():
    from antigravity3d.runtime.mcp_server import StudioHost, _management

    tool = _management(StudioHost())["check_site"][0]
    text = await tool(target="https://example.com/", ctx=None)
    assert text.startswith("NOT CHECKED: https://example.com/ is not a localhost URL") and "\n" not in text


@pytest.mark.browser
async def test_the_tool_checks_a_folder_of_the_workspace(tmp_path, monkeypatch):
    from antigravity3d.runtime.mcp_server import StudioHost, _management

    site(tmp_path, "careful")
    monkeypatch.chdir(tmp_path)  # no client roots: the workspace is the server's folder
    tool = _management(StudioHost())["check_site"][0]
    text = await tool(target="sites/careful", ctx=None, steps=2, sizes="desktop")
    out = tmp_path / "agy3d_site_check" / "careful"
    assert text.startswith("SITE CHECKED in ") and f"desktop contact sheet: {out / 'sheet_desktop.jpg'}" in text
    assert (out / "sheet_desktop.jpg").is_file() and (out / "report.json").is_file()
    assert "With reduce motion set the page asks matchMedia" in text


def test_a_step_where_the_scene_all_but_leaves_the_frame_is_named(tmp_path):
    rep = sc.SiteReport("site", tmp_path, steps=5)
    v = sc.Visit("desktop", loaded=True, load_s=1.0)
    v.steps = [sc.Step(i, i / 4, 0, canvas_content=c, shape=0.5) for i, c in enumerate((0.29, 0.19, 0.03, 0.15, 0.0))]
    rep.visits = {"desktop": v}
    noticed = rep.noticed()
    assert any("shows little at step 3 of 5 (50%) (3% of it shows something, against 15% at a typical step; one solid "
               "shape is 50% of that)" in n
               for n in noticed), noticed
    assert any("nothing but its background at step 5 of 5 (100%)" in n for n in noticed)


def _contexts_alive() -> int:
    """Browser contexts open in the process's shared browser (0 when it is not running)."""
    from antigravity3d.adapters.engines import web_browser

    async def count() -> int:
        s = web_browser.SHARED._session
        return len(s.browser.contexts) if s is not None and s.alive() else 0

    return web_browser.SHARED.submit(count()).result(30)


@pytest.mark.browser
def test_a_page_that_hangs_is_left_behind_closed_and_the_next_check_works(tmp_path):
    """At the bound a visit stuck in its page is cancelled; web_browser.SHARED.run closes the cancelled visit's context
    (or discards the browser), and the answer waits for that, so nothing of the check is left running."""
    from antigravity3d.adapters.engines import web_browser

    # another user of the shared browser (an asset verification in the same server) keeps it running: so its contexts
    # are what is counted, not a browser closed because the check was its last user
    other = web_browser.SHARED.lease()
    try:
        budget = sc.WRAP_UP_S + 12
        t0 = time.monotonic()
        r = run(site(tmp_path, "hangs"), tmp_path, steps=5, budget_s=budget)
        assert time.monotonic() - t0 < budget + 3
        assert r.unfinished and "stopped at its" in r.text()
        assert _contexts_alive() == 0
    finally:
        other.release(keep=False)
    again = run(site(tmp_path, "known_counts"), tmp_path / "again", steps=2)
    assert {(s.draws, s.triangles) for s in again.visits["desktop"].steps} == {(4, 118)}


@pytest.mark.browser
def test_a_page_that_never_finishes_loading_is_reported_and_closed(tmp_path):
    import http.server
    import threading

    class Hanging(http.server.BaseHTTPRequestHandler):
        def do_GET(self):  # noqa: N802  the method name http.server dispatches a GET to
            if self.path.startswith("/hang"):
                time.sleep(120)  # never within the check's time
                return
            body = b"<!doctype html><title>Never loads</title><p>waiting</p><img src='/hang.png'>"
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *a):
            pass

    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Hanging)
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        budget = sc.WRAP_UP_S + 12
        t0 = time.monotonic()
        r = sc.check_site(f"http://localhost:{srv.server_address[1]}/", out_dir=tmp_path / "out", steps=3,
                          sizes=("desktop",), variants=(), budget_s=budget)
        assert time.monotonic() - t0 < budget + 3
        assert not r.visits["desktop"].loaded and "did not load at desktop size" in r.text()
        assert _contexts_alive() == 0
    finally:
        srv.shutdown()


def test_the_pictures_never_go_inside_the_site(tmp_path):
    (tmp_path / "index.html").write_text("<p>a site built at the workspace root</p>")
    out = sc.out_dir_for(tmp_path, str(tmp_path))
    assert not out.is_relative_to(tmp_path.resolve()) and out.is_absolute()
    with pytest.raises(ValueError, match="inside the site"):
        sc.check_site(str(tmp_path), out_dir=tmp_path / "shots")


def test_one_solid_shape_scores_high_and_scattered_lines_low():
    bg = np.full((400, 640, 3), 20)
    prop = bg.copy()
    prop[180:240, 300:360] = (200, 150, 90)      # a small prop, framed wide on purpose
    prop[244:250, 290:370] = (60, 60, 60)        # its shadow, a little apart
    assert sc.largest_shape(jpeg(prop)) > 0.7
    left = bg.copy()
    for x in range(0, 640, 80):
        left[:, x:x + 3] = 90                    # grid lines and an arc: what is left when the subject has gone
    left[300:304, 50:600] = 120
    assert sc.largest_shape(jpeg(left)) < 0.5
    assert sc.largest_shape(jpeg(bg)) == 0.0


# --------------------------------------------------------------------------- the page's subjects


def _subj(name: str, kind: str = "prop", cut: float = 0.0, edges: dict | None = None, hidden: float | None = 0.0,
          under: str = "", px: tuple[int, int] = (576, 360)) -> dict:
    return {"name": name, "kind": kind, "box": [0.2, 0.2, 0.6, 0.6], "px": list(px), "cut": cut, "edges": edges or {},
            "hidden": hidden, "under": under}


def test_subjects_cut_or_hidden_are_named_once_each_with_their_steps(tmp_path):
    """Thresholds from run 2's site: a label from 10 % cut or hidden, a prop from 30 % cut or 15 % hidden, nothing for
    a subject less than a fifth in the frame."""
    rep = sc.SiteReport("site", tmp_path, steps=5)
    v = sc.Visit("desktop", loaded=True, load_s=1.0)
    v.steps = [sc.Step(i, i / 4, 0, frame=str(tmp_path / f"desktop_{i:02d}.jpg")) for i in range(5)]
    v.steps[0].subjects = [_subj("RAW FLOOD", "label", cut=0.15, edges={"bottom": 0.15}),
                           _subj("gate", cut=0.11, edges={"right": 0.11}),                 # a close shot
                           _subj("vault", cut=0.84, edges={"right": 0.84})]                 # a sliver at the edge
    v.steps[1].subjects = [_subj("gate", hidden=0.20, under="section#digest > div.panel"),
                           _subj("QUIET NEEDLE", "label", hidden=0.12, under="section#flood > div.panel"),
                           _subj("clamp", hidden=0.12, under="header.topbar")]              # a box's empty corner
    v.steps[3].subjects = [_subj("RAW FLOOD", "label", cut=0.52, edges={"left": 0.52}), _subj("gate", hidden=0.5,
                                                                                                under="section#retrieve > div.panel")]
    v.steps[4].subjects = None
    rep.visits = {"desktop": v}
    lines = [n for n in rep.noticed() if "the prop" in n or "the 3D label" in n]
    assert lines == [
        ("Desktop: the prop 'gate' lies under section#retrieve > div.panel, section#digest > div.panel at steps 2 (25%) "
         "and 4 (75%) of 5 (at worst 50% of what is in the frame). Look at desktop_03.jpg."),
        ("Desktop: the 3D label 'RAW FLOOD' runs out of the frame at the left and bottom edges at steps 1 (0%) and 4 (75%) "
         "of 5 (at worst 52% of it outside). Look at desktop_03.jpg."),
        ("Desktop: the 3D label 'QUIET NEEDLE' lies under section#flood > div.panel at step 2 of 5 (25%) (at worst 12% of "
         "what is in the frame). Look at desktop_01.jpg.")], lines
    assert rep.text().count("the 3D label") == 2


def test_where_the_page_names_the_shots_subject_the_props_behind_it_are_not_reported(tmp_path):
    """Run 2's site rebuilt with boxes: the gate, left standing behind later chapters' panels, was named at five steps."""
    marked = [{"name": "gate", "kind": "prop", "subject": False, "box": [0.0, 0.2, 0.3, 0.6], "px": [400, 300], "cut": 0.0,
               "edges": {}, "hidden": 0.7, "under": "div#panel"},
              {"name": "vault", "kind": "prop", "subject": True, "box": [0.1, 0.2, 0.4, 0.6], "px": [400, 300], "cut": 0.0,
               "edges": {}, "hidden": 0.4, "under": "div#panel"},
              {"name": "A LABEL", "kind": "label", "subject": None, "box": [0.1, 0.2, 0.4, 0.3], "px": [400, 90], "cut": 0.0,
               "edges": {}, "hidden": 0.5, "under": "div#panel"}]

    class Page:
        def __init__(self, rows):
            self.rows = rows

        async def evaluate(self, _):
            return {"list": self.rows}

    import asyncio

    read = lambda rows: asyncio.run(sc._Visitor.subjects(None, Page(rows)))  # noqa: E731  (the method uses no state)
    got, note, _ = read(marked)
    by = {s["name"]: s for s in got}
    assert by["gate"]["background"] is True and by["vault"]["background"] is False and by["A LABEL"]["background"] is False
    assert sc.subject_faults(by["gate"]) == (False, False) and sc.subject_faults(by["vault"]) == (False, True)
    assert sc.subject_faults(by["A LABEL"]) == (False, True) and note.startswith("3 subjects")
    # a page that marks nothing: every prop counts, as before
    unmarked = [{**m, "subject": None} for m in marked]
    got, _, _ = read(unmarked)
    assert all("background" not in s for s in got) and sc.subject_faults(got[0]) == (False, True)


def test_a_label_that_is_never_large_enough_to_read_is_named_and_one_that_is_small_only_far_away_is_not(tmp_path):
    """Run 2: a label flat on the floor in the last wide shot had a 15 px box and letters of a few pixels."""
    rep = sc.SiteReport("site", tmp_path, steps=3)
    v = sc.Visit("desktop", loaded=True, load_s=1.0)
    v.steps = [sc.Step(i, i / 2, 0, frame=str(tmp_path / f"desktop_{i:02d}.jpg")) for i in range(3)]
    v.steps[0].subjects = [_subj("NEAR THEN FAR", "label", px=(300, 40)), _subj("ALWAYS TINY", "label", px=(90, 9))]
    v.steps[1].subjects = [_subj("NEAR THEN FAR", "label", px=(60, 8)), _subj("ALWAYS TINY", "label", px=(140, 15)),
                           _subj("a small prop", px=(20, 10))]
    v.steps[2].subjects = [_subj("ALWAYS TINY", "label", px=(400, 60), cut=0.9, edges={"right": 0.9})]  # a sliver: not its size
    rep.visits = {"desktop": v}
    lines = [n for n in rep.noticed() if "the prop" in n or "the 3D label" in n]
    assert lines == ["Desktop: the 3D label 'ALWAYS TINY' is never taller than 15 px at any step (its largest is at step 2 of 3 "
                     "(50%)), too small to read. Look at desktop_01.jpg."], lines
    assert sc.LABEL_MIN_PX == 16


def test_many_subjects_keep_the_answer_short(tmp_path):
    rep = sc.SiteReport("site", tmp_path, steps=2)
    v = sc.Visit("phone", loaded=True, load_s=1.0)
    v.steps = [sc.Step(i, i, 0, frame=str(tmp_path / f"phone_{i:02d}.jpg")) for i in range(2)]
    v.steps[0].subjects = [_subj(f"LABEL {i}", "label", cut=0.5, edges={"left": 0.5}) for i in range(64)]
    rep.visits = {"phone": v}
    lines = [n for n in rep.noticed() if n.startswith("Phone:")]
    assert len(lines) == sc.SUBJECT_LINES + 1
    assert lines[-1].startswith("Phone: also cut, hidden or too small at some step: the 3D label 'LABEL 16'") and "and 48 more" in lines[-1]


def test_a_measured_subject_is_checked_again_when_it_comes_back_from_the_page():
    good = {"name": "n" * 300, "kind": "label", "box": [-0.1, 0.2, 0.5, 0.6], "px": [10, 20], "cut": 0.2,
            "edges": {"left": 0.2, "bogus": 5}, "hidden": None, "under": "div#panel"}
    s = sc._subject(good)
    assert s["name"] == "n" * 80 and s["edges"] == {"left": 0.2} and s["hidden"] is None and s["kind"] == "label"
    for bad in (None, "x", {"name": 1}, {**good, "box": [0, 0, 1]}, {**good, "box": [0, 0, float("nan"), 1]},
                {**good, "cut": 2.0}, {**good, "cut": True}, {**good, "box": "abcd"}):
        assert sc._subject(bad) is None
    assert sc._subject({**good, "kind": "<script>"})["kind"] == "prop"


@pytest.mark.browser
def test_a_lost_context_counts_only_on_a_canvas_the_visitor_can_see(tmp_path):
    """The starter releases the context of the canvas it tests WebGL with (never in the document); the check called
    that broken. The scene's own canvas losing its context is the fault it means."""
    released = run(site(tmp_path, "test_context"), tmp_path, steps=2)
    assert released.visits["desktop"].probe["lost"] == 0 and "context was lost" not in released.text()
    lost = sc.check_site(str(site(tmp_path, "context_lost")), out_dir=tmp_path / "out2", steps=2, sizes=("desktop",), variants=())
    assert lost.visits["desktop"].probe["lost"] == 1
    assert any("the WebGL context was lost 1 time" in b for b in lost.broken()), lost.broken()


def _frame_at(report, y: float) -> tuple[int, int, int]:
    """The colour of the first desktop frame at mid width and ``y`` of its height."""
    im = Image.open(report.visits["desktop"].steps[0].frame).convert("RGB")
    return im.getpixel((im.width // 2, round(im.height * y)))


def _opposite_the_bar(report) -> tuple[int, int, int]:
    """At 80 % of the height the fixtures' canvas shows, opposite their bar."""
    return _frame_at(report, 0.8)


def _is_the_canvas(px) -> bool:
    return px[0] > 200 and px[1] < 60 and px[2] > 200


def _is_the_bar(px) -> bool:  # #203040, through a JPEG
    return abs(px[0] - 32) < 24 and abs(px[1] - 48) < 24 and abs(px[2] - 64) < 24


@pytest.mark.browser
def test_the_frames_show_a_canvas_that_lies_under_an_opaque_box(tmp_path):
    """Run 3: a Chromium that puts pages together without the GPU path left a black box in every frame, opposite the
    text panel, and the agent spent 16 minutes on a fault no visitor sees. Whatever this machine's browser does, the
    frame shows the canvas, and the answer speaks of the camera only where it had to work around it."""
    r = sc.check_site(str(site(tmp_path, "under_a_bar")), out_dir=tmp_path / "out", steps=2, sizes=("desktop",), variants=())
    assert r.camera in ("true", "layer"), r.camera
    assert _is_the_canvas(_opposite_the_bar(r)), (_opposite_the_bar(r), r.camera)
    assert ("about these pictures" in r.text()) == (r.camera == "layer")
    assert json.loads((tmp_path / "out" / "report.json").read_text())["camera"] == r.camera


@pytest.mark.browser
def test_a_browser_without_the_gpu_path_is_found_out_and_worked_around(tmp_path, monkeypatch):
    """The same browser started without the switch that puts everything on SwiftShader: on a machine without a GPU it
    then composites in software and has the fault. The check finds it, gives the canvas a layer and photographs the
    truth; with the layer taken away it says that the frames have the fault. Each browser is tested once."""
    from antigravity3d.adapters.engines import web_browser, web_three

    tests_made = []
    real_test = sc._camera_test

    async def counted(ctx):
        tests_made.append(1)
        return await real_test(ctx)

    monkeypatch.setattr(sc, "_camera_test", counted)
    monkeypatch.setattr(web_three, "CHROMIUM_ARGS", [a for a in web_three.CHROMIUM_ARGS if not a.startswith("--use-angle")])
    try:
        folder = site(tmp_path, "under_a_bar")
        r = sc.check_site(str(folder), out_dir=tmp_path / "out", steps=2, sizes=("desktop",), variants=())
        assert _is_the_canvas(_opposite_the_bar(r)), (_opposite_the_bar(r), r.camera)
        if r.camera != "layer":
            pytest.skip(f"this machine's browser shows the canvas without help (camera: {r.camera!r}): nothing to work around")
        assert "photographed each canvas on a layer of its own" in r.text()
        assert r.visits["desktop"].probe["layer"] == {"given": 1, "left": 0}
        browser = web_browser.SHARED._session
        assert browser.notes == {"site_camera": "layer"} and len(tests_made) == 1
        again = sc.check_site(str(folder), out_dir=tmp_path / "out", steps=2, sizes=("desktop",), variants=())
        # the same browser, and its camera was not tested a second time
        assert again.camera == "layer" and web_browser.SHARED._session is browser and len(tests_made) == 1
        # without the layer: the fault is in the frame, and the answer says whose it is
        web_browser.SHARED.shutdown()
        monkeypatch.setattr(sc, "CANVAS_LAYER_CSS", ":where(canvas){}")
        bare = sc.check_site(str(folder), out_dir=tmp_path / "out", steps=2, sizes=("desktop",), variants=())
        assert bare.camera == "faulty" and not _is_the_canvas(_opposite_the_bar(bare)), (bare.camera, _opposite_the_bar(bare))
        assert "the frames here have it" in bare.text() and "Do not change the site for it" in bare.text()
        assert not bare.broken() and not [n for n in bare.noticed() if "canvas" in n.lower() and "black" in n.lower()]
    finally:
        web_browser.SHARED.shutdown()  # the next test starts the browser as the product does


@pytest.mark.browser
def test_a_camera_test_that_hangs_costs_its_wait_and_not_the_browser(tmp_path, monkeypatch):
    """The wait is for the test, not for the browser's start: bounded from outside, a slow start cancelled the run,
    which closes the browser that had just come up, and the check went on without knowing its camera."""
    import asyncio

    from antigravity3d.adapters.engines import web_browser

    web_browser.SHARED.shutdown()
    real_test = sc._camera_test

    async def hangs(ctx):
        await asyncio.sleep(60)

    monkeypatch.setattr(sc, "_camera_test", hangs)
    monkeypatch.setattr(sc, "CAMERA_WAIT_S", 0.3)
    folder = site(tmp_path, "under_a_bar")
    r = sc.check_site(str(folder), out_dir=tmp_path / "out", steps=2, sizes=("desktop",), variants=())
    assert r.camera == "" and r.visits["desktop"].loaded and "about these pictures" not in r.text()
    browser = web_browser.SHARED._session
    assert browser is not None and browser.alive() and web_browser.SHARED.launches == browser.generation
    assert "site_camera" not in browser.notes  # not known is not a result: the next check asks again
    monkeypatch.setattr(sc, "_camera_test", real_test)
    monkeypatch.setattr(sc, "CAMERA_WAIT_S", 10.0)
    again = sc.check_site(str(folder), out_dir=tmp_path / "out", steps=2, sizes=("desktop",), variants=())
    assert again.camera in ("true", "layer") and web_browser.SHARED._session is browser


async def _camera_says_layer(session, ctx) -> str:
    return "layer"


@pytest.mark.browser
def test_a_canvas_in_the_normal_flow_gets_a_layer_only_where_nothing_changes_for_a_visitor(tmp_path, monkeypatch):
    """The layer is a filter, and a filter moves a canvas that is not positioned in with the positioned content, over
    what was written before it. With the layer asked for whatever this browser needs: a canvas under a header that
    comes first in the document is left as it is and counted; one whose overlay comes after it gets the layer."""
    monkeypatch.setattr(sc, "camera", _camera_says_layer)
    covered = sc.check_site(str(site(tmp_path, "layer_in_flow_covered")), out_dir=tmp_path / "out1", steps=2,
                            sizes=("desktop",), variants=())
    assert covered.visits["desktop"].probe["layer"] == {"given": 0, "left": 1} and covered.visits["desktop"].probe["layerLeft"] == 1
    assert _is_the_bar(_frame_at(covered, 0.2)), _frame_at(covered, 0.2)  # the header is still over the canvas
    text = covered.text()
    assert "1 canvas in the page's normal flow could not be given one" in text and "Do not change the site for it" in text
    free = sc.check_site(str(site(tmp_path, "layer_in_flow_free")), out_dir=tmp_path / "out2", steps=2,
                         sizes=("desktop",), variants=())
    assert free.visits["desktop"].probe["layer"] == {"given": 1, "left": 0}
    assert _is_the_bar(_frame_at(free, 0.2)) and _is_the_canvas(_opposite_the_bar(free)), (_frame_at(free, 0.2), _opposite_the_bar(free))
    assert "photographed each canvas on a layer of its own" in free.text()
    fixed = sc.check_site(str(site(tmp_path, "under_a_bar")), out_dir=tmp_path / "out3", steps=2, sizes=("desktop",), variants=())
    assert fixed.visits["desktop"].probe["layer"] == {"given": 1, "left": 0} and _is_the_canvas(_opposite_the_bar(fixed))


def test_the_answer_passes_on_that_the_page_draws_no_occlusion_in_this_browser(tmp_path):
    """The skill's starter draws ambient occlusion on a visitor's GPU and not on a software renderer, which the check's
    browser is: the frames then lack something most visitors see, and the answer says so in the page's own words."""
    rep = sc.SiteReport("site", tmp_path)
    rep.visits["desktop"] = sc.Visit("desktop")
    for said, line in (("off: a software renderer (SwiftShader); ?ao=1 in the address shows it", True), ("on", False),
                       ("on: data-agy3d-camera asks for what a visitor with a GPU sees", False),
                       ("off: a phone", False), ("off: postprocessing and n8ao are not both installed", False), (None, False)):
        rep.visits["desktop"].probe = {"occlusion": said}
        text = rep.text()
        assert ("leaves its ambient occlusion off in this browser" in text) == line, (said, text)
        if line:
            assert "?ao=1 in the address shows it" in text and "a visitor with a GPU sees it" in text
            assert sc.CAMERA_ATTR in text and "this page does not read it" in text


@pytest.mark.browser
def test_the_page_is_told_it_stands_in_for_a_visitor_before_its_first_script(tmp_path):
    """The contract of round 8c: data-agy3d-camera is on <html> before any script of the page runs, so a page (the
    skill's starter) can draw what a visitor with a GPU sees although this browser renders in software. The fixture's
    first script, the first thing in its head, records whether it was there, and info().occlusion reports it: the
    record shows "on", and the answer says nothing about occlusion. A page that does not read the attribute and says
    "off: a software renderer" still gets the line."""
    reads = site(tmp_path, "camera_mode")
    r = run(reads, tmp_path, steps=2)
    said = r.visits["desktop"].probe["occlusion"]
    assert said == "on: data-agy3d-camera was on <html> before the first script", said
    assert "ambient occlusion" not in r.text()
    ignores = tmp_path / "sites" / "camera_ignored"
    shutil.copytree(reads, ignores)
    html = (ignores / "index.html").read_text()
    (ignores / "index.html").write_text(html.replace("const READS_IT = true;", "const READS_IT = false;"))
    r = sc.check_site(str(ignores), out_dir=tmp_path / "out2", steps=2, sizes=("desktop",), variants=())
    said = r.visits["desktop"].probe["occlusion"]
    assert said == "off: a software renderer (fixture; the first script saw the attribute: true)", said
    assert "leaves its ambient occlusion off in this browser" in r.text()


def test_the_answer_speaks_of_the_camera_only_when_it_was_at_fault(tmp_path):
    for cam, said in (("", False), ("true", False), ("layer", True), ("faulty", True)):
        text = sc.SiteReport("site", tmp_path, camera=cam).text()
        assert ("about these pictures" in text) == said, (cam, text)
    assert "2 canvases in the page's normal flow could not be given one" in sc.camera_line("layer", 2)
    assert sc.camera_line("true", 3) == "" and "canvases" not in sc.camera_line("faulty", 3)


@pytest.mark.browser
def test_subjects_under_opaque_html_or_cut_by_the_edge_are_reported(tmp_path):
    r = run(site(tmp_path, "subjects"), tmp_path, steps=2)
    d = r.visits["desktop"]
    for st in d.steps:
        got = {s["name"]: s for s in st.subjects}
        assert "old_style" not in got and len(got) == 8, st.subjects_note        # no box: nothing measured
        assert got["under_panel"]["hidden"] == 1.0 and got["under_panel"]["under"] == "div#panel"
        assert got["under_veil"]["hidden"] == 1.0 and got["under_veil"]["under"] == "div#veil"   # pointer-events: none
        for name in ("under_glass", "under_ghost", "under_dim", "CLEAR LABEL"):  # transparent, opacity 0, faded parent
            assert got[name]["hidden"] == 0.0, (name, got[name])
        assert got["CUT LABEL"]["edges"] == {"right": 0.4} and abs(got["CUT LABEL"]["cut"] - 0.4) < 1e-3
        assert 0.08 < got["edge_prop"]["cut"] < 0.1
    noticed = [n for n in r.noticed() if "the prop" in n or "the 3D label" in n]
    assert len(noticed) == 3, noticed
    # read between the two steps as well, and the same there: one stretch of the scroll
    assert any("the prop 'under_panel' lies under div#panel from 0% to 100% of the scroll (at steps 1 (0%) and 2 "
               "(100%) of 2 and between them; at worst 100% of what is in the frame, at 0%)" in n for n in noticed)
    assert any("the prop 'under_veil' lies under div#veil" in n for n in noticed)
    assert any("the 3D label 'CUT LABEL' runs out of the frame at the right edge" in n and "at worst 40% of it outside" in n
               for n in noticed)
    assert "edge_prop" not in r.text() and "under_glass" not in r.text()
    record = json.loads((tmp_path / "out" / "report.json").read_text())
    assert record["visits"]["desktop"]["steps"][0]["subjects"][0]["name"] == "under_panel"


@pytest.mark.browser
def test_a_hook_that_throws_lies_hangs_or_floods_breaks_nothing(tmp_path):
    t0 = time.monotonic()
    r = run(site(tmp_path, "subjects_hook"), tmp_path, steps=6)
    assert time.monotonic() - t0 < sc.ANSWER_S
    d = r.visits["desktop"]
    assert d.loaded and len(d.steps) == 6 and not r.unfinished and not d.page_errors
    notes = [s.subjects_note for s in d.steps]
    assert "threw: fixture hook boom" in notes[0]
    assert d.steps[1].subjects is None and notes[1] == "onScreen gives no box"
    many = d.steps[2].subjects
    assert len(many) == 64 and all(len(s["name"]) <= 80 for s in many) and notes[2] == "64 subjects with a box, more not read"
    assert d.steps[3].subjects is None and notes[3] == "onScreen gives no box"           # the old fields only
    assert d.steps[4].subjects is None and "did not resolve" in notes[4]
    assert d.steps[5].subjects is None and "proxy boom" in notes[5]
    lines = [n for n in r.noticed() if n.startswith("Desktop:") and "3D label" in n]
    assert len(lines) == sc.SUBJECT_LINES + 1 and len(r.text().splitlines()) <= 60


@pytest.mark.browser
def test_a_page_without_the_hook_says_nothing_about_subjects(tmp_path):
    r = run(site(tmp_path, "frozen"), tmp_path, steps=2)
    assert all(s.subjects is None and s.subjects_note == "no window.__site.info()" for s in r.visits["desktop"].steps)
    assert "the prop" not in r.text() and "3D label" not in r.text()


# --------------------------------------------------------------------------- stills for the page without WebGL


def test_chapter_ids_become_safe_distinct_file_names():
    names = sc.still_names(["intro", "Intro", "../../etc/passwd", "...", "", "a/b", "a-b", "con", "x" * 300, "été 2"])
    assert names == ["intro", "Intro-2", "etc-passwd", "chapter-4", "chapter-5", "a-b", "a-b-2", "chapter-con", "x" * 60,
                     "t-2"]
    assert len({n.lower() for n in names}) == len(names) and all("/" not in n and "." not in n for n in names)


def test_the_stills_line_says_where_they_are_and_what_they_are_for(tmp_path):
    rep = sc.SiteReport("site", tmp_path, steps=2)
    assert rep.stills_line() == "" and "page without WebGL" not in rep.text()
    rep.stills = {"note": "no window.__site.chapters() and setProgress()"}
    assert rep.stills_line() == ""
    made = [{"id": i, "file": f"{i}.webp", "rest": 0.7, "width": 1280, "height": 800, "bytes": 40_000, "content": 0.3,
             "how": ""} for i in ("intro", "how")]
    made[1]["content"] = 0.0
    rep.stills = {"dir": str(tmp_path / "stills"), "made": made, "skipped": [{"id": "outro", "why": "not drawn in time (TimeoutError)"}]}
    assert rep.stills_line() == (
        f"stills for the page without WebGL, one per chapter at the picture it rests on, the 3D canvas alone (2, 1280 x 800 "
        f"px WebP, 40 kB each on average): {tmp_path / 'stills'} (intro.webp, how.webp). Copy them beside the page "
        "(stills/<chapter id>.webp) and give each an alt text that says what it shows; how.webp shows nothing but the "
        "background; not made: 'outro' (not drawn in time (TimeoutError)).")


def _pixel(p: Path) -> tuple[int, int, int]:
    im = Image.open(p).convert("RGB")
    return im.getpixel((im.width // 2, im.height - 5))  # the bottom rows: where a browser without the GPU path leaves a band


@pytest.mark.browser
def test_one_still_per_chapter_shows_that_chapter_and_stays_in_its_folder(tmp_path):
    r = run(site(tmp_path, "stills"), tmp_path, steps=2)
    stills = tmp_path / "out" / "stills"
    made = {x["id"]: x for x in r.stills["made"]}
    assert sorted(p.name for p in stills.iterdir()) == sorted(
        ["intro.webp", "how.webp", "escape.webp", "Intro-2.webp", "chapter-5.webp", "a-b.webp", "a-b-2.webp"]), r.stills
    assert not any(p.name == "escape.webp" for p in tmp_path.rglob("*.webp") if p.parent != stills)
    want = {"intro": (255, 0, 0), "how": (0, 255, 0), "../../escape": (0, 0, 255), "Intro": (255, 255, 0),
            "...": (255, 0, 0), "a/b": (0, 255, 0), "a-b": (0, 0, 255)}
    for cid, rgb in want.items():
        got = _pixel(stills / made[cid]["file"])
        assert all(abs(a - b) <= 12 for a, b in zip(got, rgb)), (cid, got)
        assert (made[cid]["width"], made[cid]["height"]) == (1280, 800)
    assert {made[c]["how"] for c in ("intro", "how")} == {"drawn by setProgress", "drawn on the next frame"}
    record = json.loads((tmp_path / "out" / "report.json").read_text())
    assert len(record["stills"]["made"]) == 7 and "stills for the page without WebGL" in r.text()


@pytest.mark.browser
def test_a_chapters_hook_that_throws_or_is_missing_writes_no_stills(tmp_path):
    root = site(tmp_path, "frozen")
    r = run(root, tmp_path, steps=2)
    assert not (tmp_path / "out" / "stills").exists() and "page without WebGL" not in r.text()
    assert r.stills == {"note": "no window.__site.chapters() and setProgress()"}
    page = (root / "index.html").read_text().replace(
        "</script>", "window.__site = { setProgress() {}, chapters() { throw new Error('fixture chapters boom'); } };</script>")
    (root / "index.html").write_text(page)
    r = run(root, tmp_path / "again", steps=2)
    assert not (tmp_path / "again" / "out" / "stills").exists() and "page without WebGL" not in r.text()
    assert "threw: fixture chapters boom" in r.stills["note"]


# --------------------------------------------------------------------------- run 3: a picture that does not travel,
# one scale throughout, labels too small where the shot is about them, layers


def _box(name: str, box: list[float], kind: str = "prop", subject: bool | None = True, cut: float = 0.0,
         hidden: float | None = 0.0, px: tuple[int, int] | None = None, size: tuple[int, int] = (1440, 900)) -> dict:
    """One measured subject with its own box (``px`` from the box at ``size`` unless given)."""
    px = px or (round((box[2] - box[0]) * size[0]), round((box[3] - box[1]) * size[1]))
    return {"name": name, "kind": kind, "subject": subject, "box": box, "px": list(px), "cut": cut, "edges": {},
            "hidden": hidden, "under": ""}


def _visit(name: str, rows: list[list[dict] | None], tmp_path: Path, n: int | None = None) -> sc.Visit:
    n = n or len(rows)
    v = sc.Visit(name, loaded=True, load_s=1.0)
    v.steps = [sc.Step(i, i / max(n - 1, 1), 0, frame=str(tmp_path / f"{name}_{i:02d}.jpg"), subjects=r)
               for i, r in enumerate(rows) if r != "missing"]
    return v


# The shot's subject at each step of run 3 (benchmarks/results/site_run3_plugin), as its record (round 8's
# frames3/run3/report.json) has it: on the phone the gate fitted into one place above the panel for steps 1 to 5; on
# the desktop the subject moved between every two steps. The last step, a wide shot of all three props, names none.
RUN3_PHONE = [("gate", [0.1852, 0.1724, 0.8148, 0.4663]), ("gate", [0.1847, 0.1724, 0.8153, 0.4663]),
              ("gate", [0.1897, 0.1724, 0.8103, 0.4663]), ("gate", [0.1919, 0.1724, 0.8081, 0.4663]),
              ("gate", [0.18, 0.1737, 0.82, 0.465]), ("vault", [0.2143, 0.1724, 0.7857, 0.4663]),
              ("anchor", [0.2327, 0.1724, 0.7673, 0.4663]), ("anchor", [0.2063, 0.1724, 0.7937, 0.4663])]
RUN3_DESKTOP = [("gate", [0.5379, 0.2748, 0.8844, 0.835]), ("gate", [0.519, 0.2507, 0.9044, 0.8728]),
                ("gate", [0.607, 0.2643, 0.9368, 0.8051]), ("gate", [0.5308, 0.302, 0.8273, 0.7918]),
                ("gate", [0.4411, 0.2709, 0.7941, 0.8273]), ("vault", [0.5357, 0.2517, 0.8719, 0.8505]),
                ("anchor", [0.7092, 0.3014, 0.9988, 0.8528]), ("anchor", [0.5221, 0.2455, 0.8905, 0.8837])]
RUN3_LAST = {"desktop": [("gate", [0.4595, 0.43, 0.5808, 0.6154]), ("gate-label", [0.4834, 0.4067, 0.5502, 0.4236], 15),
                         ("vault-label", [0.6851, 0.4057, 0.7413, 0.4184], 11),
                         ("anchor-label", [0.8756, 0.4247, 0.9348, 0.4415], 15)],
             "phone": [("gate", [0.0966, 0.2753, 0.2948, 0.3628]), ("gate-label", [0.1357, 0.2643, 0.2449, 0.2723], 7),
                       ("vault-label", [0.4653, 0.2638, 0.5571, 0.2698], 5),
                       ("anchor-label", [0.7765, 0.2728, 0.8732, 0.2807], 7)]}


def _run3(name: str, tmp_path: Path) -> sc.Visit:
    rows: list = []
    for prop, box in RUN3_PHONE if name == "phone" else RUN3_DESKTOP:
        label = [box[0] + 0.1, box[1] - 0.05, box[2] - 0.1, box[1] - 0.01]
        rows.append([_box(prop, box), _box(prop + "-label", label, "label", px=(130, 22 if name == "phone" else 46))])
    last = RUN3_LAST[name]
    rows.append([_box(last[0][0], last[0][1], subject=None)]
                + [_box(n, b, "label", subject=None, px=(80, h)) for n, b, h in last[1:]])
    return _visit(name, rows, tmp_path)


def test_run3_record_the_phone_picture_does_not_travel_the_desktop_does(tmp_path):
    """Run 3: on the phone the gate kept its box (edges within 0.7 % of the window) over steps 1 to 5 while the page
    scrolled half its length; the frames still differed in small things, so the pixel comparison said nothing. On the
    desktop the subject moved by 3.8 % or more between any two steps, and nothing is said."""
    rep = sc.SiteReport("site", tmp_path, steps=9)
    rep.visits = {"desktop": _run3("desktop", tmp_path), "phone": _run3("phone", tmp_path)}
    runs = sc.held_runs(rep.visits["phone"].steps)
    assert [(r["name"], [s.index for s in r["steps"]]) for r in runs] == [("gate", [0, 1, 2, 3, 4])]
    assert 0.006 < runs[0]["moved"] < 0.007 and sc.held_runs(rep.visits["desktop"].steps) == []
    held = [n for n in rep.noticed() if "does not travel" in n]
    assert held == [
        "Phone: the picture does not travel: the prop 'gate', the shot's subject, keeps its place and size on screen "
        "at steps 1 to 5 of 9 (0% to 50%, 50% of the scroll): its box moves by at most 1% of the window while the "
        "page scrolls on. Let the camera move through those chapters (a push in, a turn round the subject, a new "
        "angle per chapter) instead of framing the subject the same way at every step. Look at phone_00.jpg to "
        "phone_04.jpg."], held
    # the closing wide shot names no subject, and its three labels are 5 to 15 px tall: each is named, per size
    small = [n for n in rep.noticed() if "too small to read at" in n]
    assert len(small) == 6 and all("step 9 of 9 (100%)" in n for n in small)
    assert ("Desktop: the 3D label 'vault-label' is in the frame where the shot is about it, but too small to read at "
            "step 9 of 9 (100%) (at worst 11 px tall, under 16): make it larger there or frame it closer. Look at "
            "desktop_08.jpg.") in small
    text = rep.text()
    measures = text[text.index("Measures:"):]
    assert ("- Desktop: one scale throughout: the shot's subject fills 49% to 64% of the window (its height or width, "
            "whichever it fills more) at the 8 steps whose subject the page names, 8 of them within a quarter of the "
            "median (56%): every picture is the same kind of shot. A story usually changes scale between chapters "
            "(wide to set the scene, close for a detail).") in measures
    assert "does not travel" not in measures and len(text.splitlines()) <= 60


def test_a_held_subject_is_named_only_over_a_real_stretch_of_the_scroll(tmp_path):
    still = [0.3, 0.2, 0.7, 0.8]
    near = [0.31, 0.21, 0.71, 0.79]                       # within 2 % of the window: the same box
    away = [0.33, 0.2, 0.73, 0.8]                         # 3 %: a camera that moves, if slowly

    def held(rows, n=None):
        runs = sc.held_runs(_visit("phone", rows, tmp_path, n).steps)
        return [(r["name"], [s.index for s in r["steps"]]) for r in runs]

    # two steps at the top of the page: a page may rest there for a step
    assert held([[_box("hero", still)], [_box("hero", still)], [_box("hero", away)], [_box("hero", still)]]) == []
    # three steps over half the scroll: named; a slow drift counts from the run's first box, not step by step
    assert held([[_box("hero", still)], [_box("hero", near)], [_box("hero", still)], [_box("hero", away)], None]) == [
        ("hero", [0, 1, 2])]
    drift = [[_box("hero", [0.3 + 0.015 * i, 0.2, 0.7 + 0.015 * i, 0.8])] for i in range(5)]
    assert held(drift) == []
    # three neighbouring steps of 25 cover 8 % of the scroll: one chapter's rest, not named; seven are
    rows = [[_box("hero", still)]] * 3 + [[_box("hero", [0.1 * (i % 2), 0.1, 0.5, 0.5])] for i in range(22)]
    assert held(rows) == []
    assert held([[_box("hero", still)]] * 7 + rows[7:]) == [("hero", [0, 1, 2, 3, 4, 5, 6])]
    # a step missing (the check ran out of time) breaks the run; so does another subject in the same place
    assert held([[_box("hero", still)], "missing", [_box("hero", still)], [_box("hero", still)]], 4) == []
    assert held([[_box("hero", still)], [_box("other", still)], [_box("hero", still)], [_box("hero", still)]]) == []
    # only what the page names as the shot's subject: a prop in the background or a page that names nothing
    moving = [[_box("hero", still, subject=False), _box("x", [0.1 * i, 0.2, 0.3 + 0.1 * i, 0.5])] for i in range(3)]
    assert held(moving) == []
    assert held([[_box("hero", still, subject=None)]] * 5) == []
    assert held([[_box("HERO", still, "label")]] * 5) == []
    # a layer is a subject like a prop, and is called a layer
    rep = sc.SiteReport("site", tmp_path, steps=3)
    rep.visits = {"phone": _visit("phone", [[_box("slabs", still, "layer")]] * 3, tmp_path)}
    assert any(n.startswith("Phone: the picture does not travel: the layer 'slabs', the shot's subject")
               for n in rep.noticed())
    # a page without the hook says nothing
    rep.visits = {"phone": _visit("phone", [None] * 3, tmp_path)}
    assert not [n for n in rep.noticed() if "travel" in n]


def test_one_scale_is_a_measure_said_only_when_most_steps_share_it(tmp_path):
    def line(sizes, subject=True):
        rows = [[_box("hero", [0.5 - s / 2, 0.5 - s / 2, 0.5 + s / 2, 0.5 + s / 2], subject=subject)] for s in sizes]
        rep = sc.SiteReport("site", tmp_path, steps=len(rows))
        rep.visits = {"desktop": _visit("desktop", rows, tmp_path)}
        return rep.scale_line(rep.visits["desktop"]), rep

    said, rep = line([0.5, 0.55, 0.6, 0.5, 0.45, 0.2])            # 5 of 6 within a quarter of the median
    assert "fills 20% to 60% of the window" in said and "at the 6 steps whose subject the page names, 5 of them" in said
    assert said in rep.text() and not [n for n in rep.noticed() if "one scale" in n]   # a measure, not a fault
    assert line([0.8, 0.5, 0.25, 0.5, 0.12, 0.6])[0] == ""        # a story that changes scale
    assert line([0.5, 0.5, 0.5])[0] == ""                         # too few steps to say
    assert line([0.5] * 6, subject=None)[0] == ""                  # no subject named: nothing guessed
    # two subjects of one shot are one picture: the box around both
    rows = [[_box("a", [0.1, 0.4, 0.3, 0.5]), _box("b", [0.6, 0.4, 0.8, 0.5]),
             _box("c", [0, 0, 1, 1], subject=False)]] * 4
    assert list(sc.subject_scale(_visit("desktop", rows, tmp_path).steps).values()) == [pytest.approx(0.7)] * 4


def test_a_label_too_small_where_the_shot_is_about_it_is_named_and_one_in_the_background_is_not(tmp_path):
    rep = sc.SiteReport("site", tmp_path, steps=4)
    big, small = (300, 40), (60, 9)
    rows = [[_box("hero", [0.3, 0.3, 0.6, 0.6]), _box("HERO", [0.3, 0.2, 0.5, 0.25], "label", px=big),
             _box("FAR", [0.8, 0.2, 0.9, 0.21], "label", subject=False, px=small),           # background: not named
             _box("WIDE", [0.3, 0.2, 0.5, 0.25], "label", subject=False, px=big)],
            [_box("hero", [0.3, 0.3, 0.6, 0.6]), _box("HERO", [0.3, 0.2, 0.5, 0.25], "label", px=small),
             _box("FAR", [0.8, 0.2, 0.9, 0.3], "label", subject=False, px=big)],
            [_box("hero", [0.3, 0.3, 0.6, 0.6]), _box("HERO", [0.3, 0.2, 0.5, 0.25], "label", px=(60, 12)),
             _box("CUT", [0.9, 0.2, 1.1, 0.21], "label", cut=0.5, px=small)],                # cut: that line says so
            [_box("hero", [0.3, 0.3, 0.6, 0.6], subject=None),                               # a wide shot names none
             _box("WIDE", [0.3, 0.2, 0.5, 0.21], "label", subject=None, px=(60, 14)),
             _box("HERO", [0.3, 0.2, 0.5, 0.25], "label", subject=None, px=big)]]
    rep.visits = {"desktop": _visit("desktop", rows, tmp_path)}
    lines = [n for n in rep.noticed() if "3D label" in n]
    assert lines == [
        "Desktop: the 3D label 'HERO' is in the frame where the shot is about it, but too small to read at steps 2 "
        "(33%) and 3 (67%) of 4 (at worst 9 px tall, under 16): make it larger there or frame it closer. Look at "
        "desktop_01.jpg.",
        "Desktop: the 3D label 'CUT' runs out of the frame at the frame's edge at step 3 of 4 (67%) (at worst 50% of "
        "it outside); it is never taller than 9 px at any step (its largest is at step 3 of 4 (67%)), too small to "
        "read. Look at desktop_02.jpg.",
        "Desktop: the 3D label 'WIDE' is in the frame where the shot is about it, but too small to read at step 4 of "
        "4 (100%) (at worst 14 px tall, under 16): make it larger there or frame it closer. Look at desktop_03.jpg."
    ], lines
    # a page that never names a subject: only the old rule (never readable at any step), as before
    plain = [[{**s, "subject": None} for s in r] for r in rows]
    rep.visits = {"desktop": _visit("desktop", plain, tmp_path)}
    assert [n[:30] for n in rep.noticed() if "3D label" in n] == ["Desktop: the 3D label 'CUT' ru"]
    assert sc.small_labels(rep.visits["desktop"].steps) == {}


def test_a_layer_is_measured_and_named_as_a_prop_is():
    row = {"name": "slabs", "kind": "layer", "box": [0.5, 0.2, 1.3, 0.6], "px": [1152, 360], "cut": 0.375,
           "edges": {"right": 0.375}, "hidden": 0.2, "under": "div#panel", "subject": True}
    s = sc._subject(row)
    assert s["kind"] == "layer" and sc.subject_faults(s) == (True, True)          # a prop's thresholds, 30 % and 15 %
    assert sc.subject_faults({**s, "cut": 0.25, "hidden": 0.12}) == (False, False)
    import asyncio

    class Page:
        async def evaluate(self, _):
            return {"list": [row, {**row, "name": "hero", "kind": "prop", "subject": False}]}

    got, _, _ = asyncio.run(sc._Visitor.subjects(None, Page()))
    assert [(x["name"], x["kind"], x["background"]) for x in got] == [("slabs", "layer", False), ("hero", "prop", True)]
    rep = sc.SiteReport("site", Path("."), steps=2)
    v = sc.Visit("desktop", loaded=True, load_s=1.0)
    v.steps = [sc.Step(0, 0.0, 0, frame="desktop_00.jpg", subjects=got), sc.Step(1, 1.0, 0, frame="desktop_01.jpg")]
    rep.visits = {"desktop": v}
    assert [n for n in rep.noticed() if "slabs" in n] == [
        "Desktop: the layer 'slabs' lies under div#panel at step 1 of 2 (0%) (at worst 20% of what is in the frame); "
        "it runs out of the frame at the right edge at step 1 of 2 (0%) (at worst 38% of it outside). Look at "
        "desktop_00.jpg."]


@pytest.mark.browser
def test_a_pinned_subject_a_small_label_and_layers_through_the_page_hook(tmp_path):
    r = run(site(tmp_path, "subjects_pinned"), tmp_path, steps=5)
    d = r.visits["desktop"]
    kinds = {s["name"]: s["kind"] for st in d.steps for s in st.subjects}
    assert kinds == {"hero": "prop", "HERO LABEL": "label", "slabs": "layer", "deck": "layer"}, kinds
    assert d.steps[0].subjects[2]["hidden"] == 1.0  # the slabs lie under the panel, measured
    noticed = r.noticed()
    held = [n for n in noticed if "does not travel" in n]
    assert len(held) == 1 and ("the prop 'hero', the shot's subject, keeps its place and size on screen at steps 1 "
                               "to 3 of 5 (0% to 50%, 50% of the scroll): its box moves by at most 0% of the window"
                               in held[0]), held
    assert [n.split(":")[1].strip() for n in noticed if "too small to read" in n] == [
        "the 3D label 'HERO LABEL' is in the frame where the shot is about it, but too small to read at step 5 of 5 "
        "(100%) (at worst 9 px tall, under 16)"]
    assert any(n.startswith("Desktop: the layer 'deck' runs out of the frame at the right edge at step 5 of 5 (100%)")
               for n in noticed), noticed
    assert "slabs" not in r.text()                   # a layer in the background, under the panel: not named
    assert "Desktop: one scale throughout: the shot's subject fills 40% to 55% of the window" in r.text()
    assert "5 steps whose subject the page names, 4 of them" in r.text()


@pytest.mark.browser
def test_the_page_knows_it_is_drawing_stills_and_only_then(tmp_path):
    """The contract of round 8: data-agy3d-still is on <html> from before the first still until after the last, also
    when a still fails, so a page may frame its subject for the whole canvas there; it is gone afterwards."""
    import asyncio

    from playwright.async_api import async_playwright

    from antigravity3d.adapters.engines.web_three import WebThreeValidator, _launch_args

    root = site(tmp_path, "still_mode")
    out = tmp_path / "out"
    out.mkdir()

    async def go():
        srv = sc._SiteServer(root)
        try:
            async with async_playwright() as pw:
                b = await pw.chromium.launch(executable_path=WebThreeValidator().binary(), args=list(_launch_args()))
                page = await b.new_page(viewport={"width": 640, "height": 400})
                await page.add_init_script(sc._probe_script(False))
                await page.goto(srv.url)
                before = await page.evaluate("document.documentElement.hasAttribute('data-agy3d-still')")
                vis = sc._Visitor("desktop", srv.url, srv.origin, out, sc._Clock(time.monotonic(), 120.0), "block")
                stills = await vis.stills(page)
                after = await page.evaluate("[document.documentElement.hasAttribute('data-agy3d-still'), "
                                            "window.__seen, window.__changes]")
                await b.close()
                return before, stills, after
        finally:
            srv.close()

    before, stills, (after, seen, changes) = asyncio.run(go())
    assert before is False and after is False and changes == [True, False]
    assert {t for t, _ in seen} == {1, 2, 3} and all(on for _, on in seen), seen   # the third, after the failed second
    assert [x["id"] for x in stills["made"]] == ["one", "three"] and "fixture still boom" in stills["skipped"][0]["why"]
    for x in stills["made"]:
        assert all(abs(a - b) <= 12 for a, b in zip(_pixel(out / "stills" / x["file"]), (0, 255, 0))), x


# --------------------------------------------------------------------------- the subject against its ground


def _ground(colour: tuple[int, int, int], size: tuple[int, int] = (1440, 900)) -> np.ndarray:
    """A canvas-only frame of run 4's dark ground with a quad of ``colour`` in its middle 60 % each way."""
    w, h = size
    a = np.empty((h, w, 3)); a[:] = (16, 20, 26)
    a[int(0.2 * h):int(0.8 * h), int(0.2 * w):int(0.8 * w)] = colour
    return a


def test_the_subject_against_its_ground_is_measured_where_its_box_is():
    """Three quarters of what stands in the subject's box within this much of the background's colour: dark steel on
    a dark ground (run 4's look) under the limit, the same prop lit far above it."""
    box = [[0.2, 0.2, 0.8, 0.8]]
    dark = sc.subject_contrast(jpeg(_ground((22, 26, 34))), box)
    lit = sc.subject_contrast(jpeg(_ground((200, 140, 60))), box)
    assert dark < sc.CONTRAST_LOW < 0.5 < lit, (dark, lit)
    # the box of two subjects is the one box round both; a box out of the frame is clipped to it
    assert sc.subject_contrast(jpeg(_ground((200, 140, 60))), [[0.2, 0.2, 0.5, 0.8], [0.5, 0.2, 0.8, 1.6]]) > 0.5
    # no measure for nothing to measure or a box too small to say anything
    assert sc.subject_contrast(jpeg(_ground((200, 140, 60))), []) is None
    assert sc.subject_contrast(jpeg(_ground((200, 140, 60))), [[0.5, 0.5, 0.51, 0.9]]) is None
    assert sc.subject_contrast(jpeg(_ground((200, 140, 60))), [[1.2, 0.2, 1.5, 0.8]]) is None
    # a canvas that fills only the window's right half: the box is in the window's terms
    half = jpeg(_ground((200, 140, 60), (720, 900)))
    rect, window = {"x": 720, "y": 0, "width": 720, "height": 900}, (1440, 900)
    assert sc.subject_contrast(half, [[0.6, 0.2, 0.9, 0.8]], rect, window) > 0.5
    assert sc.subject_contrast(half, [[0.0, 0.2, 0.3, 0.8]], rect, window) is None   # left of the canvas


def test_the_dark_subject_is_named_when_it_is_the_look_and_not_for_one_dark_step(tmp_path):
    def rep_with(values: list[float | None]) -> sc.SiteReport:
        rep = sc.SiteReport("site", tmp_path, steps=len(values))
        v = sc.Visit("desktop", loaded=True, load_s=1.0)
        v.steps = [sc.Step(i, i / (len(values) - 1), 0, frame=str(tmp_path / f"desktop_{i:02d}.jpg"),
                           canvas_frame=str(tmp_path / f"desktop_{i:02d}_canvas.jpg"), contrast=c)
                   for i, c in enumerate(values)]
        rep.visits = {"desktop": v}
        return rep

    # run 4's desktop, as frames3/run4 measures it
    lines = [n for n in rep_with([0.06, 0.06, 0.08, 0.05, 0.07, 0.36, 0.29, 0.09, 0.06]).noticed() if "ground" in n]
    assert lines == ["Desktop: the shot's subject hardly stands out from its ground at steps 1 (0%), 2 (12%), 3 (25%), "
                     "4 (38%), 5 (50%), 8 (88%) and 9 (100%) of 9 (7 of the 9 steps whose subject the page names): "
                     "three quarters of what stands where the subject is lies within 6%, 6%, 8%, 5%, 7%, 9%, 6% of the "
                     "background's colour, at worst 5% (under 10% the subject reads as a hole in the picture). A dark "
                     "material on a dark ground does, and a light one on a light ground: give the prop's main material "
                     "a value well away from the background's, or bring light to it. Look at desktop_03_canvas.jpg."]
    # one dark step of nine (a chapter at night), or run 3's desktop: nothing
    assert not [n for n in rep_with([0.3, 0.05, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3, None]).noticed() if "ground" in n]
    assert not [n for n in rep_with([0.28, 0.28, 0.29, 0.30, 0.28, 0.25, 0.32, 0.29, None]).noticed() if "ground" in n]
    # two of six steps that have a measure: a third
    assert [n for n in rep_with([0.05, 0.05, 0.3, 0.3, 0.3, 0.3, None, None]).noticed() if "ground" in n]


@pytest.mark.browser
def test_a_dark_subject_on_a_dark_ground_is_named_and_a_lit_one_is_not(tmp_path):
    root = site(tmp_path, "ground")
    r = run(root, tmp_path)
    d = r.visits["desktop"]
    assert all(s.contrast is not None and s.contrast < sc.CONTRAST_LOW for s in d.steps), [s.contrast for s in d.steps]
    lines = [n for n in r.noticed() if "hardly stands out from its ground" in n]
    assert len(lines) == 1 and lines[0].startswith("Desktop: the shot's subject hardly stands out from its ground at "
                                                   "steps 1 (0%), 2 (50%) and 3 (100%) of 3 (3 of the 3 steps"), lines
    record = json.loads((tmp_path / "out" / "report.json").read_text())
    assert [s["contrast"] for s in record["visits"]["desktop"]["steps"]] == [s.contrast for s in d.steps]

    page = root / "index.html"
    page.write_text(page.read_text().replace("const LIT = false;", "const LIT = true;"))
    r = run(root, tmp_path)
    assert all(s.contrast > 0.5 for s in r.visits["desktop"].steps) and "from its ground" not in r.text()


# --------------------------------------------------------------------------- between the steps; the camera on its way


def test_the_positions_between_the_steps_go_coarse_to_fine_and_leave_the_steps_out():
    levels = sc.between_levels(9)
    flat = [x for lv in levels for x in lv]
    assert [len(lv) for lv in levels] == [8, 16] and len(set(flat)) == len(flat) == 24
    assert levels[0][:2] == [1 / 16, 3 / 16] and not set(flat) & {i / 8 for i in range(9)}
    assert sc.between_levels(2) == [[0.5], [0.25, 0.75]]


def test_a_fault_found_between_the_steps_is_one_finding_with_its_stretch_of_the_scroll(tmp_path):
    rep = sc.SiteReport("site", tmp_path, steps=3)
    v = sc.Visit("desktop", loaded=True, load_s=1.0)
    def clear() -> list[dict]:
        return [_box("press", [0.3, 0.3, 0.7, 0.7])]

    def cut(x0: float) -> list[dict]:  # the box's right part beyond the right edge
        out = round((x0 + 0.4 - 1) / 0.4, 4)
        return [{**_box("press", [x0, 0.3, x0 + 0.4, 0.7], cut=out), "edges": {"right": out}}]

    v.steps = [sc.Step(i, i / 2, 0, frame=str(tmp_path / f"desktop_{i:02d}.jpg"), subjects=clear()) for i in range(3)]
    shares = [0.125, 0.25, 0.375, 0.625, 0.75, 0.875]
    rows = {0.625: cut(0.75), 0.75: cut(0.8)}
    v.between = [sc.Step(-1, s, 0, subjects=rows.get(s, clear()), between=True) for s in shares]
    rep.visits = {"desktop": v}
    assert sc.extra_frames(v) == [v.between[4]]
    v.between[4].frame = str(tmp_path / "desktop_x1.jpg")
    assert [n for n in rep.noticed() if "'press' runs out" in n] == [
        "Desktop: the prop 'press' runs out of the frame at the right edge from 62% to 75% of the scroll, between "
        "the photographed steps (at worst 50% of it outside, at 75%). Look at desktop_x1.jpg."]
    # where the page says its camera is moving there, nothing
    for st in v.between:
        for x in st.subjects:
            x["moving"] = st.share in rows
    assert not [n for n in rep.noticed() if "'press' runs out" in n] and sc.extra_frames(v) == []
    # unless chapter text is readable there: then the camera on its way excuses nothing, and the line says why
    for st in v.between:
        st.moving, st.text = st.share in rows, 128
        for x in st.subjects:
            x["text_up"] = True
    assert [n for n in rep.noticed() if "'press' runs out" in n] == [
        "Desktop: the prop 'press' runs out of the frame at the right edge from 62% to 75% of the scroll, between "
        "the photographed steps (at worst 50% of it outside, at 75%). There the chapter's text is up while the "
        "camera is still on its way to the chapter's shot: show the text when the shot is held, as the skill's "
        "starter does, or finish the move first. Look at desktop_x1.jpg."]
    # a second subject cut at the same positions is told so in a few words: the reason is said once in an answer (the
    # check's first answer on run 5's site said the sentence seven times)
    for st in v.between:
        if st.share in rows:
            x0 = st.subjects[0]["box"][0]
            st.subjects.append({**st.subjects[0], **_box("tag", [x0, 0.3, x0 + 0.4, 0.7], cut=st.subjects[0]["cut"]),
                                "edges": st.subjects[0]["edges"], "moving": True, "text_up": True})
    both = [n for n in rep.noticed() if "runs out" in n]
    assert len(both) == 2 and sc.TEXT_IN_MOVE in both[0] and sc.TEXT_IN_MOVE not in both[1], both
    assert sc.TEXT_IN_MOVE_AGAIN in both[1] and "".join(rep.noticed()).count(sc.TEXT_IN_MOVE) == 1


def _travel(tmp_path: Path, mode: str) -> sc.SiteReport:
    root = site(tmp_path / mode, "travel")
    page = root / "index.html"
    page.write_text(page.read_text().replace("const MODE = 'between';", f"const MODE = '{mode}';"))
    return sc.check_site(str(root), out_dir=tmp_path / mode / "out", steps=3, sizes=("desktop",), variants=())


@pytest.mark.browser
def test_a_subject_out_of_the_frame_only_between_the_steps_is_found_with_its_stretch_and_a_frame(tmp_path):
    r = _travel(tmp_path, "between")
    d = r.visits["desktop"]
    assert d.between_planned == 6 and len(d.between) == 6, d.between_planned
    lines = [n for n in r.noticed() if "'press' runs out" in n]
    assert lines == ["Desktop: the prop 'press' runs out of the frame at the right edge from 62% to 75% of the scroll, "
                     "between the photographed steps (at worst 56% of it outside, at 75%). Look at "
                     "desktop_x1.jpg."], lines
    assert (tmp_path / "between" / "out" / "desktop_x1.jpg").is_file()
    assert "read at 6 of 6 positions between the steps" in r.text()
    record = json.loads((tmp_path / "between" / "out" / "report.json").read_text())
    shares = [round(s["share"], 3) for s in record["visits"]["desktop"]["between"]]
    assert shares == [0.125, 0.25, 0.375, 0.625, 0.75, 0.875]

    r = _travel(tmp_path, "between-moving")
    assert not [n for n in r.noticed() if "'press' runs out" in n]
    assert not (tmp_path / "between-moving" / "out" / "desktop_x1.jpg").exists()
    assert [s.moving for s in r.visits["desktop"].between] == [False, False, False, True, True, False]


@pytest.mark.browser
def test_a_subject_out_of_the_frame_at_a_step_is_no_fault_while_the_camera_is_on_its_way(tmp_path):
    r = _travel(tmp_path, "step")
    lines = [n for n in r.noticed() if "'press' runs out" in n]
    assert lines == ["Desktop: the prop 'press' runs out of the frame at the right edge at step 2 of 3 (50%) (at worst "
                     "50% of it outside). Look at desktop_01.jpg."], lines
    r = _travel(tmp_path, "step-moving")
    d = r.visits["desktop"]
    assert d.steps[1].moving and "camera is between two shots" in d.steps[1].subjects_note
    assert not [n for n in r.noticed() if "'press' runs out" in n]


_IN_A_MOVE = ("There the chapter's text is up while the camera is still on its way to the chapter's shot: show the "
              "text when the shot is held, as the skill's starter does, or finish the move first.")


@pytest.mark.browser
@pytest.mark.parametrize("where", ["step", "between"])
def test_a_camera_on_its_way_excuses_nothing_where_the_chapter_text_is_up(tmp_path, where):
    """Run 5's site showed its new chapter's text as the camera set off, said moving, and the check said nothing at
    62 %, the frame a blind judge named in all six verdicts. The same subject out of the frame: named with the reason
    where the page says moving and keeps its text up; not named where its text fades out over the move (0.4 s, which
    the check waits out); named as before, without the reason, where the page does not say moving."""
    def lines(r: sc.SiteReport) -> list[str]:
        return [n for n in r.noticed() if "'press' runs out" in n]

    up = _travel(tmp_path, f"{where}-moving-text")
    found = lines(up)
    look = f"desktop_{'01' if where == 'step' else 'x1'}.jpg"
    assert len(found) == 1 and found[0].endswith(f"{_IN_A_MOVE} Look at {look}."), found
    d = up.visits["desktop"]
    at = [p for p in sc._positions(d) if p.moving]
    assert at and all(p.text >= sc.TEXT_READABLE for p in at), [(p.share, p.text) for p in at]
    if where == "step":  # the contact sheet marks the step
        assert {"subject cut", "text mid-move"} <= set(sc.sheet_flags(d.steps[1], set(), set())), d.steps[1]
        assert "text mid-move" not in sc.sheet_flags(d.steps[0], set(), set())

    hides = _travel(tmp_path, f"{where}-moving-text-hides")
    assert not lines(hides), lines(hides)
    at = [p for p in sc._positions(hides.visits["desktop"]) if p.moving]
    assert at and all(p.text == 0 for p in at), [(p.share, p.text) for p in at]

    held = lines(_travel(tmp_path, f"{where}-text"))
    assert len(held) == 1 and _IN_A_MOVE not in held[0], held


@pytest.mark.browser
def test_chapter_text_is_counted_where_it_lies_over_the_scene_and_is_seen(tmp_path):
    """The measure of readable chapter text: a top bar (header, nav) and a 3D label give none, a panel faded to 0.3
    gives none, text below the canvas gives none; the panel shown gives every character it has."""
    import asyncio

    from playwright.async_api import async_playwright

    from antigravity3d.adapters.engines.web_three import WebThreeValidator, _launch_args

    root = site(tmp_path, "chapter_text")

    async def go():
        srv = sc._SiteServer(root)
        try:
            async with async_playwright() as pw:
                b = await pw.chromium.launch(executable_path=WebThreeValidator().binary(), args=list(_launch_args()))
                page = await b.new_page(viewport={"width": 1440, "height": 900})
                await page.add_init_script(sc._probe_script(False))
                got = {}
                await page.goto(srv.url)
                await page.wait_for_function("window.__panelChars > 0")
                got["faded"] = await page.evaluate("window.__agySite.chapterText()")
                got["bar and label"] = await page.evaluate(
                    "document.getElementById('panel').remove(), window.__agySite.chapterText()")
                await page.goto(srv.url + "?panel=1")
                await page.wait_for_function("window.__panelChars > 0")
                got["shown"], got["chars"] = await page.evaluate(
                    "[window.__agySite.chapterText(), window.__panelChars]")
                await b.close()
                return got
        finally:
            srv.close()

    got = asyncio.run(go())
    assert got["faded"] == 0 and got["bar and label"] == 0, got
    assert got["shown"] == got["chars"] > sc.TEXT_READABLE, got


@pytest.mark.browser
def test_the_pass_between_the_steps_keeps_to_its_allowance_on_a_slow_page(tmp_path, monkeypatch):
    """Every frame of the page takes half a second; a reading waits for two of them."""
    monkeypatch.setattr(sc, "BETWEEN_S", 3.0)
    r = run(site(tmp_path, "slow_frames"), tmp_path, steps=3)
    d = r.visits["desktop"]
    assert len(d.steps) == 3 and d.between_planned == 6
    assert 1 <= len(d.between) < 6 and d.between_s <= sc.BETWEEN_S + 1.0, (len(d.between), d.between_s)
    assert all(s.subjects for s in d.between)   # a reading cut off by the allowance is not kept as a failed one
    assert f"read at {len(d.between)} of 6 positions between the steps" in r.text()


# --------------------------------------------------------------------------- chapter text faded in a card that is up

# One chapter's card over the scene, up from 55 % of the scroll (hidden before, its lines at 0 with it). MODE says
# how its three lines come when it is up:
#   'instant': whole at once;
#   'scrub':   tied to the scroll position, line by line from 55 % to 90 % (run 6's GSAP scrub), so a visitor who
#              stops at 62 % or 75 % reads a card part way; three photographed steps (0, 50, 100 %) never see it;
#   'tween':   a JS tween of 0.8 s per line, staggered by 0.1 s, started when the card comes up, setting inline styles
#              every frame (the plugin's guide's GSAP entrance, made slower: a read 100 ms after a jump sees it mid-way);
#   'css':     a CSS transition of 0.9 s started when the card comes up (longer than the 0.6 s the pass between the
#              steps waits for transitions);
#   'dim':     at 0.6 everywhere the card is up, by design.
# HOOK: whether the page gives window.__site.info() (without it the check reads at its photographed steps only);
# with 'scrub' and no hook the stretch is moved to hold the step at 50 % (card up from 45 %).
_FADED_PAGE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>A chapter card</title>
<style>html,body{margin:0;background:#101418;color:#eee;font:16px sans-serif}
canvas{position:fixed;inset:0;width:100vw;height:100vh;z-index:0}
.card{position:fixed;left:5vw;top:15vh;width:30vw;z-index:1;padding:1rem;background:rgba(16,18,21,0.82);opacity:0}
.up .card{opacity:1}
.css .card p,.css .card h2{transition:opacity 0.9s linear;opacity:0}.css.up .card p,.css.up .card h2{opacity:1}</style>
</head><body><canvas id="c"></canvas>
<section data-chapter="press"><div class="card">
<h2>Addresses that survive edits</h2>
<p>Bare line numbers drift silently when a file changes; anchored addresses follow moved content.</p>
<p>Rewritten spans are refused instead of being quietly patched in the wrong place.</p>
</div></section>
<div style="height:400vh"></div>
<script type="module">
import { setup, QUAD } from './gl.js';
const MODE = 'scrub', HOOK = true;
const { gl, quad, color } = setup(document.getElementById('c'));
quad(QUAD);
gl.clearColor(0.06, 0.08, 0.1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
color(0.85, 0.55, 0.25); gl.drawArrays(gl.TRIANGLES, 0, 6);
const root = document.documentElement, lines = [...document.querySelectorAll('.card > *')];
root.classList.toggle('css', MODE === 'css');
const from = MODE === 'scrub' && !HOOK ? 0.45 : 0.55;
const share = () => scrollY / Math.max(1, root.scrollHeight - innerHeight);
const clamp = (x) => Math.min(1, Math.max(0, x));
let up = null, tween = 0;
const play = () => {  // a timed entrance, as GSAP plays one: inline opacity set every frame
  const id = ++tween, t0 = performance.now();
  const frame = () => {
    if (id !== tween) return;
    const s = (performance.now() - t0) / 1000;
    lines.forEach((el, i) => { el.style.opacity = String(clamp((s - 0.1 * i) / 0.8)); });
    if (s < 0.8 + 0.1 * lines.length) requestAnimationFrame(frame);
  };
  frame();
};
const update = () => {
  const t = share(), now = t >= from - 1e-3;
  if (now !== up) {
    up = now;
    root.classList.toggle('up', up);
    if (MODE === 'tween') { tween++; lines.forEach((el) => { el.style.opacity = '0'; }); if (up) play(); }
  }
  if (MODE === 'instant' || MODE === 'dim') lines.forEach((el) => { el.style.opacity = up ? (MODE === 'dim' ? '0.6' : '1') : '0'; });
  if (MODE === 'scrub') lines.forEach((el, i) => { el.style.opacity = String(clamp((t - from - 0.1 * i) / 0.15)); });
};
addEventListener('scroll', update);
update();
if (HOOK) window.__site = { info: () => ({ onScreen: { press: { box: [0.45, 0.3, 0.75, 0.7], kind: 'prop', subject: true } } }) };
</script></body></html>
"""


def _faded_site(tmp_path: Path, mode: str, hook: bool = True) -> Path:
    root = tmp_path / f"{mode}{'' if hook else '-nohook'}"
    root.mkdir(parents=True)
    (root / "index.html").write_text(_FADED_PAGE.replace("const MODE = 'scrub', HOOK = true;",
                                                         f"const MODE = '{mode}', HOOK = {str(hook).lower()};"))
    shutil.copy(FIX / "gl.js", root / "gl.js")
    return root


def _faded_lines(r: sc.SiteReport) -> list[str]:
    return [n for n in r.noticed() if "is faded or missing in its card" in n]


@pytest.mark.browser
def test_card_text_tied_to_the_scroll_is_named_with_its_stretch_between_the_steps(tmp_path):
    """Run 6's fault: the card is up from 55 % and its lines follow the scroll to 90 %. The three photographed steps (0,
    50, 100 %) see the card hidden, then whole; the positions read between them find the stretch (62 % and 75 %), and
    the text pass, at every sixteenth of the scroll, gives its ends (56 % and 81 %), at both sizes."""
    r = sc.check_site(str(_faded_site(tmp_path, "scrub")), out_dir=tmp_path / "out", steps=3,
                      sizes=("desktop", "phone"), variants=())
    found = _faded_lines(r)
    assert len(found) == 2, (found, r.noticed())
    desk, phone = found
    assert desk.startswith("Desktop: the text of chapter 'press' is faded or missing in its card from 56% to 81% of "
                           "the scroll (at 56%: "), desk
    assert phone.startswith("Phone: the text of chapter 'press'"), phone
    assert desk.endswith(sc.FADED_SEEN + sc.FADED_FIX) and phone.endswith(sc.FADED_SEEN), found
    assert not r.broken()
    d = r.visits["desktop"]
    assert all(s.faded == [] for s in d.steps), [s.faded for s in d.steps]  # read, and whole or hidden there
    hit = {round(s.share, 3): s.faded for s in d.between if s.faded}
    assert set(hit) == {0.625, 0.75}, hit
    assert hit[0.625][0]["faded"] == hit[0.625][0]["total"] > sc.FADED_CHARS and hit[0.625][0]["low"] <= 0.01, hit
    assert {round(s.share, 4) for s in d.text_reads if s.faded} == {0.5625, 0.6875, 0.8125}, d.text_reads
    assert len(d.text_reads) == 8 and "The chapter text alone read at 8 more positions" in r.text()
    record = json.loads((tmp_path / "out" / "report.json").read_text())
    assert [s["faded"] for s in record["visits"]["desktop"]["between"] if s["faded"]][0][0]["group"] == "press"
    assert len(record["visits"]["desktop"]["text_reads"]) == 8


@pytest.mark.browser
def test_card_text_tied_to_the_scroll_at_a_step_is_named_on_a_page_without_the_hook(tmp_path):
    """Without window.__site.info() no position between the steps is read; the faded card at the step at 50 % is."""
    r = run(_faded_site(tmp_path, "scrub", hook=False), tmp_path)
    assert r.visits["desktop"].between_planned == 0
    found = _faded_lines(r)
    assert len(found) == 1 and found[0].startswith(
        "Desktop: the text of chapter 'press' is faded or missing in its card at step 2 of 3 (50%) (at 50%: "), found


@pytest.mark.browser
@pytest.mark.parametrize("mode", ["tween", "css", "instant", "dim"])
def test_card_text_brought_in_on_time_or_dim_by_design_is_not_named(tmp_path, mode):
    """The false-positive guard. A timed entrance played when the card comes up (a JS tween, a CSS transition) is still
    playing when a position is first read; the read waits for the page to come to rest and never reports it. Text at
    0.6 wherever its card is up is dim by design. Everywhere the card is down (opacity 0, before 55 %) its lines are at 0
    with it: a card that is not up is no fault."""
    r = sc.check_site(str(_faded_site(tmp_path, mode)), out_dir=tmp_path / "out", steps=3, sizes=("desktop",),
                      variants=())
    d = r.visits["desktop"]
    at = sc._text_positions(d)
    assert d.between and d.text_reads and all(s.faded is not None for s in at), [(s.share, s.faded) for s in at]
    assert not _faded_lines(r) and all(s.faded == [] for s in at), r.noticed()


@pytest.mark.browser
def test_without_the_wait_for_rest_the_timed_entrance_would_be_caught_mid_way(tmp_path):
    """What the guard above rests on: the card is shown whole (the tween played out), left, and come back to; read at
    once, the probe sees the tween part way and waits for it to end, and a read that did not wait would report it."""
    import asyncio

    from playwright.async_api import async_playwright

    from antigravity3d.adapters.engines.web_three import WebThreeValidator, _launch_args

    root = _faded_site(tmp_path, "tween")
    careless = "if (restless(items)) {"
    assert careless in sc._probe_script(False)

    async def go(script: str) -> dict:
        srv = sc._SiteServer(root)
        try:
            async with async_playwright() as pw:
                b = await pw.chromium.launch(executable_path=WebThreeValidator().binary(), args=list(_launch_args()))
                page = await b.new_page(viewport={"width": 1440, "height": 900})
                await page.add_init_script(script)
                await page.goto(srv.url)
                await page.wait_for_function("window.__agySite && document.documentElement.scrollHeight > innerHeight")
                go_to = "async (t) => { const m = window.__agySite.geometry().max; window.__agySite.scrollTo(m * t); }"
                await page.evaluate(go_to, 1.0)
                await page.wait_for_timeout(2000)
                await page.evaluate("window.__agySite.readText()")
                await page.evaluate(go_to, 0.4)
                await page.evaluate("window.__agySite.readText()")
                await page.evaluate(go_to, 0.75)
                got = await page.evaluate("window.__agySite.readText()")
                got["report"] = await page.evaluate("window.__agySite.fadedReport()")
                await b.close()
                return got
        finally:
            srv.close()

    waited = asyncio.run(go(sc._probe_script(False)))
    assert waited["settled"] and waited["waited_ms"] >= 300, waited
    assert all(r["groups"] == [] for r in waited["report"]["reads"]), waited
    hasty = asyncio.run(go(sc._probe_script(False).replace(careless, "if (false) {")))
    last = hasty["report"]["reads"][-1]["groups"]
    assert hasty["waited_ms"] < 100 and last and last[0]["group"] == "press" and sc._faded_counts(last[0]), hasty


def test_faded_text_is_counted_per_chapter_merged_into_stretches_and_said_once_per_answer(tmp_path):
    """The aggregation and the wording, without a browser. A position counts where FADED_CHARS or more of a chapter's
    characters are faded and they are a quarter of its text in the window; neighbouring positions read form one
    stretch; a position not read does not end one; the cause and the fix are said once per answer."""
    rep = sc.SiteReport("site", tmp_path, steps=3)

    def g(name: str, faded: int, total: int = 200, low: float = 0.01) -> dict:
        return {"kind": "chapter", "group": name, "faded": faded, "whole": total - faded, "total": total, "low": low}

    def visit(name: str) -> sc.Visit:
        v = sc.Visit(name, loaded=True, load_s=1.0)
        v.steps = [sc.Step(i, i / 2, 0, faded=[]) for i in range(3)]
        rows = {0.125: [g("intro", 19)],                     # under FADED_CHARS
                0.25: [g("intro", 40, total=400)],           # under a quarter of the text in the window
                0.625: [g("start", 150, low=0.05)], 0.6875: None,   # not read: the stretch goes on
                0.75: [g("start", 180), g("flood", 30, total=100, low=0.4)], 0.875: [g("start", 60)]}
        v.between = [sc.Step(-1, s, 0, between=True, faded=f) for s, f in rows.items()]
        return v

    rep.visits = {"desktop": visit("desktop"), "phone": visit("phone")}
    lines = [n for n in rep.noticed() if "faded or missing" in n]
    assert lines == [
        "Desktop: the text of chapter 'start' is faded or missing in its card from 62% to 88% of the scroll (at 75%: "
        "180 of its 200 characters there faded or missing, the faintest at opacity 0.01, the card up). A visitor who "
        "stops there reads part of a card. Text tied to the scroll position does this; bring it in on time when the "
        "card comes up (the skill's libraries.md, the GSAP section).",
        "Desktop: the text of chapter 'flood' is faded or missing in its card at 75% of the scroll (at 75%: 30 of its "
        "100 characters there faded or missing, the faintest at opacity 0.40, the card up). A visitor who stops there "
        "reads part of a card.",
        "Phone: the text of chapter 'start' is faded or missing in its card from 62% to 88% of the scroll (at 75%: "
        "180 of its 200 characters there faded or missing, the faintest at opacity 0.01, the card up). A visitor who "
        "stops there reads part of a card.",
        "Phone: the text of chapter 'flood' is faded or missing in its card at 75% of the scroll (at 75%: 30 of its "
        "100 characters there faded or missing, the faintest at opacity 0.40, the card up). A visitor who stops there "
        "reads part of a card."], lines
    # a position read with nothing faded between two that have it splits the stretch
    rep.visits["desktop"].between[3].faded = []
    assert "from 62% to 62%" not in rep.noticed()[0] and rep.noticed()[0].startswith(
        "Desktop: the text of chapter 'start' is faded or missing in its card at 62% and from 75% to 88% of the scroll")
    # at the photographed steps only, the steps are named; the reduced-motion and no-WebGL visits are never read
    rep.visits = {"desktop": sc.Visit("desktop", loaded=True, steps=[sc.Step(0, 0.0, 0, faded=[]), sc.Step(2, 1.0, 0, faded=[]),
                                                                      sc.Step(1, 0.5, 0, faded=[g("x", 90)])]),
                  "reduced": sc.Visit("reduced", steps=[sc.Step(0, 0.5, 0, faded=[g("x", 90)])])}
    assert [n for n in rep.noticed() if "faded" in n] == [
        "Desktop: the text of chapter 'x' is faded or missing in its card at step 2 of 3 (50%) (at 50%: 90 of its 200 "
        "characters there faded or missing, the faintest at opacity 0.01, the card up). A visitor who stops there "
        "reads part of a card. Text tied to the scroll position does this; bring it in on time when the card comes "
        "up (the skill's libraries.md, the GSAP section)."]
    assert not rep.broken()
    # what the page gives back is checked again
    assert sc._faded_group({"kind": "chapter", "group": "a", "faded": 5, "whole": 1, "total": 9, "low": 0.2}) == {
        "kind": "chapter", "group": "a", "faded": 5, "whole": 1, "total": 9, "low": 0.2}
    for bad in ({"kind": "x"}, {"kind": "page", "faded": "9", "whole": 0, "total": 0, "low": 0},
                {"kind": "page", "faded": 1, "whole": 0, "total": 1, "low": 7}, None):
        assert sc._faded_group(bad) is None
    # the text pass reads where nothing has been read, coarse to fine, each level in the order of the scroll: at 9
    # steps whose 24 positions between were all read, the 32 sixty-fourths left
    done = [i / 8 for i in range(9)] + [x for lv in sc.between_levels(9) for x in lv]
    levels = sc.text_levels(9, done)
    assert [len(lv) for lv in levels] == [32] and levels[0] == sorted(levels[0]) and not set(levels[0]) & set(done)
    assert sc.text_levels(3, [0.0, 0.5, 1.0]) == [[0.25, 0.75], [0.125, 0.375, 0.625, 0.875],
                                                  [k / 16 for k in range(1, 16, 2)]]


# --------------------------------------------------------------------------- the first wheel notch

def _png(a: np.ndarray) -> bytes:
    buf = io.BytesIO()
    Image.fromarray(a.astype(np.uint8)).save(buf, "PNG")
    return buf.getvalue()


def _disc(cx: float, cy: float, r: float = 100.0, size: tuple[int, int] = (480, 360), text: bool = False) -> bytes:
    """A light disc on a dark ground, anti-aliased as a renderer draws it (four samples a pixel each way); with
    ``text``, rows of thin strokes that never move, as a page's panel of text stands over its scene."""
    w, h = size
    yy, xx = np.mgrid[0:h * 4, 0:w * 4]
    hit = ((xx + 0.5) / 4 - cx) ** 2 + ((yy + 0.5) / 4 - cy) ** 2 <= r * r
    a = 16 + 200 * hit.reshape(h, 4, w, 4).mean(axis=(1, 3))
    if text:
        a[20:340:6, 20:140:3] = 230
    return _png(np.repeat(a[:, :, None], 3, axis=2))


def test_the_shift_of_a_picture_is_about_the_pixels_it_moved_and_a_shimmer_is_under_one():
    """What the first-notch finding rests on. Runs 4 and 5 moved their pictures by a fraction of a pixel on the first
    wheel notch: every edge shimmered and nothing travelled. The reading must tell that from a picture that moved."""
    still = _disc(240, 180)
    assert sc.picture_shift(still, still) == 0.0
    for d in (1, 2, 4, 8):                                               # about d, a little under, any direction
        for to in ((240 + d, 180), (240, 180 - d), (240 + d * 0.7071, 180 + d * 0.7071)):
            got = sc.picture_shift(still, _disc(*to))
            assert d - 0.5 <= got <= d, (d, to, got)
    for part in (0.1, 0.25, 0.4):                                        # under half a pixel: a shimmer, at any contrast
        assert sc.picture_shift(still, _disc(240 + part, 180)) < 0.1, part
    # text that stays put adds edges and no change: the same 4 px read as less, which is why the canvas is read alone
    assert sc.picture_shift(_disc(240, 180, text=True), _disc(244, 180, text=True)) < 0.5 * sc.picture_shift(still, _disc(244, 180))
    assert sc.picture_shift(still, _disc(240, 180, size=(400, 300))) is None   # two sizes
    blank = _png(np.full((90, 120, 3), 20))
    assert sc.picture_shift(blank, blank) is None                       # nothing to follow


def test_the_first_notch_is_a_finding_only_where_neither_the_picture_nor_the_text_moved(tmp_path):
    rep = _report(tmp_path)
    d = rep.visits["desktop"]

    def said(notch: dict | None) -> tuple[list[str], list[str]]:
        d.first_notch = notch
        return ([n for n in rep.noticed() if "first scroll" in n], [m for m in rep.text().splitlines() if "first wheel notch" in m])

    assert said(None) == ([], [])                                                              # not tried
    found, measure = said({"px": 120, "motion": "still", "window": 0.14, "canvas": 0.32, "text": 0.0})  # run 4's site
    assert len(found) == 1 and "moves the picture by about 0.3 px and none of the text" in found[0], found
    assert "shots.js, OPENING" in found[0] and measure == ["- The first wheel notch (120 px from the top of the page) moves the picture by about 0.3 px."]
    found, measure = said({"px": 120, "motion": "still", "window": 3.97, "canvas": 8.83, "text": 0.0})  # run 5 with the opening
    assert found == [] and "by about 8.8 px." in measure[0]
    found, measure = said({"px": 120, "motion": "still", "window": 0.4, "canvas": 0.0, "text": 0.4})  # the text scrolls
    assert found == [] and measure[0].endswith("moves the picture by about 0.4 px and 40% of the text in view.")
    found, measure = said({"px": 120, "motion": "ambient"})                                    # it moves by itself
    assert found == [] and "was not measured: the top of the page keeps changing by itself" in measure[0]
    assert rep.to_dict()["visits"]["desktop"]["first_notch"] == {"px": 120, "motion": "ambient"}


def _notch(tmp_path: Path, mode: str) -> sc.SiteReport:
    root = site(tmp_path / mode, "first_notch")
    page = root / "index.html"
    page.write_text(page.read_text().replace("const MODE = 'answers';", f"const MODE = '{mode}';"))
    return sc.check_site(str(root), out_dir=tmp_path / mode / "out", steps=3, sizes=("desktop",), variants=())


@pytest.mark.browser
def test_a_page_whose_first_wheel_notch_moves_nothing_is_told_and_one_that_answers_is_not(tmp_path):
    """A quad that slides with the scroll under a panel of text that stays put: from the first pixel ('answers'), or
    easing in from rest, as the first hold of the skill's starter did ('rest'). The 3D canvas is read alone, so the
    panel's edges do not hide a picture that moved."""
    got = {mode: _notch(tmp_path, mode) for mode in ("answers", "rest")}
    notch = {mode: r.visits["desktop"].first_notch for mode, r in got.items()}
    assert notch["answers"]["motion"] == notch["rest"]["motion"] == "still", notch
    assert notch["answers"]["canvas"] >= 5 and notch["answers"]["canvas"] > notch["answers"]["window"], notch
    assert notch["rest"]["canvas"] < sc.NOTCH_MIN_PX and notch["rest"].get("text", 0) == 0, notch
    assert not [n for n in got["answers"].noticed() if "first scroll" in n], got["answers"].noticed()
    (line,) = [n for n in got["rest"].noticed() if "first scroll" in n]
    assert line.startswith("Desktop: the first scroll gets no answer. One wheel notch (120 px)"), line
    for r in got.values():  # the notch is read after the first step and the other steps are photographed as before
        assert [s.index for s in r.visits["desktop"].steps] == [0, 1, 2] and "nothing broken" in r.text().splitlines()[0], r.text()


@pytest.mark.browser
def test_text_that_scrolls_with_the_page_answers_the_first_notch_and_a_restless_page_is_not_read(tmp_path):
    """'html': the scene stands still and a block of text in the normal flow moves 120 px with the notch, which a count
    of changed pixels undersells (thin glyphs) and the page's own layout says exactly. 'restless': the top of the page
    changes by itself all the time, so what the notch changed cannot be told from it and nothing is said."""
    html = _notch(tmp_path, "html")
    n = html.visits["desktop"].first_notch
    assert n["motion"] == "still" and n["canvas"] < sc.NOTCH_MIN_PX and n["text"] >= sc.NOTCH_TEXT_MOVED, n
    assert not [x for x in html.noticed() if "first scroll" in x], html.noticed()
    assert "of the text in view." in html.text(), html.text()
    restless = _notch(tmp_path, "restless")  # whether or not two of its frames happened to match when it "settled"
    assert restless.visits["desktop"].first_notch in ({"px": 120, "motion": "ambient"}, {"px": 120, "motion": "moving"})
    assert not [x for x in restless.noticed() if "first scroll" in x], restless.noticed()
    assert "was not measured: the top of the page keeps changing by itself" in restless.text(), restless.text()


def test_reduce_motion_is_said_to_glide_by_how_long_the_picture_went_on_changing_not_by_the_wait_for_its_frame(tmp_path):
    """Run 6's page rests in its first frame under reduce motion (measured alone: no frame differs from the one before).
    The check, drawing four visits at once in software, waited 9.5 s for that frame and reported the wait as the
    page's motion: "after a scroll the picture still takes 9.5 s to come to rest (without the setting 2.2 s)"."""
    rep = _report(tmp_path)
    r, d = rep.visits["reduced"], rep.visits["desktop"]
    r.probe, r.idle = {"reducedMotionQueried": True, "reducedMotionCss": True}, {"changed": False}
    r.frame = str(tmp_path / "reduced.jpg")
    d.steps[4].settle_s, d.steps[4].changing_s = 2.2, 1.1
    r.steps = [sc.Step(0, 0.5, 400, settle_s=9.5, changing_s=0.0)]      # a long wait, then one frame that stays
    line, handled = rep.reduced_line()
    assert handled and "changing" not in line and "9.5" not in line, line
    r.steps = [sc.Step(0, 0.5, 400, settle_s=2.0, changing_s=1.4)]      # smooth scrolling left on: it glides
    line, handled = rep.reduced_line()
    assert "still goes on changing for 1.4 s once it has drawn at the new place (without the setting 1.1 s)" in line, line



# --------------------------------------------------------------------------- a film (window.__story)
#
# A small film made to the story-film contract (CONTRACT.md of round 9: the HTML holds the story, window.__story steps
# it): three scenes and five beats, a WebGL picture that draws a different block per beat, moved by the beat's progress
# p and coloured by ambient time t, its captions the beats' own <p> in the HTML, a headline over the picture
# (data-place="over") and a speaker's note (<aside data-notes>, never a line). FAULT puts one fault in it:
#   'same'    the second beat of 'tower' draws what its first does;
#   'empty'   the first beat of 'tower' draws nothing but the background;
#   'noline'  the first beat of 'sea' has no <p> (only its note); 'silent' the same, marked data-silent;
#   'hidden'  the first beat of 'sea' has its line in the HTML and in info().lines, with display: none on it;
#   'hang'    go('tower', 1) never resolves;
#   'still'   scene 'sea' ignores p and t: nothing moves while its beats play;
#   'overflow' the first beat of 'sea' holds two lines too long for the caption area, which scrolls;
#   'nokey'   no key listener; 'nohash' the hash is not read;
#   'foreign' info().lines of the first beat says a line the HTML does not hold;
#   'members' the hook has no play() and no setAuto().
_FILM_PAGE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lamp</title>
<style>html,body{margin:0;background:#0d1014;color:#eee;font:18px sans-serif}
.film-on body{overflow:hidden}
.film-on #picture{position:fixed;left:0;top:0;right:0;bottom:120px}
#stage{width:100%;height:100%;display:block}
.film-on #story{position:fixed;left:0;right:0;bottom:0;height:120px;overflow:auto;padding:0 1rem;box-sizing:border-box}
.film-on #story section{display:none}.film-on #story section.on{display:block}
.film-on [data-beat]{display:none}.film-on [data-beat].on{display:block}
.film-on [data-beat][data-place=over].on{position:fixed;left:5%;bottom:200px;font-size:36px}
.film-on aside[data-notes]{display:none}
aside[data-notes]{font-size:12px;opacity:0.7}
h2{font-size:14px;margin:0.4rem 0}p{margin:0.3rem 0}</style></head>
<body><header class="strip"><span class="mark">LAMP</span></header>
<main class="picture" id="picture"><canvas id="stage" aria-hidden="true"></canvas></main>
<article id="story">
<section data-scene="dawn"><h2>Before light</h2>
<div data-beat><p>Before light, the sea is one grey.</p></div></section>
<section data-scene="tower"><h2>The tower</h2>
<div data-beat><p>The tower stands where the land gives out.</p><p>Its lamp is cold.</p></div>
<div data-beat data-place="over"><p>Then it turns.</p></div></section>
<section data-scene="sea"><h2>The answer</h2>
<div data-beat><p>A boat answers from the dark.</p><aside data-notes>Pause here; let the beam pass twice.</aside></div>
<div data-beat><p>Morning finds it ashore.</p></div></section>
</article>
<script type="module">
const FAULT = 'none';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('stage');
const gl = canvas.getContext('webgl2');
const sections = [...document.querySelectorAll('section[data-scene]')];
const scenes = sections.map((s) => ({ id: s.dataset.scene, title: s.querySelector('h2').textContent,
                                      beats: s.querySelectorAll('[data-beat]').length }));
const el = (si, b) => sections[si].querySelectorAll('[data-beat]')[b];
const lines = (si, b) => [...el(si, b).querySelectorAll('p')].map((p) => p.textContent);
const S = { si: 0, b: 0, p: 1, t0: performance.now(), tHeld: 0, playing: false };
let draw = () => {};
if (gl) {
  document.documentElement.classList.add('film-on');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, '#version 300 es\\nin vec2 q; void main(){ gl_Position = vec4(q, 0.0, 1.0); }'));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, '#version 300 es\\nprecision mediump float; uniform vec3 col; out vec4 o; void main(){ o = vec4(col, 1.0); }'));
  gl.linkProgram(prog); gl.useProgram(prog);
  const col = gl.getUniformLocation(prog, 'col');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; gl.viewport(0, 0, canvas.width, canvas.height);
  draw = (si, b, p, t) => {
    gl.clearColor(0.05, 0.06, 0.08, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const id = scenes[si].id;
    if (FAULT === 'empty' && id === 'tower' && b === 0) return;
    if (FAULT === 'same' && id === 'tower') b = 0;
    if (FAULT === 'still' && id === 'sea') { p = 1; t = 0; }
    const x = -0.8 + 0.25 * si + 0.3 * b + 0.3 * (1 - p), y = -0.5 + 0.3 * b, w = 0.5 + 0.1 * si, h = 0.6;
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([x, y, x + w, y, x + w, y + h, x, y, x + w, y + h, x, y + h]), gl.STATIC_DRAW);
    const k = 0.6 + 0.3 * Math.sin(t);
    gl.uniform3f(col, k * [0.9, 0.3, 0.4][si], k * [0.6, 0.8, 0.5][si], k * [0.3, 0.5, 0.9][si]);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };
}
const now = () => (reduced ? S.tHeld : S.tHeld + (performance.now() - S.t0) / 1000);
const show = (si, b) => {
  S.si = si; S.b = b;
  sections.forEach((s, i) => s.classList.toggle('on', i === si));
  document.querySelectorAll('[data-beat]').forEach((e) => e.classList.remove('on'));
  el(si, b).classList.add('on');
  history.replaceState(null, '', '#' + scenes[si].id + '-' + (b + 1));
};
const info = () => ({ scene: scenes[S.si].id, beat: S.b, beats: scenes[S.si].beats, title: scenes[S.si].title,
  lines: FAULT === 'foreign' && S.si === 0 ? ['Before light, the sea is one gray.'] : lines(S.si, S.b),
  playing: S.playing, cut: null, auto: false, place: el(S.si, S.b).dataset.place || 'under',
  notes: (el(S.si, S.b).querySelector('aside[data-notes]') || { textContent: '' }).textContent });
const find = (id, b) => {
  const si = scenes.findIndex((s) => s.id === id);
  if (si < 0 || !(b >= 0 && b < scenes[si].beats)) throw new Error('no beat ' + id + ' ' + b);
  return si;
};
let playId = 0;
const play = (si, b) => new Promise((done) => {
  show(si, b); const id = ++playId; S.playing = true;
  if (reduced) { S.p = 1; S.playing = false; draw(si, b, 1, now()); done(info()); return; }
  S.p = 0; const t0 = performance.now();
  const step = () => { if (id !== playId) return; S.p = Math.min(1, (performance.now() - t0) / 600);
    if (S.p < 1) requestAnimationFrame(step); else { S.playing = false; done(info()); } };
  step();
});
const order = scenes.flatMap((s, si) => [...Array(s.beats).keys()].map((b) => [si, b]));
const at = () => order.findIndex(([si, b]) => si === S.si && b === S.b);
const loop = () => { draw(S.si, S.b, S.p, now()); requestAnimationFrame(loop); };
let readyDone;
window.__story = {
  ready: new Promise((r) => { readyDone = r; }),
  mode: gl ? 'webgl' : 'no-webgl', why: gl ? undefined : 'WebGL 2 is not available in this browser',
  title: 'Lamp', treatment: 'grade', scenes,
  go(id, b, { settle = true } = {}) {
    try {
      const si = find(id, b);
      if (FAULT === 'hang' && id === 'tower' && b === 1) return new Promise(() => {});
      playId++; show(si, b); S.p = 1; S.playing = false; S.tHeld = 0; S.t0 = performance.now();
      draw(si, b, 1, 0);
      return Promise.resolve(info());
    } catch (e) { return Promise.reject(e); }
  },
  play(id, b) { try { return play(find(id, b), b); } catch (e) { return Promise.reject(e); } },
  at(id, b, p, t) {
    try { const si = find(id, b); playId++; show(si, b); S.p = p; S.tHeld = t; S.t0 = performance.now(); draw(si, b, p, t);
          return Promise.resolve(info()); } catch (e) { return Promise.reject(e); }
  },
  advance() { const i = at(); if (i < order.length - 1) return play(...order[i + 1]); return Promise.resolve(info()); },
  back() { const i = at(); if (i > 0) { show(...order[i - 1]); S.p = 1; } return Promise.resolve(info()); },
  setAuto() { return Promise.resolve(info()); },
  info,
};
if (FAULT === 'members') { delete window.__story.play; delete window.__story.setAuto; }
if (FAULT !== 'nokey') addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') window.__story.advance(); });
const fromHash = () => {
  const m = /^#(.+)-(\\d+)$/.exec(location.hash);
  if (!m) return false;
  try { const si = find(m[1], Number(m[2]) - 1); show(si, Number(m[2]) - 1); S.p = 1; return true; } catch (e) { return false; }
};
if (!(FAULT !== 'nohash' && fromHash())) show(0, 0);
if (gl) {
  for (const [si, b] of order) draw(si, b, 1, 0);  // the warm-up: every beat drawn once
  requestAnimationFrame(loop);
  setTimeout(() => readyDone(), 200);
} else readyDone();
</script></body></html>
"""


def _film(tmp_path: Path, fault: str = "none") -> Path:
    root = tmp_path / f"film-{fault}"
    root.mkdir(parents=True)
    page = _FILM_PAGE.replace("const FAULT = 'none';", f"const FAULT = '{fault}';")
    beat = '<div data-beat><p>A boat answers from the dark.</p><aside data-notes>'
    if fault in ("noline", "silent"):
        page = page.replace(beat, f"<div data-beat{' data-silent' if fault == 'silent' else ''}><aside data-notes>")
    if fault == "hidden":
        page = page.replace(beat, beat.replace("<p>", '<p style="display:none">'))
    if fault == "overflow":
        long = ("The boat came in under oars through the last of the dark, and the man in it kept his eyes on the light "
                "the whole way {}.")
        page = page.replace("<div data-beat><p>A boat answers from the dark.</p>",
                            f"<div data-beat style=\"font-size:36px\"><p>{long.format('in')}</p><p>{long.format('home')}</p>")
    (root / "index.html").write_text(page)
    return root


def _film_check(tmp_path: Path, fault: str = "none", **kw) -> sc.SiteReport:
    kw.setdefault("sizes", ("desktop",))
    kw.setdefault("variants", ())
    return sc.check_site(str(_film(tmp_path, fault)), out_dir=tmp_path / "out", **kw)


@pytest.mark.browser
def test_a_well_made_film_is_checked_beat_by_beat_and_nothing_is_wrong(tmp_path):
    t0 = time.monotonic()
    r = _film_check(tmp_path, sizes=("desktop", "phone"), variants=("reduced", "nowebgl"))
    wall = time.monotonic() - t0
    text = r.text()
    print(f"\nwall {wall:.1f} s\n{text}")
    assert text.startswith("STORY CHECKED in ") and "SITE CHECKED" not in text, text
    assert r.broken() == [] and r.noticed() == [], text
    assert ": nothing broken, 0 things a viewer would notice." in text.splitlines()[0]
    for name in ("desktop", "phone"):
        v = r.visits[name]
        assert [(b.scene, b.beat) for b in v.beats] == [("dawn", 0), ("tower", 0), ("tower", 1), ("sea", 0), ("sea", 1)]
        assert all(b.frame and b.canvas_frame and b.content > 0.02 for b in v.beats), [(b.scene, b.content) for b in v.beats]
        assert all(b.change is None if b.first else b.change > 0.01 for b in v.beats)
        assert v.beats[2].html["over"] and v.beats[2].html["shown"] and not v.beats[2].html["outside"]
        assert v.beats[3].lines == ["A boat answers from the dark."]          # the note is no line
        sheet = Image.open(r.sheets[name])
        thumb, cols = (480, 3) if name == "desktop" else (200, 5)
        assert sheet.size[0] == cols * (thumb + 6) + 6                          # one tile per beat
    assert sorted(p.name for p in (tmp_path / "out" / "stills").glob("*.webp")) == ["dawn.webp", "sea.webp", "tower.webp"]
    assert "stills for the page without WebGL, one per scene at its last beat" in text
    d = r.visits["desktop"]
    assert [m["scene"] for m in d.film["moves"]] == ["dawn", "tower", "sea"]
    assert all(m["p"] > 0.01 and m["t"] > 0.01 for m in d.film["moves"]), d.film["moves"]
    assert d.film["key"] == {"from": "#dawn-1", "want": "#tower-1", "got": "#tower-1", "why": ""}
    assert d.film["hash"]["got"] == d.film["hash"]["want"] == "#tower-2"
    assert r.film["ready"]["state"] == "resolved" and 0 < r.film["ready"]["s"] < 30
    # the heaviest frame has 2 draw calls: go() draws its block in its own task, the page's loop once more that frame
    for part in ("- Story: 'Lamp', treatment 'grade', 3 scenes and 5 beats; ready ", "- Desktop 1440x900: 5 of 5 beats "
                 "photographed", "- Phone 390x844: 5 of 5 beats photographed", "per beat: dawn ", "- Motion while a beat "
                 "plays (desktop, at each scene's last beat; ", "- The right arrow key goes from #dawn-1 to #tower-1.",
                 "- Opened at #tower-2, the story shows",
                 "- Downloaded (desktop, all beats): ", "- Scene (desktop, the heaviest beat): 2 draw calls and 4 "
                 "triangles in one frame", "- With reduce motion set the page asks matchMedia; beat #tower-2, reached "
                 "with advance(), is shown finished at once", "- Without WebGL: no errors; window.__story.mode is "
                 "'no-webgl'", "5 of the 5 beats with lines show them as text", "- desktop contact sheet, one tile per "
                 "beat: "):
        assert part in text, (part, text)
    # a deck is the common story, so the answer speaks of a story (the folders named under Pictures are the test's)
    assert not re.search(r"\b[Ff]ilms?\b", text.split("\nPictures:")[0]), text
    # the film's captions lie under its picture; its one headline over it (36 px, light on the dark ground) is read
    for name in ("desktop", "phone"):
        over = [(b.scene, b.beat, [w["text"] for w in b.words]) for b in r.visits[name].beats if b.words]
        assert over == [("tower", 1, ["Then it turns."])], over
        (w,) = r.visits[name].beats[2].words
        assert w["px"] == 36 and w["need"] == 3 and w["ratio"] > 12 and w["light"] and w["own"], w
    assert ("- Words over the picture, their contrast with what is drawn behind them (WCAG's ratio; 3 for type of 24 px "
            "and up or bold of 19 px and up, 4.5 for smaller type): desktop 1 line, the nearest to its bar 'Then it "
            "turns.' at ") in text and "Beats that change only the words" not in text
    record = json.loads((tmp_path / "out" / "report.json").read_text())
    assert len(record["visits"]["desktop"]["beats"]) == 5 and record["film"]["total"] == 5


_FILM_FAULTS = {
    # fault: (broken or noticed, the start of the one line the answer gives for it)
    # the film says nothing of a layout: its words are captions, and a beat that changes only its caption is a fault
    "same": (False, "Desktop: beat #tower-2 shows the same picture as #tower-1 before it (0% of the picture differs) and "
                    "only its caption changes: under a caption a beat must change something the viewer can see"),
    "empty": (True, "Desktop: the picture shows nothing at #tower-1: under 1% of it differs from its commonest colour"),
    "noline": (True, "Beat #sea-1 has no line: info().lines is empty there and its <div data-beat> is not marked "
                     "data-silent."),
    # the line is in the HTML and in info().lines; the page does not display it (the same beat without a line and
    # marked silent is not named: test_a_beat_marked_silent_needs_no_line)
    "hidden": (False, "Desktop: the words of beat #sea-1 are in the page and are not shown there: none of its lines is "
                      "drawn (display: none, visibility: hidden or a box without size). The viewer gets the picture "
                      "without its words. Show a beat's lines while it is the current beat, or mark its <div data-beat> "
                      "data-silent where it is meant to have none. Look at desktop_b03.jpg."),
    "hang": (True, "window.__story.go('tower', 1, { settle: true }) did not answer within 8 s (desktop): beat #tower-2 "
                   "was not photographed."),
    "still": (False, "Scene 'sea' stands still: at its last beat (#sea-2) the picture at progress 0.3 and at 1 is the "
                     "same"),
    "overflow": (False, "Desktop: the caption of beat #sea-1 does not fit: article#story scrolls"),
    "nokey": (False, "The right arrow key does not advance: pressed at #dawn-1, the story stayed there (the next beat is "
                     "#tower-1)."),
    "nohash": (False, "The hash does not open its beat: opened at #tower-2, the story showed #dawn-1 once ready."),
    "foreign": (True, "Beat #dawn-1 shows a line the page's HTML does not hold: 'Before light, the sea is one gray.'"),
    "members": (True, "window.__story lacks play and setAuto: the check steps the story through that hook"),
}


@pytest.mark.browser
@pytest.mark.parametrize("fault", list(_FILM_FAULTS))
def test_one_fault_in_a_film_is_named_and_nothing_else(tmp_path, fault):
    r = _film_check(tmp_path, fault)
    broken_, words = _FILM_FAULTS[fault]
    found, other = (r.broken(), r.noticed()) if broken_ else (r.noticed(), r.broken())
    assert len(found) == 1 and found[0].startswith(words) and other == [], r.text()
    if fault == "hang":  # the check went on past the beat that hung
        assert [(b.scene, b.beat) for b in r.visits["desktop"].beats if b.frame] == [
            ("dawn", 0), ("tower", 0), ("sea", 0), ("sea", 1)]
        assert "not made: 'tower' (its last beat did not answer)" in r.text()
        assert "- Desktop 1440x900: 4 of 5 beats photographed" in r.text() and not r.unfinished


@pytest.mark.browser
def test_a_beat_marked_silent_needs_no_line(tmp_path):
    """... and shows none: a silent beat is neither a beat without a line nor one whose words are not shown."""
    r = _film_check(tmp_path, "silent")
    assert r.broken() == [] and r.noticed() == [], r.text()
    silent = r.visits["desktop"].beats[3]
    assert silent.html["silent"] and not silent.html["shown"] and not silent.lines and not sc.words_unseen(silent)


@pytest.mark.browser
def test_a_scroll_page_is_still_checked_as_a_site(tmp_path):
    """The film mode starts only where the page has window.__story: a scroll page's answer is the site's, and its
    record has no film in it."""
    r = run(site(tmp_path, "careful"), tmp_path, steps=2)
    assert r.text().startswith("SITE CHECKED in ") and not r.film and r.visits["desktop"].film is None
    record = json.loads((tmp_path / "out" / "report.json").read_text())
    assert "film" not in record and "beats" not in record["visits"]["desktop"]


def _film_report(tmp_path: Path) -> sc.SiteReport:
    """A film's record made by hand (no browser): two sizes, five beats, the hook as the probe reads it."""
    rep = sc.SiteReport("film", tmp_path, seconds=20.0)
    scenes = [{"id": "dawn", "title": "", "beats": 1}, {"id": "tower", "title": "", "beats": 2},
              {"id": "sea", "title": "", "beats": 2}]
    rep.film = {"missing": [], "scenes": scenes, "total": 5, "mode": "webgl", "title": "Lamp", "treatment": "grade",
                "ready": {"state": "resolved", "s": 1.2, "why": ""}, "size": "desktop"}
    for name in ("desktop", "phone"):
        v = sc.Visit(name, loaded=True, load_s=1.0, probe={"contexts": 1})
        v.film = {"hook": rep.film, "planned": 5, "total": 5, "beats_s": 3.0, "calls": [],
                  "moves": [{"scene": s["id"], "beat": f"#{s['id']}-{s['beats']}", "p": 0.1, "t": 0.05} for s in scenes]}
        for i, (s, k) in enumerate(sc.film_order(scenes)):
            v.beats.append(sc.Beat(s, k, i, first=k == 0, last=(s, k) in {("dawn", 0), ("tower", 1), ("sea", 1)},
                                   frame=str(tmp_path / f"{name}_b{i:02d}.jpg"), content=0.3,
                                   change=None if k == 0 else 0.2, lines=[f"Line {i}."], info={},
                                   html={"found": True, "silent": False, "shown": True, "boxes": 1, "outside": 0,
                                         "scrolls": None}))
        rep.visits[name] = v
    d = rep.visits["desktop"]
    d.film["key"] = {"from": "#dawn-1", "want": "#tower-1", "got": "#tower-1", "why": ""}
    d.film["hash"] = {"want": "#tower-2", "got": "#tower-2", "why": ""}
    return rep


def test_the_film_findings_and_their_words(tmp_path):
    rep = _film_report(tmp_path)
    assert sc.film_findings(rep) == [] and rep.text().startswith("STORY CHECKED in 20 s: nothing broken, 0 things")
    d, p = rep.visits["desktop"], rep.visits["phone"]
    d.beats[2].change = 0.0002                                     # under FILM_SAME
    p.beats[1].content = 0.004                                     # an empty frame on the phone only
    p.beats[4].content = 0.05                                      # a sixth of the desktop's 30 %: nearly one tone
    for v in (d, p):
        v.beats[3].lines = []                                      # no line, not silent: once, not once per size
        v.beats[0].foreign = ["Not in the HTML."]
        v.beats[4].lines = ["x" * 141]
    d.beats[1].html = {**d.beats[1].html, "outside": 2, "boxes": 3}
    d.film["moves"][2] = {"scene": "sea", "beat": "#sea-2", "p": 0.0, "t": 0.0}
    d.film["key"]["got"] = "#dawn-1"
    d.film["hash"]["got"] = ""
    d.film["hash"]["why"] = "info() gave no scene and beat"
    d.film["calls"].append({"call": "at('tower', 1, 0.3, 1)", "method": "at", "why": "late",
                            "lost": "whether scene 'tower' moves was not read"})
    rep.film["missing"] = ["play", "setAuto"]
    kinds = [(f["kind"], f["broken"]) for f in sc.film_findings(rep)]
    assert kinds == [("missing", True), ("call", True), ("empty", True), ("no_line", True), ("foreign", True),
                     ("same", False), ("still", False), ("caption", False), ("long", False), ("tone", False),
                     ("key", False), ("hash", False)], kinds
    broken, noticed = rep.broken(), rep.noticed()
    assert broken == [
        "window.__story lacks play and setAuto: the check steps the story through that hook (its members are ready, "
        "mode, title, treatment, scenes, go, play, at, advance, back, setAuto, info), and what it cannot call goes "
        "unchecked. Give the hook every member.",
        "window.__story.at('tower', 1, 0.3, 1) did not answer within 8 s (desktop): whether scene 'tower' moves was not "
        "read. A call of the hook resolves with info() once its frame is drawn, and rejects only for a scene or beat "
        "that does not exist.",
        "Phone: the picture shows nothing at #tower-1: under 1% of it differs from its commonest colour (0.40%). A "
        "camera that looks away from its set, or a set with no light on it, does this. Look at phone_b01.jpg.",
        "Beat #sea-1 has no line: info().lines is empty there and its <div data-beat> is not marked data-silent. Give "
        "it a <p> in the HTML, or mark the div data-silent where the beat is meant to be silent.",
        "Beat #dawn-1 shows a line the page's HTML does not hold: 'Not in the HTML.' (info().lines). The story's text "
        "is the HTML, which a browser without WebGL shows and this check compares: put the line in that beat's <div "
        "data-beat>, or show the one that is there."], broken
    assert noticed == [
        "Desktop: beat #tower-2 shows the same picture as #tower-1 before it (0.02% of the picture differs) and only "
        "its caption changes: under a caption a beat must change something the viewer can see in the picture (a camera "
        "move, an object, the light). A beat that only adds words belongs on a slide (a scene whose info().layout is "
        "not 'caption'). Look at desktop_b01.jpg and desktop_b02.jpg.",
        "Scene 'sea' stands still: at its last beat (#sea-2) the picture at progress 0.3 and at 1 is the same, and so "
        "is the picture at ambient time 1 s and 3 s (0% and 0% of it differs). Give each beat one slow camera move or "
        "one event, and the scene a little ambient life (a flicker, rain, a turning light).",
        "Desktop: the caption of beat #tower-1 does not fit: 2 of its 3 line boxes lie outside the window or the box "
        "that holds them. Shorten the line, or give it more room at this size. Look at desktop_b01.jpg.",
        f"Beat #sea-2: a line of 141 characters ('{'x' * 60}...'): over 140 a line is a paragraph, which the viewer "
        "reads instead of looking at the picture. Shorten it or split it over two beats.",
        "Phone: the picture is nearly one tone at #sea-2 (5% of it shows something, against 30% on the desktop): the "
        "framing at this size has lost the subject. Frame it for this shape of picture (kit.fit takes a field of view "
        "for portrait and one for landscape). Look at phone_b04.jpg.",
        "The right arrow key does not advance: pressed at #dawn-1, the story stayed there (the next beat is #tower-1). "
        "Listen for ArrowRight on window and call advance(), as the contract's keys say.",
        "The hash does not open its beat: opened at #tower-2, the story did not say which beat it showed (info() gave "
        "no scene and beat) once ready. Read location.hash once the story is ready, and on hashchange, and go to that "
        "beat."], noticed
    text = rep.text()
    assert text.startswith("STORY CHECKED in 20 s: 5 things broken, 7 things a viewer would notice.")
    heads = [text.splitlines().index(h) for h in ("Broken:", "A viewer would notice:", "Measures:", "Pictures:")]
    assert heads == sorted(heads)


def test_a_beat_that_only_adds_words_is_a_measure_on_a_slide_and_a_finding_under_a_caption(tmp_path):
    rep = _film_report(tmp_path)
    d, p = rep.visits["desktop"], rep.visits["phone"]
    for v in (d, p):
        for b in v.beats[1:3]:
            b.info = {"layout": "statement"}                       # 'tower' is a slide; the others say nothing: captions
        v.beats[2].change = 0.0                                    # #tower-2: the slide gains "Line 2.", its picture holds
    assert [(b.scene, b.beat, what) for b, _, what in sc.same_picture(d)] == [("tower", 1, "words")]
    assert sc.film_findings(rep) == [] and rep.noticed() == []
    text = rep.text()
    assert ("\n- Beats that change only the words (a slide gains a line and its picture holds, which a deck may do): "
            "#tower-2.\n") in text and text.startswith("STORY CHECKED in 20 s: nothing broken, 0 things")
    assert sc.film_flags(d.beats[2], "words") == []                # nothing in red under its tile
    p.beats[2].change = 0.3                                        # the phone's picture changes there
    assert "may do): #tower-2 (desktop only).\n" in rep.text()
    # the same under a caption: only the caption changes, which a film must not do
    d.beats[4].change = 0.0001
    assert [(f["kind"], f["size"], sc._beat_name(f["beat"])) for f in sc.film_findings(rep)] == [("same", "desktop", "#sea-2")]
    assert sc.film_flags(d.beats[4], "caption") == ["same"]
    # ... and the lines of the beat before, shown again, are no new words
    d.beats[4].lines = list(d.beats[3].lines)
    assert [f["kind"] for f in sc.film_findings(rep)] == ["nothing"]
    d.beats[4].change = 0.2
    # a slide's beat without words under a picture that holds changes nothing: a fault in every layout
    for v in (d, p):
        v.beats[2].lines, v.beats[2].change = [], 0.0
        v.beats[2].html = {**v.beats[2].html, "silent": True}
    assert [(f["kind"], f["size"]) for f in sc.film_findings(rep)] == [("nothing", "desktop"), ("nothing", "phone")]
    assert rep.noticed()[0] == (
        "Desktop: beat #tower-2 changes nothing: it shows the same picture as #tower-1 before it (0% of the picture "
        "differs) and no new words. A beat must change something the viewer can see: the picture (a camera move, an "
        "object, the light) or, on a slide, the words. Look at desktop_b01.jpg and desktop_b02.jpg.")
    assert "Beats that change only the words" not in rep.text() and sc.film_flags(d.beats[2], "nothing") == ["no change"]


def _shares(v: sc.Visit, shares: list[float], ground: float = 0.8) -> None:
    """Give a hand-made visit's beats the share of their picture that shows something, and how light its ground is."""
    for b, x in zip(v.beats, shares):
        b.content, b.ground = x, ground


_EMPTY_RULE = ("(what differs from the colour of its ground), and under 10% a frame reads as empty. Bring the camera closer "
               "or build the subject larger, in a colour that stands out from the ground. Room for the words does not "
               "need an empty frame.")


def test_a_decks_frame_with_almost_nothing_in_it_is_named_per_size(tmp_path):
    """The first deck built with the story skill passed with "nothing broken, 0 things" and a blind judge said it
    "leaves vast empty floor space": its emptiest beats show 7 and 9 % at 1440 x 900 and 4 to 9 % at 390 x 844."""
    rep = _film_report(tmp_path)
    d, p = rep.visits["desktop"], rep.visits["phone"]
    rep.film.update(form="deck", theme="paper")
    _shares(d, [0.069, 0.094, 0.096, 0.3, 0.3])                    # 9.6 % is written 10%, and is not under a tenth
    _shares(p, [0.042, 0.053, 0.056, 0.05, 0.092])                 # #sea-1: a sixth of what the desktop shows there
    named = lambda: [(f["kind"], f["size"], [sc._beat_name(b) for b in f["beats"]]) for f in sc.film_findings(rep)]  # noqa: E731
    assert named() == [("mostly_empty", "desktop", ["#dawn-1", "#tower-1"]),
                       ("mostly_empty", "phone", ["#dawn-1", "#tower-1", "#tower-2", "#sea-2"]),
                       ("tone", "phone", ["#sea-1"])]             # named once, for what says more: this size lost it
    assert rep.broken() == [] and rep.noticed() == [
        # the first says what counts, the bar and what to do; the second size its beats and numbers
        f"Desktop: the picture is mostly empty at #dawn-1 and #tower-1: 7% and 9% of it shows something {_EMPTY_RULE} "
        "Look at desktop_b00.jpg.",
        "Phone: the picture is mostly empty at #dawn-1, #tower-1, #tower-2 and #sea-2: 4%, 5%, 6% and 9% of it shows "
        "something. Look at phone_b00.jpg.",
        "Phone: the picture is nearly one tone at #sea-1 (5% of it shows something, against 30% on the desktop): the "
        "framing at this size has lost the subject. Frame it for this shape of picture (kit.fit takes a field of view "
        "for portrait and one for landscape). Look at phone_b03.jpg."]
    text = rep.text()
    assert text.startswith("STORY CHECKED in 20 s: nothing broken, 3 things a viewer would notice.")
    assert "per beat: dawn 7%; tower 9% 10%; sea 30% 30%." in text and "are not named" not in text
    assert sc.film_flags(d.beats[0], bare=True) == ["mostly empty"] and sc.film_flags(d.beats[0]) == []
    # under 1 % the picture shows nothing, which is broken and said once
    d.beats[0].content = 0.004
    assert named()[:2] == [("empty", "desktop", ["#dawn-1"]), ("mostly_empty", "desktop", ["#tower-1"])]
    d.beats[0].content = 0.069
    # more beats than a sentence names: the first six, how many more, and the range of their shares
    for v in (d, p):
        for k in range(3):
            v.beats.append(sc.Beat("coda", k, 5 + k, frame=str(tmp_path / f"{v.name}_b{5 + k:02d}.jpg"), content=0.03 + k / 100,
                                   ground=0.8, change=None if k == 0 else 0.2, lines=[f"Line {5 + k}."], info={},
                                   html={"found": True, "silent": False, "shown": True, "boxes": 1, "outside": 0,
                                         "scrolls": None}))
    assert rep.noticed()[1] == ("Phone: the picture is mostly empty at #dawn-1, #tower-1, #tower-2, #sea-2, #coda-1, "
                                "#coda-2 and 1 more: 3% to 9% of it shows something. Look at phone_b05.jpg.")
    assert rep.noticed()[0].startswith("Desktop: the picture is mostly empty at #dawn-1, #tower-1, #coda-1, #coda-2 and "
                                       "#coda-3: 7%, 9%, 3%, 4% and 5% of it shows something (what differs")
    # a label fits its tile: what was found is read under it, and the beat's line gives way where the tile is narrow
    for v in (d, p):
        tiles = sc.film_tiles(v, "deck", "grade")
        assert all(sc._sheet_font().getlength(label) <= sc._tile_px(v.name) - 4 for _, label, _ in tiles), tiles
        assert [label.endswith("  mostly empty") for _, label, _ in tiles] == [flagged for _, _, flagged in tiles]
    # (the sheet marks #sea-1 too: its tile is as empty, whichever sentence of the answer names it)
    assert [label for _, label, _ in sc.film_tiles(p, "deck", "grade")[:5]] == [
        "dawn 1  Line 0.  mostly empty", "tower 1  Line 1.  mostly empty", "tower 2  Line 2.  mostly empty",
        "sea 1  Line 3.  mostly empty", "sea 2  Line 4.  mostly empty"]
    assert [label for _, label, _ in sc.film_tiles(d, "deck", "grade")[2:4]] == ["tower 2  Line 2.", "sea 1  Line 3."]
    long = "Addressable evidence for coding agents."
    p.beats[0].lines, d.beats[0].lines, p.beats[1].lines = [long], [long], [long]
    label = sc.film_tiles(p, "deck", "grade")[0][1]
    assert re.fullmatch(r"dawn 1  Addr[a-z]{0,4}\.\.\.  mostly empty", label), label    # 200 px: a few letters of it
    assert sc.film_tiles(d, "deck", "grade")[0][1] == f"dawn 1  {long}  mostly empty"   # 480 px: all of it
    p.beats[1].scene = "handoffs"                                  # no room for four letters of the line: none of it
    assert sc.film_tiles(p, "deck", "grade")[1][1] == "handoffs 1  mostly empty"


def test_a_frame_that_shows_little_is_a_measure_in_a_film_in_a_print_and_on_a_dark_ground(tmp_path):
    """The share counts what stands off the ground's colour, so it follows the print as much as the framing: the same
    frames of the skill's own deck show 17 to 54 % in its paper theme and 3 to 45 % in ink. The bar holds where it was
    set: a deck, in continuous tone, on a ground that is not dark."""
    rep = _film_report(tmp_path)
    d, p = rep.visits["desktop"], rep.visits["phone"]
    _shares(d, [0.069, 0.094, 0.123, 0.3, 0.3])
    _shares(p, [0.042, 0.053, 0.056, 0.3, 0.092])
    kinds = lambda: [(f["kind"], f["size"], [sc._beat_name(b) for b in f["beats"]]) for f in sc.film_findings(rep)]  # noqa: E731
    line = lambda: next((x for x in rep.text().splitlines() if x.startswith("- Frames that show under")), "")  # noqa: E731
    # a story that says nothing of its form: a caption is a film's, a slide a deck's
    assert kinds() == [] and line() == ""
    for v in (d, p):
        for b in v.beats[1:3]:
            b.info = {"layout": "statement"}
    assert kinds() == [("mostly_empty", "desktop", ["#tower-1"]), ("mostly_empty", "phone", ["#tower-1", "#tower-2"])]
    # a film is never named, whatever its layouts, and nothing is said of it
    rep.film.update(form="film")
    assert kinds() == [] and rep.noticed() == [] and line() == ""
    assert "per beat: dawn 7%; tower 9% 12%; sea 30% 30%." in rep.text()
    # a deck: every scene's beats, a caption's too
    rep.film.update(form="deck")
    assert kinds() == [("mostly_empty", "desktop", ["#dawn-1", "#tower-1"]),
                       ("mostly_empty", "phone", ["#dawn-1", "#tower-1", "#tower-2", "#sea-2"])]
    # on a dark ground the share says how much is lit: a measure, and the answer says why nothing is named
    _shares(d, [0.069, 0.094, 0.123, 0.3, 0.3], ground=0.05)
    _shares(p, [0.042, 0.053, 0.056, 0.3, 0.092], ground=0.05)
    assert kinds() == [] and rep.noticed() == []
    assert line() == ("- Frames that show under 10% (desktop 2 beats, phone 4 beats) are not named on a dark ground: "
                      "there the share says how much of the frame is lit, not how much of it is used. Look at them on "
                      "the contact sheets.")
    assert sc.film_tiles(d, "deck", "grade")[0][2] is False       # nothing in red under those tiles
    d.beats[0].ground = 0.18                                       # middle grey and lighter is not dark
    assert kinds() == [("mostly_empty", "desktop", ["#dawn-1"])] and "(desktop 1 beat, phone 4 beats)" in line()
    # a print in flat inks, dots or characters makes its own share: a measure, whatever the ground
    _shares(d, [0.069, 0.094, 0.123, 0.3, 0.3])
    _shares(p, [0.042, 0.053, 0.056, 0.3, 0.092])
    for treatment, said in (("poster", "'poster'"), ("halftone", "'halftone'"), ("glyph", "'glyph'"), (None, "not given")):
        rep.film.update(treatment=treatment)
        assert kinds() == [] and rep.noticed() == [], treatment
        assert line() == (f"- Frames that show under 10% (desktop 2 beats, phone 4 beats) are not named in this print "
                          f"(treatment {said}): a tenth is the bar for a picture in continuous tone ('grade'), and a "
                          "print in flat inks, dots or characters makes its own share of the frame. Look at them on the "
                          "contact sheets."), treatment
    # how light the ground is: the commonest colour of the picture, as its share is measured
    pale, dark = np.full((400, 640, 3), (222, 218, 206)), np.full((400, 640, 3), (11, 15, 23))
    pale[100:180, 200:330] = (60, 70, 90)                          # a thing on the pale floor: 4 % of the frame
    shows, ground = sc.picture_content(jpeg(pale))
    assert 0.035 < shows < 0.05 and 0.68 < ground < 0.72 and shows == sc.canvas_content(jpeg(pale))
    assert sc.picture_content(jpeg(dark))[1] < 0.01 < sc.DARK_GROUND < 0.68


def test_a_beat_whose_words_are_in_the_page_and_are_not_shown_is_named(tmp_path):
    """A story's lines can be in info().lines and in the HTML and still not be on the screen at their beat: a rule
    that hides the caption, an entrance that never ran. The fit of the text says nothing of lines that are not drawn,
    so without this a story could hide every caption and be told that nothing is wrong."""
    rep = _film_report(tmp_path)
    d, p = rep.visits["desktop"], rep.visits["phone"]

    def hide(b: sc.Beat, faint: float | None = None, **more) -> None:
        b.html = {**b.html, "shown": False, "faint": faint, **more}

    hide(d.beats[3])
    hide(p.beats[3])
    assert [(f["kind"], f["broken"], f["sizes"], [sc._beat_name(b) for b in f["beats"]]) for f in sc.film_findings(rep)] == [
        ("unseen", False, ["desktop", "phone"], ["#sea-1"])]            # the same beat at both sizes: said once
    assert rep.broken() == [] and rep.noticed() == [
        "Desktop and phone: the words of beat #sea-1 are in the page and are not shown there: none of its lines is "
        "drawn (display: none, visibility: hidden or a box without size). The viewer gets the picture without its "
        "words. Show a beat's lines while it is the current beat, or mark its <div data-beat> data-silent where it is "
        "meant to have none. Look at desktop_b03.jpg."]
    assert sc.film_flags(d.beats[3]) == ["words not shown"] and sc.film_flags(d.beats[2]) == []
    # lines drawn too faint to read count as not shown; the sizes differ now, so each says its own
    hide(p.beats[1], faint=0.2)
    assert rep.noticed() == [
        "Desktop: the words of beat #sea-1 are in the page and are not shown there: none of its lines is drawn "
        "(display: none, visibility: hidden or a box without size). The viewer gets the picture without its words. "
        "Show a beat's lines while it is the current beat, or mark its <div data-beat> data-silent where it is meant "
        "to have none. Look at desktop_b03.jpg.",
        "Phone: the words of beats #tower-1 and #sea-1 are in the page and are not shown there: none of their lines "
        "is drawn where a viewer can read it (display: none, visibility: hidden, a box without size, or under half "
        "its opacity). The viewer gets the picture without its words. Show a beat's lines while it is the current "
        "beat, or mark its <div data-beat> data-silent where it is meant to have none. Look at phone_b01.jpg."]
    hide(d.beats[3], faint=0.2)
    p.beats[3].html = {**p.beats[3].html, "shown": True}
    p.beats[1].html = {**p.beats[1].html, "shown": True}
    assert rep.noticed()[0].startswith("Desktop: the words of beat #sea-1 are in the page and are not shown there: its "
                                       "lines are drawn at 20% opacity (under half its opacity a line is not counted as "
                                       "shown). The viewer gets")
    # read while still coming in (an entrance that go(..., { settle: true }) did not cut short, and longer than the wait)
    hide(d.beats[3], faint=0.2, rest={"ended": 0, "waited_ms": 1510, "settled": False})
    assert rep.noticed()[0].endswith("where it is meant to have none. The text was still changing when it was read: "
                                     "go(id, beat, { settle: true }) is to show a beat's lines whole at once. Look at "
                                     "desktop_b03.jpg.")
    hide(d.beats[3], faint=0.2, rest={"ended": 0, "waited_ms": 0, "settled": True})
    # not named: a beat marked silent; a beat with no line at all (that is named as a beat without a line); a beat the
    # page gave no answer for; a beat whose element the HTML does not have
    hide(d.beats[3], silent=True)
    assert rep.noticed() == []
    hide(d.beats[3], silent=False)
    d.beats[3].lines = p.beats[3].lines = []
    assert rep.noticed() == [] and [f["kind"] for f in sc.film_findings(rep)] == ["no_line"]
    d.beats[3].lines = p.beats[3].lines = ["Line 3."]
    d.beats[3].html = None
    assert sc.film_findings(rep) == []
    d.beats[3].html = {"section": True, "found": False}
    assert sc.film_findings(rep) == []
    # on a slide the beats before stay up: the words judged are the ones this beat adds (shown is about those)
    for v in (d, p):
        for b in v.beats[1:3]:
            b.info = {"layout": "statement"}
        hide(v.beats[2])
    assert [(f["kind"], f["sizes"], [sc._beat_name(b) for b in f["beats"]]) for f in sc.film_findings(rep)] == [
        ("unseen", ["desktop", "phone"], ["#tower-2"])]


def test_a_page_too_busy_to_say_where_it_is_says_nothing_about_its_key_or_its_hash(tmp_path):
    """A deck of 13 beats drawn in software beside three other visits was ready, opened its hash's beat, and then
    gave no answer to info() in the three seconds a read has. The answer said the hash did not open its beat. No
    answer is no word about the story: it is a measure (not read), not a finding."""
    rep = _film_report(tmp_path)
    d = rep.visits["desktop"]
    d.film["hash"] = {"want": "#tower-2", "got": "", "why": sc.UNANSWERED, "unread": sc.UNANSWERED}
    d.film["key"] = {"from": "#dawn-1", "want": "#tower-1", "got": "", "why": sc.UNANSWERED, "unread": sc.UNANSWERED}
    assert sc.film_findings(rep) == [] and rep.noticed() == []
    text = rep.text()
    assert ("\n- The right arrow key, pressed at #dawn-1: whether it advances was not read (the page did not answer in "
            "time: it was busy drawing, which takes long in this browser).\n") in text
    assert ("\n- Opened at #tower-2: whether the hash opens its beat was not read (the page did not answer in time: the "
            "page was loaded a second time, and drawing takes long in this browser).\n") in text
    assert "goes from #dawn-1" not in text and "the story shows that beat" not in text
    # ready that did not come on the second load, likewise
    d.film["hash"] = {"want": "#tower-2", "got": "", "why": "", "unread": "the story was not ready 30 s after that load"}
    assert rep.noticed() == [] and "was not read (the story was not ready 30 s after that load: " in rep.text()
    # a story that answers and is somewhere else, or says nothing of where it is, is named as before
    d.film["hash"] = {"want": "#tower-2", "got": "#dawn-1", "why": ""}
    d.film["key"] = {"from": "#dawn-1", "want": "#tower-1", "got": "", "why": "info() gave no scene and beat"}
    assert [f["kind"] for f in sc.film_findings(rep)] == ["key", "hash"]


def test_the_scene_is_said_to_stand_still_at_the_beat_it_was_read_at(tmp_path):
    rep = _film_report(tmp_path)
    d = rep.visits["desktop"]
    d.film["moves"][1] = {"scene": "tower", "beat": "#tower-1", "last": False, "p": 0.0, "t": 0.0}
    assert rep.noticed() == [
        "Scene 'tower' stands still: at #tower-1, the last of its beats that changes the picture, the picture at "
        "progress 0.3 and at 1 is the same, and so is the picture at ambient time 1 s and 3 s (0% and 0% of it "
        "differs). Give each beat one slow camera move or one event, and the scene a little ambient life (a flicker, "
        "rain, a turning light)."]
    d.film["moves"][1].update(p=0.2, t=0.1)
    assert "- Motion while a beat plays (desktop, at each scene's last beat that changes its picture; share" in rep.text()


def test_the_first_measure_names_the_form_and_the_theme_where_the_hook_gives_them(tmp_path):
    rep = _film_report(tmp_path)
    first = lambda: rep.text().split("Measures:\n")[1].splitlines()[0]  # noqa: E731
    assert first() == "- Story: 'Lamp', treatment 'grade', 3 scenes and 5 beats; ready 1.2 s after the page was asked for (desktop)."
    rep.film.update(form="deck", theme="paper")
    assert first() == ("- Story: 'Lamp', a deck in the theme 'paper', treatment 'grade', 3 scenes and 5 beats; ready 1.2 s "
                       "after the page was asked for (desktop).")
    rep.film.update(form="film", theme=None)
    assert first().startswith("- Story: 'Lamp', a film, treatment 'grade', ")
    rep.film.update(form=None, theme="ink")
    assert first().startswith("- Story: 'Lamp', theme 'ink', treatment 'grade', ")
    rep.film.update(form="zine", theme="ink")                      # a form the contract does not name: as the page says it
    assert first().startswith("- Story: 'Lamp', form 'zine' in the theme 'ink', treatment 'grade', ")
    # info() as the page gives it: the three as short strings, or None
    info = sc._film_info({"scene": "a", "beat": 0, "lines": ["x"], "layout": "statement", "form": "deck", "theme": " paper "})
    assert (info["layout"], info["form"], info["theme"]) == ("statement", "deck", "paper")
    info = sc._film_info({"scene": "a", "beat": 0, "lines": [], "layout": "", "form": 7, "theme": None})
    assert (info["layout"], info["form"], info["theme"]) == (None, None, None)


def _window(ground: tuple[int, int, int], size: tuple[int, int] = (800, 300)) -> np.ndarray:
    return np.full((size[1], size[0], 3), ground, dtype=np.uint8)


def _run(px: float = 44.0, colour: tuple[int, int, int] = (244, 241, 232), rect=(100, 100, 700, 152), **kw) -> dict:
    return {"text": "It looks like nothing at all.", "own": True, "px": px, "bold": False, "colour": list(colour),
            "alpha": 1.0, "shadow": False, "rects": [list(rect)], **kw}


def test_words_are_read_against_what_is_drawn_behind_them():
    dark, bright, ink = (13, 16, 20), (237, 230, 217), (244, 241, 232)
    read = lambda a, run, **kw: sc.words_contrast(_png(a), [run], (a.shape[1], a.shape[0]), **kw)[0]  # noqa: E731
    w = read(_window(dark), _run())
    assert 16.5 < w["ratio"] < 17.5 and w["light"] and w["need"] == 3.0 and w["px"] == 44 and w["own"]
    assert w["cells"] == (600 // 11) * (52 // 11)                  # squares of a quarter of the type's size: 11 px
    assert read(_window(bright), _run())["ratio"] < 1.2            # the same words on a ground near their own tone
    # a bright patch under two fifths of the line: the line is hard to read, whatever the rest of it stands on
    a = _window(dark)
    a[90:160, 460:700] = bright
    assert read(a, _run())["ratio"] < 1.2
    # the tenth of the squares with the least contrast is left out: a speck under a twelfth of the line is not the line
    a = _window(dark)
    a[90:160, 650:700] = bright
    assert read(a, _run())["ratio"] > 16
    a[90:160, 600:700] = bright                                    # a sixth of it
    assert read(a, _run())["ratio"] < 1.2
    # dark words on a light ground, and what to move them to
    w = read(_window(bright), _run(colour=(20, 20, 30)))
    assert w["ratio"] > 12 and not w["light"]
    # words drawn part see-through are compared as they are seen: half the ink over the dark ground
    half = read(_window(dark), _run(alpha=0.5))
    assert 4.3 < half["ratio"] < 5.5, half
    # a photograph at two device pixels to the CSS pixel reads the same
    big = sc.words_contrast(_png(_window(dark, (1600, 600))), [_run()], (800, 300))[0]
    assert abs(big["ratio"] - read(_window(dark), _run())["ratio"]) < 0.01 and big["cells"] == w["cells"]
    # a line with no picture under it (its box outside the photograph) is left out, and so is one without a box
    assert sc.words_contrast(_png(_window(dark)), [_run(rect=(900, 100, 1200, 150)), _run(rects=[])], (800, 300)) == []


def test_a_picture_printed_in_dots_is_a_tone_under_large_type_and_dots_under_small():
    """Two of the story engine's three treatments print in two inks. Every pixel is then paper or ink, and words in
    the ink's colour would read 1.0 against any picture whose dots cover a tenth of it: the squares are why not."""
    paper, ink = (11, 15, 23), (239, 228, 203)
    a = _window(paper, (800, 300))
    yy, xx = np.mgrid[0:300, 0:800]
    a[((yy % 6) < 3) & ((xx % 6) < 3)] = ink                        # dots of 3 px, 6 px apart: a quarter of the paper
    read = lambda px: sc.words_contrast(_png(a), [_run(px=px, colour=ink, rect=(102, 102, 702, 150))],  # noqa: E731
                                        (800, 300))[0]["ratio"]
    large, small = read(48.0), read(12.0)
    # 48 px type: squares of 12 px hold four dots each and read the tone, (0.78 + 0.05) / (0.25 * 0.78 + 0.05)
    assert 3.2 < large < 3.6, large
    # 12 px type: squares of 3 px are a dot or the paper between two; a quarter of them are the words' own colour
    assert small < 1.1, small
    assert sc.words_need(48, False) == 3.0 and sc.words_need(12, False) == 4.5


def test_a_shadow_of_the_words_own_counts_for_them_and_never_against_them():
    dark, ink = (13, 16, 20), (244, 241, 232)
    glow = _window(dark)
    glow[95:157, 95:705] = (150, 148, 142)                         # the words' glow, as the window without their fill shows it
    plain = _window(dark)                                          # ... and without their shadows
    run = _run(px=15.0, colour=ink, shadow=True)
    both = sc.words_contrast(_png(glow), [run], (800, 300), _png(plain))[0]
    alone = sc.words_contrast(_png(glow), [run], (800, 300))[0]
    assert alone["ratio"] < 3 and both["ratio"] > 16               # the glow is no ground the words must stand out from
    # a dark halo round light words over a bright picture: with it the line reads, and that is the reading kept
    halo, bare = _window((60, 62, 66)), _window((237, 230, 217))
    w = sc.words_contrast(_png(halo), [run], (800, 300), _png(bare))[0]
    assert 5 < w["ratio"] < 10
    # a line without a shadow is read from the first photograph alone
    assert sc.words_contrast(_png(bare), [_run(px=15.0)], (800, 300), _png(halo))[0]["ratio"] < 1.2


def test_the_size_of_type_decides_how_much_contrast_it_needs():
    assert [sc.words_need(px, bold) for px, bold in ((24, False), (23.6, False), (23.4, False), (40, False), (18.7, True),
                                                     (18.4, True), (19, False), (15, True))] == [3, 3, 4.5, 3, 3, 4.5, 4.5, 4.5]
    # a ratio is written to one decimal, unless that would put it on the other side of what the type needs
    assert [sc._ratio(r, 3.0) for r in (1.12, 2.94, 2.96, 3.04, 16.92)] == ["1.1", "2.9", "2.96", "3.0", "16.9"]
    assert sc._ratio(4.46, 4.5) == "4.46" and sc._ratio(4.44, 4.5) == "4.4"
    # what the page hands back is checked: numbers in range, a colour of three, boxes with an area, at most 24 runs
    good = {"text": " A  line ", "own": True, "px": 22, "bold": False, "colour": [1, 2, 3], "alpha": 1, "shadow": True,
            "rects": [[0, 0, 10, 10], [5, 5, 5, 9], "x", [1, 2, 3]]}
    assert sc._word_runs([good, {**good, "px": "22"}, {**good, "colour": [1, 2]}, {**good, "alpha": 2},
                          {**good, "rects": []}, None, 7]) == [
        {"text": "A line", "own": True, "px": 22.0, "bold": False, "colour": [1.0, 2.0, 3.0], "alpha": 1.0,
         "shadow": True, "rects": [[0.0, 0.0, 10.0, 10.0]]}]
    assert len(sc._word_runs([good] * 40)) == 24 and sc._word_runs({"not": "a list"}) == []


def _hard(text: str, ratio: float, px: float = 44.0, bold: bool = False, own: bool = True, light: bool = True) -> dict:
    return {"text": text, "own": own, "px": px, "bold": bold, "ratio": ratio, "need": sc.words_need(px, bold),
            "light": light, "cells": 100}


def test_lines_hard_to_read_are_named_once_each_with_their_beats_and_the_rule_is_said_once(tmp_path):
    rep = _film_report(tmp_path)
    d, p = rep.visits["desktop"], rep.visits["phone"]
    for v in (d, p):
        for b in v.beats:
            b.words = []
    assert rep.words_line() == "" and "Words over the picture" not in rep.text()   # no line lies over the picture
    line, kicker = "Take an ordinary one: a kilometre long, wide and tall, as clouds go.", "What it looks like"
    d.beats[1].words = [_hard(kicker, 5.1, 15, True, own=False), _hard(line, 1.31)]
    d.beats[2].words = [_hard(kicker, 4.2, 15, True, own=False), _hard(line, 1.12, own=False), _hard("500 tonnes.", 14.0)]
    p.beats[2].words = [_hard("500 tonnes.", 2.94, 27.3, light=False)]
    kinds = [(f["kind"], f["size"], f["text"], [sc._beat_name(b) for b in f["beats"]]) for f in sc.film_findings(rep)]
    # in the story's order, a line that stays up through two beats once, with both
    assert kinds == [("words", "desktop", line, ["#tower-1", "#tower-2"]), ("words", "desktop", kicker, ["#tower-2"]),
                     ("words", "phone", "500 tonnes.", ["#tower-2"])], kinds
    assert rep.broken() == [] and rep.noticed() == [
        # the first says the rule and what to do; a line is named by its first words, cut between two of them
        "Desktop: 'Take an ordinary one: a kilometre long, wide and tall, as...' is hard to read over the picture at "
        "#tower-1 and #tower-2: 44 px type at a contrast of 1.1 with what is drawn behind it at worst (#tower-2), where "
        "it needs 3 (WCAG's ratio; 3 for type of 24 px and up or bold of 19 px and up, 4.5 for smaller type). Move the "
        "words over a darker or quieter part of the picture, or lay a scrim in the theme's paper behind them. Look at "
        "desktop_b02.jpg.",
        "Desktop: 'What it looks like' is hard to read over the picture at #tower-2: 15 px bold type at a contrast of "
        "4.2, where it needs 4.5. Look at desktop_b02.jpg.",
        "Phone: '500 tonnes.' is hard to read over the picture at #tower-2: 27 px type at a contrast of 2.9, where it "
        "needs 3. Look at phone_b02.jpg."], rep.noticed()
    text = rep.text()
    # the measure: per size the lines read and the one nearest its bar; the rule was said by the first finding
    assert ("\n- Words over the picture, their contrast with what is drawn behind them: desktop 3 lines, the nearest to "
            "its bar 'Take an ordinary one: a kilometre long, wide and...' at 1.1 (#tower-2, 44 px, needs 3); phone 1 "
            "line, the nearest to its bar '500 tonnes.' at 2.9 (#tower-2, 27 px, needs 3).\n") in text, text
    assert sc.film_flags(d.beats[2]) == ["hard to read"] and sc.film_flags(d.beats[3]) == []
    # dark words: the remedy is the lighter part of the picture
    d.beats[1].words, d.beats[2].words = [], []
    assert rep.noticed() == [
        "Phone: '500 tonnes.' is hard to read over the picture at #tower-2: 27 px type at a contrast of 2.9 with what is "
        "drawn behind it, where it needs 3 (WCAG's ratio; 3 for type of 24 px and up or bold of 19 px and up, 4.5 for "
        "smaller type). Move the words over a lighter or quieter part of the picture, or lay a scrim in the theme's "
        "paper behind them. Look at phone_b02.jpg."]
    # a deck whose ink is wrong for its picture: six lines named, the rest together
    p.beats[2].words = []
    for i, b in enumerate(d.beats):
        b.words = [_hard(f"Line {i} a.", 2.0 + i / 10), _hard(f"Line {i} b.", 1.5 + i / 10, 15)]
    noticed = rep.noticed()
    assert len(noticed) == sc.WORDS_LINES + 1 and all("is hard to read over the picture at" in x for x in noticed[:6])
    assert noticed[6] == ("Desktop: 4 more lines are hard to read over the picture, at #sea-1 and #sea-2: the furthest "
                          "under its bar is 'Line 3 b.' at a contrast of 1.8 (#sea-1, 15 px type, which needs 4.5). The "
                          "contact sheet marks their beats 'hard to read'."), noticed[6]
    assert text.count("WCAG's ratio") == 1 and rep.text().count("WCAG's ratio") == 1   # the rule once in an answer
    for v in (d, p):
        for b in v.beats:
            b.words = [_hard("Whole.", 9.0)]
    assert rep.noticed() == [] and rep.text().count("WCAG's ratio") == 1                # ... in the measure when nothing is named


def test_a_slide_whose_text_does_not_fit_is_named_once_with_the_beats_it_lasts(tmp_path):
    rep = _film_report(tmp_path)
    d = rep.visits["desktop"]
    for b in d.beats[1:3]:
        b.info = {"layout": "statement"}
        b.html = {**b.html, "outside": 2, "boxes": 9}
    d.beats[3].html = {**d.beats[3].html, "scrolls": {"sel": "article#story", "height": 240, "box": 120}}
    assert rep.noticed() == [
        "Desktop: the slide's text at beat #tower-1 does not fit (nor at #tower-2): 2 of its 9 line boxes lie outside "
        "the window or the box that holds them. Shorten the lines, put fewer on the slide, or give them more room at "
        "this size. Look at desktop_b01.jpg.",
        "Desktop: the caption of beat #sea-1 does not fit: article#story scrolls (its content is 240 px tall in a box "
        "of 120 px). Shorten the line, or give it more room at this size. Look at desktop_b03.jpg."]
    assert sc.film_flags(d.beats[2]) == ["does not fit"]


def test_a_long_film_is_sampled_evenly_with_every_scenes_last_beat():
    scenes = [{"id": f"s{i}", "beats": 6} for i in range(10)]           # 60 beats
    got = sc.film_sample(scenes, 48)
    order = sc.film_order(scenes)
    assert len(got) == 48 and got == sorted(got, key=order.index)
    assert all((f"s{i}", 5) in got for i in range(10))
    assert sc.film_sample(scenes[:2], 48) == sc.film_order(scenes[:2])  # a short film: every beat
    many = [{"id": f"s{i}", "beats": 1} for i in range(60)]
    assert len(sc.film_sample(many, 48)) == 48


def test_a_line_is_compared_with_the_html_text_whitespace_and_markup_aside():
    text = sc.html_text("<p>He kept<br>the <em>light</em>\n turning &amp; wrote it down.</p><script>'In a script.'</script>")
    assert sc.foreign_lines(["He kept the light turning & wrote it down.", "In a script."], text) == ["In a script."]


# --------------------------------------------------------------------------- a deck (window.__story, slides over a stage)
#
# A small deck made to the second part of the story contract (CONTRACT2.md of round 9): the picture fills the frame
# and the slides are HTML over it. Three scenes and five beats: 'open' (layout title: an h1 and one beat), 'claim'
# (layout statement: a kicker and two beats, the second added to the first) and 'foot' (layout caption: one beat's
# line at a time). info() gives layout, form 'deck' and theme 'paper'. The picture is the film page's, one block per
# beat, moved by p and coloured by t, in the upper right and clear of the words. Some things are there to be got
# right by the check and not by the page: a beat's lines come in by a CSS transition, the second 80 ms after the
# first, which go(..., { settle: true }) does not cut short (half a second in a deck; twenty here, so that on no
# machine can it run out by itself before the check looks); the kicker glows in its own colour, a shadow that must
# not count against it; the title's colour is written in oklch() and the lede's is a color-mix(), which the browser
# does not hand back as rgb(); the title has `transition: all`, so its letters' fill fades where the check takes it
# away; and the strip's mark lies over the picture without being the story's text. The hook itself (find, play, go,
# at, advance, back, the key and the hash) is the film page's. MODE changes one thing:
#   'low'      scene 'claim' draws a bright block under the right half of its first line;
#   'scrim'    the same, and the scene's words lie on a scrim in the page's paper;
#   'words'    the second beat of 'claim' leaves the picture as it was: a slide gains a line;
#   'caption'  the second beat of 'foot' leaves the picture as it was: only the caption changes;
#   'nothing'  the second beat of 'claim' has no line (it is marked silent) and leaves the picture as it was;
#   'tall'     the slides stand on the frame's lower edge and each beat is two fifths of the frame tall: the second
#              beat of 'claim' pushes the scene's kicker out of the top;
#   'pulse'    the headings never come to rest: a script sets their opacity and their place in every frame (two
#              sawtooths of 1.1 s and 0.7 s, so that no two looks less than seven seconds apart see the same).
# Four modes put the deck on a pale ground with dark words (the page as it stands is light on dark), where a frame
# that shows little is judged. Each beat's block, four fifths of its size each way there, is 3 to 5 % of the frame:
#   'bare'     nothing else: every frame is mostly empty;
#   'filled'   a slab beside the block fills a fifth of the frame more;
#   'film'     as 'bare', and info() says the story is a film;
#   'print'    as 'bare', and the hook says the picture is printed as a poster.
_HOOK_JS = _FILM_PAGE[_FILM_PAGE.index("const find = (id, b) => {"):_FILM_PAGE.index("</script>")]
_DECK_PAGE = """<!doctype html>
<html lang="en" data-story-theme="paper"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cloud</title>
<style>html,body{margin:0;background:#0d1014;color:#f4f1e8;font:18px/1.25 sans-serif}
.deck-on,.deck-on body{height:100%;overflow:hidden}
#picture{display:none}
.deck-on #picture{display:block;position:fixed;left:0;top:0;right:0;bottom:0}
#stage{width:100%;height:100%;display:block}
.deck-on .strip{position:fixed;left:16px;top:10px;z-index:2;font-size:12px;letter-spacing:0.3em}
.deck-on #story section{display:none}
.deck-on #story section.on{display:block;position:fixed;z-index:1;left:6%;top:55%;width:80%}
.deck-on #story section[data-layout=caption].on{top:auto;bottom:4%}
.deck-on.scrim #story section.on{background:rgba(13,16,20,0.86);padding:12px 16px;margin:-12px -16px}
.deck-on.tall #story section.on{top:auto;bottom:10%}.deck-on.tall [data-beat]{padding-bottom:40vh}
.deck-on.pale body,.deck-on.pale p.lede{color:#11141a}
.deck-on.pale h1{color:#11141a;transition:none}.deck-on.pale h2{text-shadow:none}
.deck-on [data-beat]{display:none}.deck-on [data-beat].up{display:block}
.deck-on [data-beat] > p{opacity:0;transform:translateY(0.4em);transition:opacity 20s,transform 20s}
.deck-on [data-beat] > p + p{transition-delay:80ms}
.deck-on [data-beat].in > p{opacity:1;transform:none}
.deck-on aside[data-notes]{display:none}
aside[data-notes]{font-size:12px;opacity:0.7}
h1{font-size:min(56px,9vw);margin:0 0 0.2em;color:oklch(0.96 0.012 95);transition:all 20s}
h2{font:bold 15px sans-serif;letter-spacing:0.1em;text-transform:uppercase;margin:0 0 0.4em;
   text-shadow:0 0 6px #f4f1e8,0 0 12px #f4f1e8}
p{font-size:min(44px,7vw);margin:0 0 0.15em}
p.lede,[data-layout=caption] p{font-size:22px}
p.lede{color:color-mix(in srgb,#f4f1e8 90%,#0d1014)}
@media (prefers-reduced-motion: reduce){.deck-on [data-beat] > p{transition:none}}</style></head>
<body><header class="strip"><span class="mark">CLOUD</span></header>
<main class="picture" id="picture"><canvas id="stage" aria-hidden="true"></canvas></main>
<article id="story">
<section data-scene="open" data-layout="title"><h1>How heavy is a cloud?</h1>
<div data-beat><p class="lede">A short talk with one cloud in it.</p></div></section>
<section data-scene="claim" data-layout="statement"><h2>What it weighs</h2>
<div data-beat><p>It looks like nothing at all.</p></div>
<div data-beat><p>500 tonnes.</p><aside data-notes>Pause before the number.</aside></div></section>
<section data-scene="foot" data-layout="caption"><h2>Look up</h2>
<div data-beat><p>Held up by a breeze.</p></div>
<div data-beat><p>Every fair day.</p></div></section>
</article>
<script type="module">
const FAULT = 'none', MODE = 'none';
const PALE = ['bare', 'filled', 'film', 'print'].includes(MODE);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('stage');
const gl = canvas.getContext('webgl2');
const sections = [...document.querySelectorAll('section[data-scene]')];
const scenes = sections.map((s) => ({ id: s.dataset.scene, title: s.querySelector('h1,h2').textContent,
                                      beats: s.querySelectorAll('[data-beat]').length }));
const el = (si, b) => sections[si].querySelectorAll('[data-beat]')[b];
const lines = (si, b) => [...el(si, b).querySelectorAll('p')].map((p) => p.textContent);
const S = { si: 0, b: 0, p: 1, t0: performance.now(), tHeld: 0, playing: false };
let draw = () => {};
if (gl) {
  document.documentElement.classList.add('deck-on');
  if (MODE === 'scrim' || MODE === 'tall') document.documentElement.classList.add(MODE);
  if (PALE) document.documentElement.classList.add('pale');
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, '#version 300 es\\nin vec2 q; void main(){ gl_Position = vec4(q, 0.0, 1.0); }'));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, '#version 300 es\\nprecision mediump float; uniform vec3 col; out vec4 o; void main(){ o = vec4(col, 1.0); }'));
  gl.linkProgram(prog); gl.useProgram(prog);
  const col = gl.getUniformLocation(prog, 'col');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; gl.viewport(0, 0, canvas.width, canvas.height);
  const block = (x, y, w, h, r, g, b) => {
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([x, y, x + w, y, x + w, y + h, x, y, x + w, y + h, x, y + h]), gl.STATIC_DRAW);
    gl.uniform3f(col, r, g, b);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };
  draw = (si, b, p, t) => {
    if (PALE) gl.clearColor(0.93, 0.94, 0.95, 1); else gl.clearColor(0.05, 0.06, 0.08, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const id = scenes[si].id;
    // the picture holds where the mode says a beat changes only the words
    if ((MODE === 'words' || MODE === 'nothing') && id === 'claim' && b === 1) { b = 0; p = 1; }
    if (MODE === 'caption' && id === 'foot' && b === 1) { b = 0; p = 1; }
    // a slab over the upper left, clear of the words and of the beat's block: x 36 to 756 and y 45 to 428 at 1440 x 900
    if (MODE === 'filled') block(-0.95, 0.05, 1.0, 0.85, 0.25, 0.3, 0.5);
    const k = 0.6 + 0.3 * Math.sin(t);
    const z = PALE ? 0.8 : 1;  // on the pale ground a little smaller: 3 to 5 % of the frame, well under a tenth
    block(0.1 + 0.12 * b + 0.3 * (1 - p), 0.15 + 0.1 * si, z * (0.55 - 0.1 * b), z * (0.6 - 0.1 * si),
          k * [0.9, 0.3, 0.4][si], k * [0.6, 0.8, 0.5][si], k * [0.3, 0.5, 0.9][si]);
    // at 1440 x 900: x 450 to 800 and y 470 to 680, under the right half of the scene's first line and of no other
    if ((MODE === 'low' || MODE === 'scrim') && id === 'claim') block(-0.375, -0.511, 0.486, 0.467, 0.93, 0.9, 0.85);
  };
}
const now = () => (reduced ? S.tHeld : S.tHeld + (performance.now() - S.t0) / 1000);
const show = (si, b) => {
  S.si = si; S.b = b;
  const slide = sections[si].dataset.layout !== 'caption';
  sections.forEach((s, i) => s.classList.toggle('on', i === si));
  document.querySelectorAll('[data-beat]').forEach((e) => e.classList.remove('up', 'in'));
  // a slide keeps the beats before this one up, whole; a caption shows this beat's lines alone
  sections[si].querySelectorAll('[data-beat]').forEach((e, i) => {
    if (i === b || (slide && i < b)) e.classList.add('up');
    if (slide && i < b) e.classList.add('in');
  });
  void el(si, b).offsetWidth;  // the lines' first style, which they come in from
  el(si, b).classList.add('in');
  history.replaceState(null, '', '#' + scenes[si].id + '-' + (b + 1));
};
const info = () => ({ scene: scenes[S.si].id, beat: S.b, beats: scenes[S.si].beats, title: scenes[S.si].title,
  lines: lines(S.si, S.b), playing: S.playing, cut: null, auto: false, place: 'under',
  layout: sections[S.si].dataset.layout, form: MODE === 'film' ? 'film' : 'deck',
  theme: document.documentElement.dataset.storyTheme,
  notes: (el(S.si, S.b).querySelector('aside[data-notes]') || { textContent: '' }).textContent });
if (MODE === 'pulse' && gl) {
  const pulse = (ms) => {
    for (const h of document.querySelectorAll('#story h1, #story h2')) {
      h.style.opacity = String(0.6 + 0.35 * ((ms % 1100) / 1100));
      h.style.transform = 'translateY(' + (30 * ((ms % 700) / 700)).toFixed(1) + 'px)';
    }
    requestAnimationFrame(pulse);
  };
  requestAnimationFrame(pulse);
}
""" + _HOOK_JS.replace("title: 'Lamp', treatment: 'grade'",
                       "title: 'Cloud', treatment: MODE === 'print' ? 'poster' : 'grade'") + "</script></body></html>\n"


def _deck(tmp_path: Path, mode: str = "none") -> Path:
    root = tmp_path / f"deck-{mode}"
    root.mkdir(parents=True)
    page = _DECK_PAGE.replace("MODE = 'none';", f"MODE = '{mode}';")
    assert "title: 'Cloud'" in page and "go(id, b, { settle = true } = {})" in page  # the film page's hook, renamed
    if mode == "nothing":
        page = page.replace("<div data-beat><p>500 tonnes.</p>", "<div data-beat data-silent>")
    (root / "index.html").write_text(page)
    return root


def _deck_check(tmp_path: Path, mode: str = "none", **kw) -> sc.SiteReport:
    kw.setdefault("sizes", ("desktop",))
    kw.setdefault("variants", ())
    return sc.check_site(str(_deck(tmp_path, mode)), out_dir=tmp_path / f"out-{mode}", **kw)


def _words(v: sc.Visit) -> dict[str, dict[str, dict]]:
    """A visit's lines over the picture, by beat and by text."""
    return {sc._beat_name(b): {w["text"]: w for w in b.words or []} for b in v.beats}


@pytest.mark.browser
def test_a_well_made_deck_is_read_slide_by_slide_and_nothing_is_named(tmp_path):
    t0 = time.monotonic()
    r = _deck_check(tmp_path, sizes=("desktop", "phone"), variants=("reduced", "nowebgl"))
    text = r.text()
    print(f"\nwall {time.monotonic() - t0:.1f} s\n{text}")
    assert text.startswith("STORY CHECKED in ") and r.broken() == [] and r.noticed() == [], text
    # the form and the theme, from info(), in the first measure
    assert text.split("Measures:\n")[1].startswith("- Story: 'Cloud', a deck in the theme 'paper', treatment 'grade', 3 "
                                                   "scenes and 5 beats; ready "), text
    assert r.film["form"] == "deck" and r.film["theme"] == "paper"
    assert "Beats that change only the words" not in text and "last beat that changes" not in text
    for name in ("desktop", "phone"):
        v = r.visits[name]
        assert [(b.scene, b.beat, b.info["layout"]) for b in v.beats] == [
            ("open", 0, "title"), ("claim", 0, "statement"), ("claim", 1, "statement"), ("foot", 0, "caption"),
            ("foot", 1, "caption")]
        # each beat's block is 5 to 9 % of the frame, on a dark ground: there that is a measure, and nothing in red
        assert all(0.04 < b.content < 0.1 and b.ground < 0.01 for b in v.beats), [(b.content, b.ground) for b in v.beats]
        assert not any(flagged for _, _, flagged in sc.film_tiles(v, "deck", "grade"))
        assert all(b.change is None if b.first else b.change > 0.005 for b in v.beats), [b.change for b in v.beats]
        # each beat's lines were coming in (opacity and transform of one <p>): the check ended that and read them whole
        assert all(b.html["rest"]["ended"] >= 2 and b.html["rest"]["settled"] and b.html["shown"] for b in v.beats), [
            b.html["rest"] for b in v.beats]
        assert all(not b.html["outside"] and not b.html["scrolls"] for b in v.beats)
        words = _words(v)
        assert {k: sorted(per) for k, per in words.items()} == {
            "#open-1": ["A short talk with one cloud in it.", "How heavy is a cloud?"],
            "#claim-1": ["It looks like nothing at all.", "What it weighs"],
            "#claim-2": ["500 tonnes.", "It looks like nothing at all.", "What it weighs"],  # a slide's beats add up
            "#foot-1": ["Held up by a breeze.", "Look up"],
            "#foot-2": ["Every fair day.", "Look up"]}, words
        # light words on the dark ground, the glowing kicker too: its glow is not a ground it has to stand out from
        assert all(w["ratio"] > 12 and w["light"] for per in words.values() for w in per.values()), words
        assert words["#claim-2"]["500 tonnes."]["own"] and not words["#claim-2"]["It looks like nothing at all."]["own"]
        kicker = words["#claim-1"]["What it weighs"]
        assert (kicker["px"], kicker["bold"], kicker["need"]) == (15, True, 4.5), kicker
    d = _words(r.visits["desktop"])
    assert (d["#claim-1"]["It looks like nothing at all."]["px"], d["#claim-1"]["It looks like nothing at all."]["need"]) == (44, 3)
    assert d["#open-1"]["A short talk with one cloud in it."]["need"] == 4.5       # 22 px, not bold
    assert ("- Words over the picture, their contrast with what is drawn behind them (WCAG's ratio; 3 for type of 24 px "
            "and up or bold of 19 px and up, 4.5 for smaller type): desktop 8 lines, the nearest to its bar '") in text
    # (the phone's first beat shows 9.2 %; were it written 10% it would not be counted: four or five)
    assert re.search(r"\n- Frames that show under 10% \(desktop 5 beats, phone [45] beats\) are not named on a dark ground: "
                     r"there the share says how much of the frame is lit, not how much of it is used\. Look at them on "
                     r"the contact sheets\.\n", text), text
    for part in ("- Desktop 1440x900: 5 of 5 beats photographed", "- Phone 390x844: 5 of 5 beats photographed",
                 "- Motion while a beat plays (desktop, at each scene's last beat; ", "- The right arrow key goes from "
                 "#open-1 to #claim-1.", "- Opened at #claim-2, the story shows that beat.", "- With reduce motion set "
                 "the page asks matchMedia and has a CSS rule; beat #claim-2, reached with advance(), is shown finished "
                 "at once", "- Without WebGL: no errors; window.__story.mode is 'no-webgl'", "5 of the 5 beats with "
                 "lines show them as text"):
        assert part in text, (part, text)
    record = json.loads((tmp_path / "out-none" / "report.json").read_text())
    assert record["film"]["form"] == "deck" and len(record["visits"]["phone"]["beats"][2]["words"]) == 3


@pytest.mark.browser
def test_words_over_a_bright_part_of_the_picture_are_named_and_the_same_words_on_a_scrim_are_not(tmp_path):
    r = _deck_check(tmp_path, "low")
    assert r.broken() == [] and len(r.noticed()) == 1, r.text()
    (line,) = r.noticed()
    # the beat, the line's first words, the size it was read at, the ratio and what it needs, then what to do
    assert line.startswith("Desktop: 'It looks like nothing at all.' is hard to read over the picture at #claim-1 and "
                           "#claim-2: 44 px type at a contrast of 1.1 with what is drawn behind it at worst (#claim-"), line
    assert ("), where it needs 3 (WCAG's ratio; 3 for type of 24 px and up or bold of 19 px and up, 4.5 for smaller "
            "type). Move the words over a darker or quieter part of the picture, or lay a scrim in the theme's paper "
            "behind them. Look at desktop_b0") in line, line
    low = _words(r.visits["desktop"])
    assert low["#claim-1"]["It looks like nothing at all."]["ratio"] < 1.3
    # the lines beside it, which the bright block does not reach, are read and are not named
    assert low["#claim-2"]["500 tonnes."]["ratio"] > 12 and low["#claim-1"]["What it weighs"]["ratio"] > 12, low
    assert "hard to read" in sc.film_flags(r.visits["desktop"].beats[1]) and not sc.film_flags(r.visits["desktop"].beats[0])
    r = _deck_check(tmp_path, "scrim")
    assert r.broken() == [] and r.noticed() == [], r.text()
    on = _words(r.visits["desktop"])
    # the same block under the same words: the contrast is with the scrim over it, which the canvas alone does not show
    assert 7 < on["#claim-1"]["It looks like nothing at all."]["ratio"] < low["#claim-2"]["500 tonnes."]["ratio"], on


@pytest.mark.browser
@pytest.mark.parametrize("mode", ["words", "caption", "nothing"])
def test_a_beat_that_only_adds_words_is_counted_on_a_slide_and_named_under_a_caption(tmp_path, mode):
    r = _deck_check(tmp_path, mode)
    text = r.text()
    d = r.visits["desktop"]
    assert r.broken() == [], text
    held = {"words": 2, "caption": 4, "nothing": 2}[mode]
    assert [b.order for b in d.beats if b.change is not None and b.change < sc.FILM_SAME] == [held], [b.change for b in d.beats]
    if mode == "words":       # a statement scene: a measure, and nothing a viewer would notice
        assert r.noticed() == [], text
        assert ("- Beats that change only the words (a slide gains a line and its picture holds, which a deck may do): "
                "#claim-2.") in text
        # whether the scene moves is read at the beat that changes its picture, not at the one that holds it
        assert [(m["beat"], m["last"]) for m in d.film["moves"]] == [("#open-1", True), ("#claim-1", False), ("#foot-2", True)]
        assert all(m["p"] > 0.01 and m["t"] > 0.01 for m in d.film["moves"]), d.film["moves"]
        assert "- Motion while a beat plays (desktop, at each scene's last beat that changes its picture; " in text
        assert not sc.film_flags(d.beats[2], "words")
    elif mode == "caption":   # a caption scene: named, as it was for a film
        (line,) = r.noticed()
        assert line.startswith("Desktop: beat #foot-2 shows the same picture as #foot-1 before it (0% of the picture "
                               "differs) and only its caption changes: under a caption a beat must change something "
                               "the viewer can see in the picture"), line
        assert "Beats that change only the words" not in text
    else:                     # neither words nor picture: a fault in every layout
        (line,) = r.noticed()
        assert line == ("Desktop: beat #claim-2 changes nothing: it shows the same picture as #claim-1 before it (0% of "
                        "the picture differs) and no new words. A beat must change something the viewer can see: the "
                        "picture (a camera move, an object, the light) or, on a slide, the words. Look at "
                        "desktop_b01.jpg and desktop_b02.jpg."), line
        assert "Beats that change only the words" not in text


@pytest.mark.browser
def test_a_slide_that_outgrows_the_frame_is_named_at_the_beat_where_a_line_leaves_it(tmp_path):
    """The fit of the text is read for every layout: on a slide the lines of the beats before stay up, and the line
    the frame cuts may be one of those (here the kicker, which the scene's second beat pushes out of the top)."""
    r = _deck_check(tmp_path, "tall")
    d = r.visits["desktop"]
    assert r.broken() == [] and len(r.noticed()) == 1, r.text()
    assert re.fullmatch(r"Desktop: the slide's text at beat #claim-2 does not fit: [12] of its 3 line boxes lie outside "
                        r"the window or the box that holds them\. Shorten the lines, put fewer on the slide, or give "
                        r"them more room at this size\. Look at desktop_b02\.jpg\.", r.noticed()[0]), r.noticed()[0]
    assert [bool(b.html["outside"]) for b in d.beats] == [False, False, True, False, False]
    assert d.beats[2].html["shown"] and sc.film_flags(d.beats[2]) == ["does not fit"]
    # the line that is still in the frame is read against the picture; the one outside it has no picture under it
    assert sorted(_words(d)["#claim-2"]) == ["500 tonnes.", "It looks like nothing at all."]


@pytest.mark.browser
def test_text_that_never_rests_and_a_reading_out_of_time_cost_no_more_than_their_bounds(tmp_path, monkeypatch):
    """Two bounds on what the words may cost a long story: a page whose text is still changing after its wait is
    given the wait at three beats and then read as it is (48 waits would be 72 s), and once the reading's time is
    used up the beats that follow are photographed without it, which the measure says."""
    monkeypatch.setattr(sc, "WORDS_S", 0.01)  # used up by the first beat's reading
    r = _deck_check(tmp_path, "pulse")
    d = r.visits["desktop"]
    assert r.broken() == [] and r.noticed() == [], r.text()
    rests = [b.html["rest"] for b in d.beats]
    assert [x["settled"] for x in rests] == [False] * 5, rests
    assert all(x["waited_ms"] >= 1400 for x in rests[:sc.WORDS_RESTLESS]), rests
    assert all(x["waited_ms"] < 500 for x in rests[sc.WORDS_RESTLESS:]), rests
    assert sorted(_words(d)["#open-1"]) == ["A short talk with one cloud in it.", "How heavy is a cloud?"]
    assert [b.words for b in d.beats[1:]] == [None] * 4 and d.film["words_unread"] == 4
    assert all(b.frame and b.html["shown"] for b in d.beats)            # every beat was photographed all the same
    assert ("- Words over the picture, their contrast with what is drawn behind them (WCAG's ratio; 3 for type of 24 px "
            "and up or bold of 19 px and up, 4.5 for smaller type): desktop 2 lines, the nearest to its bar '") in r.text()
    assert ", and 4 beats with words over the picture not read (the 0 s the reading has were used up)." in r.text()
    # ... and the answer says which frames show text that had not come to rest
    assert (" The words were still changing when photographed at #open-1, #claim-1, #claim-2, #foot-1 and 1 more: those "
            "frames may show them on their way in (go(id, beat, { settle: true }) is to show a beat's lines whole at "
            "once).") in r.text()


@pytest.mark.browser
def test_a_deck_whose_frames_are_mostly_empty_is_told_so_at_each_size_and_a_filled_one_is_not(tmp_path):
    """The check named words that were hard to read over the picture and had no word for a frame with next to nothing
    in it: the first deck built with the story skill cleared the picture from under its words, passed with "0 things",
    and a blind judge said it "leaves vast empty floor space"."""
    r = _deck_check(tmp_path, "bare", sizes=("desktop", "phone"))
    text = r.text()
    assert r.broken() == [], text
    shares = lambda v: sc._and([sc._share(b.content) for b in v.beats])  # noqa: E731
    for name in ("desktop", "phone"):
        v = r.visits[name]
        # each beat's block alone on the pale ground: 3 to 5 % of the frame and its edges, the last beat's the smallest
        assert all(0.025 < b.content < 0.07 and b.ground > 0.8 for b in v.beats), [(b.content, b.ground) for b in v.beats]
        assert min(v.beats, key=lambda b: b.content).order == 4
        tiles = sc.film_tiles(v, r.film["form"], r.film["treatment"])
        assert all(flagged and label.endswith("  mostly empty") for _, label, flagged in tiles), tiles
    # once per size: the beats, their shares and the frame to look at; what counts and what to do, the first time
    assert r.noticed() == [
        f"Desktop: the picture is mostly empty at #open-1, #claim-1, #claim-2, #foot-1 and #foot-2: "
        f"{shares(r.visits['desktop'])} of it shows something {_EMPTY_RULE} Look at desktop_b04.jpg.",
        f"Phone: the picture is mostly empty at #open-1, #claim-1, #claim-2, #foot-1 and #foot-2: "
        f"{shares(r.visits['phone'])} of it shows something. Look at phone_b04.jpg."], text
    assert ": nothing broken, 2 things a viewer would notice." in text.splitlines()[0] and "are not named" not in text
    assert json.loads((tmp_path / "out-bare" / "report.json").read_text())["visits"]["phone"]["beats"][0]["ground"] > 0.8
    # the same deck with a slab beside each beat's block: a fifth of the frame more, and nothing is said
    r = _deck_check(tmp_path, "filled")
    assert r.broken() == [] and r.noticed() == [], r.text()
    d = r.visits["desktop"]
    assert all(0.23 < b.content < 0.30 and b.ground > 0.8 for b in d.beats), [(b.content, b.ground) for b in d.beats]
    assert "mostly empty" not in r.text() and "are not named" not in r.text()
    assert not any(flagged for _, _, flagged in sc.film_tiles(d, r.film["form"], r.film["treatment"]))


@pytest.mark.browser
@pytest.mark.parametrize("mode", ["film", "print"])
def test_the_same_frames_are_a_measure_in_a_film_and_in_a_print(tmp_path, mode):
    """A film's picture is a shot, and a lamp in a dark frame is one; a print in flat inks, dots or characters makes
    its own share of the frame (the skill's own deck shows 17 to 54 % in its paper theme and, the same frames, 1 to
    54 % as a poster). There the share stays the measure it was. On a dark ground too: the deck page as it stands,
    in ``test_a_well_made_deck_is_read_slide_by_slide_and_nothing_is_named``."""
    r = _deck_check(tmp_path, mode)
    text = r.text()
    d = r.visits["desktop"]
    assert r.broken() == [] and r.noticed() == [], text
    assert all(0.025 < b.content < 0.07 and b.ground > 0.8 for b in d.beats), [(b.content, b.ground) for b in d.beats]
    assert not any(flagged for _, _, flagged in sc.film_tiles(d, r.film["form"], r.film["treatment"]))
    assert "- Desktop 1440x900: 5 of 5 beats photographed" in text and "per beat: open " in text
    if mode == "film":       # nothing is said of a film's shares but the shares
        assert r.film["form"] == "film" and "- Story: 'Cloud', a film in the theme 'paper', treatment 'grade', " in text
        assert "are not named" not in text
    else:                    # a deck: the answer says why its frames are not named
        assert r.film["form"] == "deck" and r.film["treatment"] == "poster"
        assert ("- Frames that show under 10% (desktop 5 beats) are not named in this print (treatment 'poster'): a "
                "tenth is the bar for a picture in continuous tone ('grade'), and a print in flat inks, dots or "
                "characters makes its own share of the frame. Look at them on the contact sheets.") in text
