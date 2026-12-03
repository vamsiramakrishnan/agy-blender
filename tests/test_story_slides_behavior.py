"""Exercise the poses in three.js and the two authored examples in the real story player."""
import shutil
import subprocess

import pytest

from test_story_slides_stage import THEMES, _differs, _frame, _go, _same, _shown, _theme
from test_story_slides_starter import DESKTOP, PHONE, REPO, SKILL, Page, _project, _vite_build, browser  # noqa: F401


def test_behavior_mechanism_transforms(tmp_path):
    project = _project(tmp_path)
    script = shutil.copy(REPO / "tests/fixtures/story_behavior.mjs", project)
    subprocess.run(["node", "--test", script], cwd=project, check=True, timeout=30)


@pytest.fixture(scope="module")
def behavior(tmp_path_factory):
    return _vite_build(_project(tmp_path_factory.mktemp("behavior"), SKILL / "examples/behavior"))


@pytest.mark.browser
@pytest.mark.parametrize("viewport", [DESKTOP, PHONE], ids=["desktop", "phone"])
def test_each_behavior_survives_seeking_and_fits_the_frame(browser, behavior, viewport):
    p = Page(browser, behavior, viewport=viewport)
    try:
        assert p.open()["mode"] == "webgl"
        for scene in ("failover", "marble"):
            frames = []
            for beat in range(3):
                frame, info = _go(p, scene, beat)
                assert _shown(frame) > 0.10, (scene, beat, _shown(frame))
                assert info["calls"] < 80 and info["triangles"] < 300_000, info
                frames.append(frame)
            assert all(_differs(a, b) > 0.001 for a, b in zip(frames, frames[1:])), scene
            # Reverse into the middle of the action, leave for another scene and land directly on it.
            p.page.evaluate(f"__story.at('{scene}', 2, 0.5, 0)")
            half = _frame(p)
            assert all(_differs(half, f) > 0.0005 for f in frames[1:]), scene
            _go(p, 'marble' if scene == 'failover' else 'failover', 0)
            p.page.evaluate(f"__story.at('{scene}', 2, 0.5, 0)")
            assert _same(_frame(p), half)
            assert _same(_go(p, scene, 0)[0], frames[0])
        assert p.messages == []
    finally:
        p.close()


@pytest.mark.browser
def test_behavior_hash_back_and_themes_under_reduced_motion(browser, behavior):
    p = Page(browser, behavior, reduced_motion="reduce")
    try:
        assert p.open(hash="#marble-3")["info"]["beat"] == 2
        end = _frame(p)
        p.page.keyboard.press("ArrowLeft")
        p.page.wait_for_function("() => __story.info().beat === 1")
        assert _differs(end, _frame(p)) > 0.001
        p.page.keyboard.press("ArrowRight")
        p.page.wait_for_function("() => __story.info().beat === 2")
        assert not p.info()["playing"] and _same(end, _frame(p))
        draws = p.info()["frames"]
        p.page.wait_for_timeout(180)
        assert draws == p.info()["frames"]
        for theme in THEMES[1:]:
            assert _theme(p, theme)["theme"] == theme
            for scene in ("marble", "failover"):
                frame, info = _go(p, scene, 2)
                assert _shown(frame) > 0.01 and info["calls"] < 80
        _theme(p, "paper")
        assert _same(_go(p, "marble", 2)[0], end)
        assert p.messages == []
    finally:
        p.close()
