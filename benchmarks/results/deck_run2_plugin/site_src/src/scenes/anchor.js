// anchor.js: Station 4 — Content Anchors That Survive Edits.
// Beat 0: Live repo:m.py with def beta() at L4:5 and a bare line pointer beside it.
// Beat 1: Two imports insert at top -> lines physically shift down 2 rows; bare L4:5 stays bolted and silently lies.
// Beat 2: Content anchor @07407f1c glides smoothly down to L6:7, locking onto the moved function.
// Beat 3 (swap): 1,920-lookup benchmark pillar rises: 1,452 relocated, 2 verified, 466 refused, 0 wrong answers.
export default {
  id: 'anchor',
  world: 'bench',
  ambient: true,
  beats: [
    { dur: 3.8, hold: 5 },
    { dur: 4.2, hold: 5 },
    { dur: 4.2, hold: 5 },
    { dur: 4.4, hold: 6 },
  ],
  create(kit, w) {
    const from = kit.view(), to = kit.view();
    return {
      update(s) {
        w.rig.cover(48.5, 1.5, 0, 15);
        w.busShader.uniforms.uTime.value = s.t;

        const pShow = s.k(0, 0.15, 2.5);
        const pShift = s.k(1, 0.3, 3.0);
        const pReloc = s.k(2, 0.3, 3.0);
        const pStats = s.k(3, 0.2, 3.2);

        w.busShader.uniforms.uProgress.value = 0.60 + 0.08 * pReloc + 0.04 * pStats;

        // Original 6 lines of repo:m.py grow on Beat 0, shift down 2 rows on Beat 1
        w.mpyLines.grow(pShow);
        w.mpyLines.shift(0, 2, pShift);
        // Highlight def beta() / return 2 (indices 3 & 4)
        w.mpyLines.mark([3, 4], s.beat >= 2 ? 1 : 0.65 * pShow);

        // Two inserted imports slide in at the top on Beat 1
        w.insertLines.group.visible = s.beat >= 1 && pShift > 0.15;
        w.insertLines.grow(s.k(1, 0.5, 2.6));

        // Bare pointer stays stuck at old L4:5 -> flips to crimson WRONG CODE on Beat 1, dims/hides on Beat 3
        w.barePtr.visible = s.beat <= 2;
        w.barePtr.position.y = w.yL45;
        w.bareOkTag.visible = s.beat === 0;
        w.bareTag.visible = s.beat >= 1 && pShift > 0.4;

        // Content anchor @07407f1c glides from yL45 to yL67 on Beat 2!
        w.anchorPtr.visible = s.beat >= 2 && s.beat < 3;
        w.anchorPtr.position.y = w.yL45 + (w.yL67 - w.yL45) * pReloc;
        w.anchorTag.visible = pReloc > 0.2;

        // Beat 3: 1,920-lookup outcome pillar rises beside m.py
        w.driftGroup.visible = s.beat >= 3 && pStats > 0.05;
        w.driftStack.grow(pStats);

        w.setTicket(48.0 + 1.2 * pReloc, 3, 0.04 * Math.sin(s.t * 2.4));

        // Smooth camera pull back on Beat 3 to frame both m.py and the 1,920-lookup pillar
        w.views.anchor(from, s.aspect);
        w.views.anchorWide(to, s.aspect);
        kit.move(w.camera, from, to, pStats);
        w.camera.position.x += s.pointer.x * 0.25;
        w.camera.position.y -= s.pointer.y * 0.14;
      },
    };
  },
};
