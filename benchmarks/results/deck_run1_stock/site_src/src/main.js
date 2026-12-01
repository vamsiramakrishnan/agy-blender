import './styles/main.css';
import { SCENES, BEATS } from './data/deck.js';
import { StageEngine } from './stage/StageEngine.js';

const appEl = document.getElementById('app');
const canvasEl = document.getElementById('stage');
const loaderEl = document.getElementById('loader');
const fallbackEl = document.getElementById('webgl-fallback');

const sceneCounterEl = document.getElementById('scene-counter');
const claimLayerEl = document.getElementById('claim-layer');
const claimInnerEl = claimLayerEl.querySelector('.claim-inner');
const claimKickerEl = document.getElementById('claim-kicker');
const claimTitleEl = document.getElementById('claim-title');
const claimSubEl = document.getElementById('claim-sub');
const tapHintEl = document.getElementById('tap-hint');

const handleMotifEl = document.getElementById('handle-motif');
const motifTextEl = document.getElementById('motif-text');
const beatPipsEl = document.getElementById('beat-pips');
const progressFillEl = document.getElementById('progress-fill');

const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnNotes = document.getElementById('btn-notes');
const btnNotesClose = document.getElementById('btn-notes-close');
const btnAuto = document.getElementById('btn-auto');
const btnOverview = document.getElementById('btn-overview');
const btnOverviewClose = document.getElementById('btn-overview-close');

const notesDrawerEl = document.getElementById('notes-drawer');
const notesBeatTagEl = document.getElementById('notes-beat-tag');
const notesTextEl = document.getElementById('notes-text');
const overviewDrawerEl = document.getElementById('overview-drawer');
const overviewListEl = document.getElementById('overview-list');

const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;

let currentBeatIndex = 0;
let notesOpen = false;
let overviewOpen = false;
let autoPlay = false;
let autoTimer = null;
let stage = null;

function isWebGLSupported() {
  try {
    const test = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (test.getContext('webgl2') || test.getContext('webgl')));
  } catch {
    return false;
  }
}

function parseHashToBeatIndex() {
  const hash = window.location.hash.replace(/^#/, '').trim();
  if (!hash) return 0;
  // Support #s2-b3 or #2.3 or #s2
  const mFull = hash.match(/^s?(\d+)[-.]b?(\d+)$/i);
  if (mFull) {
    const s = parseInt(mFull[1], 10) - 1;
    const b = parseInt(mFull[2], 10) - 1;
    const idx = BEATS.findIndex((item) => item.sceneIndex === s && item.beatInScene === b);
    if (idx >= 0) return idx;
  }
  const mScene = hash.match(/^s?(\d+)$/i);
  if (mScene) {
    const s = parseInt(mScene[1], 10) - 1;
    const idx = BEATS.findIndex((item) => item.sceneIndex === s && item.beatInScene === 0);
    if (idx >= 0) return idx;
  }
  return 0;
}

function buildOverviewMenu() {
  overviewListEl.innerHTML = '';
  SCENES.forEach((sc) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'overview-item';
    btn.dataset.sceneIndex = String(sc.index);
    btn.innerHTML = `
      <span class="overview-num">${String(sc.index + 1).padStart(2, '0')}</span>
      <span class="overview-name">${sc.name}</span>
      <code class="overview-handle">${sc.summaryHandle}</code>
    `;
    btn.addEventListener('click', () => {
      const idx = BEATS.findIndex((b) => b.sceneIndex === sc.index && b.beatInScene === 0);
      setOverviewOpen(false);
      if (idx >= 0) goToIndex(idx, false);
    });
    li.appendChild(btn);
    overviewListEl.appendChild(li);
  });
}

function renderBeatPips(sceneIdx, beatInScene) {
  const beatsInThisScene = BEATS.filter((b) => b.sceneIndex === sceneIdx);
  beatPipsEl.innerHTML = '';
  beatsInThisScene.forEach((b) => {
    const pip = document.createElement('span');
    pip.className = 'beat-pip' + (b.beatInScene === beatInScene ? ' is-active' : '');
    beatPipsEl.appendChild(pip);
  });
}

function updateUI(beatIndex) {
  const beat = BEATS[beatIndex];
  const sceneMeta = SCENES[beat.sceneIndex];

  appEl.dataset.theme = sceneMeta.theme;
  sceneCounterEl.textContent = `${String(beat.sceneIndex + 1).padStart(2, '0')} / ${String(SCENES.length).padStart(2, '0')}`;

  claimLayerEl.dataset.placement = beat.placement;
  claimKickerEl.textContent = beat.kicker || '';
  claimTitleEl.innerHTML = beat.title;
  claimSubEl.textContent = beat.sub || '';

  // Trigger clean typographic entrance
  claimInnerEl.classList.remove('is-entering');
  void claimInnerEl.offsetWidth;
  claimInnerEl.classList.add('is-entering');

  // Hide tap hint after beat 0
  tapHintEl.classList.toggle('is-hidden', beatIndex > 0);

  // Update recurring bottom-right Straitjacket handle motif
  handleMotifEl.dataset.state = beat.tagState || 'neutral';
  motifTextEl.textContent = beat.handleTag;

  // Update speaker notes content
  notesBeatTagEl.textContent = `SCENE ${beat.sceneIndex + 1} · BEAT ${beat.id} — ${sceneMeta.name.toUpperCase()}`;
  notesTextEl.textContent = beat.notes;

  // Step buttons & beat pips & progress bar
  btnPrev.disabled = beatIndex === 0;
  btnNext.disabled = beatIndex === BEATS.length - 1;
  renderBeatPips(beat.sceneIndex, beat.beatInScene);

  const pct = ((beatIndex + 1) / BEATS.length) * 100;
  progressFillEl.style.width = `${pct.toFixed(2)}%`;

  // Highlight active scene in overview
  overviewListEl.querySelectorAll('.overview-item').forEach((el) => {
    el.classList.toggle('is-current', Number(el.dataset.sceneIndex) === beat.sceneIndex);
  });

  // Update URL hash cleanly without creating junk history loops
  const targetHash = `#s${beat.sceneIndex + 1}-b${beat.beatInScene + 1}`;
  if (window.location.hash !== targetHash) {
    history.replaceState(null, '', targetHash);
  }
}

function goToIndex(nextIndex, immediate = false) {
  const clamped = Math.max(0, Math.min(BEATS.length - 1, nextIndex));
  const beat = BEATS[clamped];
  const sceneMeta = SCENES[beat.sceneIndex];
  currentBeatIndex = clamped;

  updateUI(clamped);

  if (stage) {
    stage.goToBeat(beat.sceneIndex, beat.beatInScene, sceneMeta.cut, immediate);
  }

  if (autoPlay) {
    scheduleAutoNext();
  }
}

function nextBeat() {
  if (currentBeatIndex < BEATS.length - 1) {
    goToIndex(currentBeatIndex + 1, false);
  } else if (autoPlay) {
    setAutoPlay(false);
  }
}

function prevBeat() {
  if (currentBeatIndex > 0) {
    goToIndex(currentBeatIndex - 1, false);
  }
}

function setNotesOpen(open) {
  notesOpen = open;
  appEl.classList.toggle('notes-open', open);
  notesDrawerEl.classList.toggle('is-open', open);
  notesDrawerEl.setAttribute('aria-hidden', String(!open));
  btnNotes.setAttribute('aria-pressed', String(open));
}

function setOverviewOpen(open) {
  overviewOpen = open;
  overviewDrawerEl.classList.toggle('is-open', open);
  overviewDrawerEl.setAttribute('aria-hidden', String(!open));
}

function scheduleAutoNext() {
  clearTimeout(autoTimer);
  if (!autoPlay) return;
  if (currentBeatIndex >= BEATS.length - 1) {
    setAutoPlay(false);
    return;
  }
  // ~10.5 seconds per beat × 27 beats ≈ 4m 45s talk pacing
  autoTimer = setTimeout(() => {
    nextBeat();
  }, 10500);
}

function setAutoPlay(enabled) {
  autoPlay = enabled;
  btnAuto.setAttribute('aria-pressed', String(enabled));
  clearTimeout(autoTimer);
  if (enabled) {
    if (currentBeatIndex >= BEATS.length - 1) {
      goToIndex(0, false);
    } else {
      scheduleAutoNext();
    }
  }
}

function bindEvents() {
  btnPrev.addEventListener('click', (e) => {
    e.stopPropagation();
    prevBeat();
  });

  btnNext.addEventListener('click', (e) => {
    e.stopPropagation();
    nextBeat();
  });

  btnNotes.addEventListener('click', (e) => {
    e.stopPropagation();
    setNotesOpen(!notesOpen);
  });

  btnNotesClose.addEventListener('click', (e) => {
    e.stopPropagation();
    setNotesOpen(false);
  });

  btnAuto.addEventListener('click', (e) => {
    e.stopPropagation();
    setAutoPlay(!autoPlay);
  });

  btnOverview.addEventListener('click', (e) => {
    e.stopPropagation();
    setOverviewOpen(!overviewOpen);
  });

  btnOverviewClose.addEventListener('click', (e) => {
    e.stopPropagation();
    setOverviewOpen(false);
  });

  overviewDrawerEl.addEventListener('click', (e) => {
    if (e.target === overviewDrawerEl) setOverviewOpen(false);
  });

  // Tap / click on the 3D stage: left 30% goes back, right 70% advances
  let touchStartX = 0;
  let touchStartY = 0;
  let handledBySwipe = false;

  canvasEl.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        handledBySwipe = false;
      }
    },
    { passive: true },
  );

  canvasEl.addEventListener(
    'touchend',
    (e) => {
      if (overviewOpen) return;
      if (e.changedTouches.length === 1) {
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.3) {
          handledBySwipe = true;
          if (dx < 0) nextBeat();
          else prevBeat();
        }
      }
    },
    { passive: true },
  );

  canvasEl.addEventListener('click', (e) => {
    if (handledBySwipe) {
      handledBySwipe = false;
      return;
    }
    if (overviewOpen) return;
    const rect = canvasEl.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    if (relX < 0.28) prevBeat();
    else nextBeat();
  });

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;

    if (e.key === 'Escape') {
      if (overviewOpen) setOverviewOpen(false);
      else if (notesOpen) setNotesOpen(false);
      return;
    }

    if (overviewOpen) return;

    switch (e.key) {
      case 'ArrowRight':
      case ' ':
      case 'PageDown':
      case 'Enter':
        e.preventDefault();
        nextBeat();
        break;
      case 'ArrowLeft':
      case 'PageUp':
      case 'Backspace':
        e.preventDefault();
        prevBeat();
        break;
      case 'Home':
        e.preventDefault();
        goToIndex(0, false);
        break;
      case 'End':
        e.preventDefault();
        goToIndex(BEATS.length - 1, false);
        break;
      case 'n':
      case 'N':
        e.preventDefault();
        setNotesOpen(!notesOpen);
        break;
      case 'a':
      case 'A':
        e.preventDefault();
        setAutoPlay(!autoPlay);
        break;
      case 'g':
      case 'G':
        e.preventDefault();
        setOverviewOpen(!overviewOpen);
        break;
      default:
        if (e.key >= '1' && e.key <= '9') {
          const sIdx = Number(e.key) - 1;
          const idx = BEATS.findIndex((b) => b.sceneIndex === sIdx && b.beatInScene === 0);
          if (idx >= 0) goToIndex(idx, false);
        }
        break;
    }
  });

  window.addEventListener('hashchange', () => {
    const idx = parseHashToBeatIndex();
    if (idx !== currentBeatIndex) {
      goToIndex(idx, false);
    }
  });
}

async function boot() {
  buildOverviewMenu();
  bindEvents();

  if (!isWebGLSupported()) {
    loaderEl.classList.add('is-done');
    fallbackEl.classList.remove('hidden');
    return;
  }

  try {
    stage = new StageEngine(canvasEl, reducedMotion);
    await stage.init();

    const startIdx = parseHashToBeatIndex();
    goToIndex(startIdx, true);

    // Expose tiny test hook for automated verification / presenter tools
    window.__DECK__ = {
      getBeatCount: () => BEATS.length,
      getSceneCount: () => SCENES.length,
      getCurrent: () => ({ index: currentBeatIndex, ...BEATS[currentBeatIndex] }),
      goTo: (idx, immediate = true) => goToIndex(idx, immediate),
      setNotes: (open) => setNotesOpen(open),
      setOverview: (open) => setOverviewOpen(open),
    };

    requestAnimationFrame(() => {
      loaderEl.classList.add('is-done');
    });
  } catch (err) {
    console.error('Stage initialization failed:', err);
    loaderEl.classList.add('is-done');
    fallbackEl.classList.remove('hidden');
  }
}

boot();
