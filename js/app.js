// =========================================================
// app.js — Main controller: wires all modules together
// =========================================================

import { validatePattern, validateString } from './core/validator.js';
import { match } from './core/matcher.js';
import { buildSteps } from './core/stepEngine.js';
import { showToast } from './ui/toast.js';
import {
  renderResult, hideResult,
  renderDPTable, renderStringSpans,
  renderStepDescription,
} from './ui/renderer.js';
import { Visualizer } from './ui/visualizer.js';
import { HistoryPanel } from '../components/HistoryPanel.js';
import { RESULT, TIMING, EXAMPLES, THEME_KEY } from './utils/constants.js';
import { lsGet, lsSet, debounce } from './utils/helpers.js';

// ── State ─────────────────────────────────────────────────

let currentP = '';
let currentQ = '';
let currentSteps = [];
const visualizer = new Visualizer();

// ── DOM References ────────────────────────────────────────

const inputP       = document.getElementById('input-p');
const inputQ       = document.getElementById('input-q');
const matchBtn     = document.getElementById('btn-match');
const clearBtn     = document.getElementById('btn-clear');
const themeToggle  = document.getElementById('theme-toggle');
const speedSlider  = document.getElementById('speed-slider');
const speedLabel   = document.getElementById('speed-label');
const btnPlay      = document.getElementById('btn-play');
const btnPause     = document.getElementById('btn-pause');
const btnNext      = document.getElementById('btn-next');
const btnPrev      = document.getElementById('btn-prev');
const btnReset     = document.getElementById('btn-reset');
const clearHistory = document.getElementById('btn-clear-history');

// ── History Panel ─────────────────────────────────────────

const history = new HistoryPanel((p, q) => {
  inputP.value = p;
  inputQ.value = q;
  runMatch();
  // scroll to input
  document.getElementById('input-section')?.scrollIntoView({ behavior: 'smooth' });
});

// ── Theme ─────────────────────────────────────────────────

function initTheme() {
  const saved = lsGet(THEME_KEY);
  if (saved === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
    themeToggle.setAttribute('aria-pressed', 'false');
  } else {
    document.documentElement.removeAttribute('data-theme');
    themeToggle.setAttribute('aria-pressed', 'true');
  }
}

function toggleTheme() {
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  if (isLight) {
    document.documentElement.removeAttribute('data-theme');
    lsSet(THEME_KEY, 'dark');
    themeToggle.setAttribute('aria-pressed', 'true');
  } else {
    document.documentElement.setAttribute('data-theme', 'light');
    lsSet(THEME_KEY, 'light');
    themeToggle.setAttribute('aria-pressed', 'false');
  }
}

// ── Input Validation Feedback ─────────────────────────────

function updatePFeedback() {
  const val = inputP.value.trim().toUpperCase();
  inputP.value = inputP.value.toUpperCase();
  const counter = document.getElementById('counter-p');
  if (counter) counter.textContent = val.length;

  const indicator = document.getElementById('indicator-p');
  if (!indicator) return;

  if (!val) {
    indicator.className = 'input-indicator';
    indicator.textContent = '';
    return;
  }
  const { valid, error } = validateString(val);
  indicator.className = `input-indicator ${valid ? 'input-indicator--valid' : 'input-indicator--invalid'}`;
  indicator.textContent = valid ? '✅' : '❌';
  indicator.title = error;
}

function updateQFeedback() {
  const val = inputQ.value.trim().toUpperCase();
  inputQ.value = inputQ.value.toUpperCase();
  const counter = document.getElementById('counter-q');
  if (counter) counter.textContent = val.length;

  const indicator = document.getElementById('indicator-q');
  if (!indicator) return;

  if (!val) {
    indicator.className = 'input-indicator';
    indicator.textContent = '';
    return;
  }
  const { valid, error } = validatePattern(val);
  indicator.className = `input-indicator ${valid ? 'input-indicator--valid' : 'input-indicator--warning'}`;
  indicator.textContent = valid ? '✅' : '⚠️';
  indicator.title = error;
}

// ── Core Match Runner ─────────────────────────────────────

function runMatch() {
  const P = inputP.value.trim().toUpperCase();
  const Q = inputQ.value.trim().toUpperCase();

  if (!P || !Q) {
    showToast('Please fill in both fields.', 'warning');
    return;
  }

  // Validate string P
  const pVal = validateString(P);
  if (!pVal.valid) {
    showToast(pVal.error, 'error');
    return;
  }

  // Validate pattern Q
  const qVal = validatePattern(Q);
  if (!qVal.valid) {
    renderResult(RESULT.INVALID, P, Q, qVal.error);
    history.add(P, Q, RESULT.INVALID);
    showToast('Invalid pattern: ' + qVal.error, 'warning');
    resetStepViewer();
    return;
  }

  // Run algorithm
  const { result, dpTable } = match(P, Q);
  currentP = P;
  currentQ = Q;

  renderResult(result, P, Q);
  history.add(P, Q, result);

  const msg = result === RESULT.TRUE
    ? `✅ Match found! "${P}" matches "${Q}"`
    : `❌ No match. "${P}" does not match "${Q}"`;
  showToast(msg, result === RESULT.TRUE ? 'success' : 'error');

  // Build steps for visualizer
  currentSteps = buildSteps(P, Q);
  visualizer.load(currentSteps);

  // Render initial DP table (fully filled)
  renderStringSpans(P, Q);
  renderDPTable(dpTable, P, Q);
  renderStepDescription(null, 0, currentSteps.length);

  // Scroll to result
  document.getElementById('result-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetStepViewer() {
  visualizer.reset();
  const container = document.getElementById('dp-table-container');
  if (container) container.innerHTML = '<div class="dp-empty">Run a match to see the DP table.</div>';
  document.getElementById('viz-p-string')?.replaceChildren();
  document.getElementById('viz-q-string')?.replaceChildren();
  renderStepDescription(null, 0, 0);
}

// ── Step Visualizer Controls ─────────────────────────────

visualizer.onStepChange((step, current, total) => {
  if (step) {
    renderDPTable(step.dpSnapshot, currentP, currentQ, step.i, step.j);
  }
  renderStepDescription(step, current, total);
  updateStepControlState();
});

function updateStepControlState() {
  if (btnNext)  btnNext.disabled  = visualizer.isAtEnd();
  if (btnPrev)  btnPrev.disabled  = visualizer.isAtStart() || visualizer.currentIndex < 0;
  if (btnReset) btnReset.disabled = visualizer.currentIndex < 0 && !visualizer.isPlaying();
}

function getSpeedMs() {
  // slider 1–3: slow, normal, fast
  const v = parseInt(speedSlider?.value || '2', 10);
  return v === 1 ? TIMING.STEP_SLOW : v === 3 ? TIMING.STEP_FAST : TIMING.STEP_NORMAL;
}

// ── Examples ──────────────────────────────────────────────

function renderExamples() {
  const grid = document.getElementById('examples-grid');
  if (!grid) return;

  grid.innerHTML = EXAMPLES.map((ex, i) => {
    const resultGuess = ex.q.startsWith('+') || ex.q.includes('++')
      ? '⚠️ INVALID'
      : '–';
    return `
      <button class="example-card" data-index="${i}" id="example-card-${i}">
        <div class="example-card__top">
          <span class="example-label">P</span>
          <code class="example-code">${ex.p}</code>
          <span class="example-sep">↔</span>
          <span class="example-label">Q</span>
          <code class="example-code">${ex.q}</code>
        </div>
        <div class="example-card__desc">${ex.label}</div>
      </button>
    `;
  }).join('');

  grid.querySelectorAll('.example-card').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.index, 10);
      const ex = EXAMPLES[idx];
      inputP.value = ex.p;
      inputQ.value = ex.q;
      updatePFeedback();
      updateQFeedback();
      runMatch();
      document.getElementById('input-section')?.scrollIntoView({ behavior: 'smooth' });
    });
  });
}

// ── Event Listeners ───────────────────────────────────────

function init() {
  initTheme();
  renderExamples();
  updateStepControlState();

  // Inputs
  inputP?.addEventListener('input', debounce(updatePFeedback, 200));
  inputQ?.addEventListener('input', debounce(updateQFeedback, 200));

  // Force uppercase on keypress
  [inputP, inputQ].forEach(el => {
    el?.addEventListener('keypress', e => {
      // Let the input handler do the uppercase conversion
    });
  });

  // Match button
  matchBtn?.addEventListener('click', () => {
    matchBtn.classList.add('btn--loading');
    setTimeout(() => {
      runMatch();
      matchBtn.classList.remove('btn--loading');
    }, 120);
  });

  // Enter key to match
  [inputP, inputQ].forEach(el => {
    el?.addEventListener('keydown', e => {
      if (e.key === 'Enter') runMatch();
    });
  });

  // Clear button
  clearBtn?.addEventListener('click', () => {
    inputP.value = '';
    inputQ.value = '';
    updatePFeedback();
    updateQFeedback();
    hideResult();
    resetStepViewer();
  });

  // Theme toggle
  themeToggle?.addEventListener('click', toggleTheme);

  // Speed slider
  speedSlider?.addEventListener('input', () => {
    const ms = getSpeedMs();
    visualizer.setSpeed(ms);
    const labels = { 1: 'Slow', 2: 'Normal', 3: 'Fast' };
    if (speedLabel) speedLabel.textContent = labels[speedSlider.value] || 'Normal';
  });

  // Step controls
  btnPlay?.addEventListener('click', () => {
    if (visualizer.isPlaying()) {
      visualizer.pause();
    } else {
      visualizer.setSpeed(getSpeedMs());
      visualizer.play();
    }
    updateStepControlState();
  });

  btnNext?.addEventListener('click', () => {
    visualizer.next();
    updateStepControlState();
  });

  btnPrev?.addEventListener('click', () => {
    visualizer.prev();
    updateStepControlState();
  });

  btnReset?.addEventListener('click', () => {
    visualizer.reset();
    if (currentP && currentQ) {
      const { dpTable } = match(currentP, currentQ);
      renderDPTable(dpTable, currentP, currentQ);
    }
    renderStepDescription(null, 0, currentSteps.length);
    updateStepControlState();
  });

  // Clear history
  clearHistory?.addEventListener('click', () => {
    history.clear();
    showToast('History cleared.', 'info');
  });

  // Hero scroll CTA
  document.getElementById('hero-cta')?.addEventListener('click', () => {
    document.getElementById('input-section')?.scrollIntoView({ behavior: 'smooth' });
  });
}

// ── Boot ──────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', init);
