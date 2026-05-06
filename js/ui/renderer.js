// =========================================================
// renderer.js — DOM rendering (result card, DP table)
// =========================================================

import { RESULT } from '../utils/constants.js';
import { charSpans } from '../utils/helpers.js';

// ── Result Card ──────────────────────────────────────────

/**
 * Renders the result card with appropriate styling and explanation.
 *
 * @param {string} result   — RESULT.TRUE | RESULT.FALSE | RESULT.INVALID
 * @param {string} P
 * @param {string} Q
 * @param {string} [error]  — for INVALID result
 */
export function renderResult(result, P, Q, error = '') {
  const card = document.getElementById('result-card');
  const badge = document.getElementById('result-badge');
  const explanation = document.getElementById('result-explanation');
  const matchViz = document.getElementById('match-visualization');

  // Remove previous state classes
  card.className = 'result-card';
  card.classList.add(`result-card--${result.toLowerCase()}`);
  card.classList.add('result-card--visible');

  if (result === RESULT.TRUE) {
    badge.textContent = '✅ TRUE';
    badge.className = 'result-badge result-badge--true';
    explanation.textContent = `The string "${P}" fully matches the pattern "${Q}".`;
    renderMatchVisualization(P, Q, matchViz);
  } else if (result === RESULT.FALSE) {
    badge.textContent = '❌ FALSE';
    badge.className = 'result-badge result-badge--false';
    explanation.textContent = `The string "${P}" does not match the pattern "${Q}".`;
    matchViz.innerHTML = '';
  } else {
    badge.textContent = '⚠️ INVALID PATTERN';
    badge.className = 'result-badge result-badge--invalid';
    explanation.textContent = error || `The pattern "${Q}" is syntactically invalid.`;
    matchViz.innerHTML = '';
  }
}

/**
 * Hides the result card (reset state).
 */
export function hideResult() {
  const card = document.getElementById('result-card');
  card.className = 'result-card';
  card.classList.remove('result-card--visible');
}

/**
 * Renders highlighted character spans for the match visualization.
 */
function renderMatchVisualization(P, Q, container) {
  // Simple: show P chars all highlighted as "matched"
  const html = [...P].map((ch, i) =>
    `<span class="match-char match-char--matched" style="animation-delay:${i * 60}ms">${ch}</span>`
  ).join('');
  container.innerHTML = `
    <div class="match-viz-label">Matched String:</div>
    <div class="match-viz-chars">${html}</div>
  `;
}

// ── DP Table ─────────────────────────────────────────────

/**
 * Renders the DP table as an HTML grid.
 *
 * @param {boolean[][]} dpTable
 * @param {string} P
 * @param {string} Q
 * @param {number} [activeI]  — highlight row
 * @param {number} [activeJ]  — highlight col
 */
export function renderDPTable(dpTable, P, Q, activeI = -1, activeJ = -1) {
  const container = document.getElementById('dp-table-container');
  if (!container) return;

  const m = P.length;
  const n = Q.length;

  let html = '<table class="dp-table" id="dp-table"><thead><tr>';

  // Header row: empty + ε + Q chars
  html += '<th class="dp-th dp-th--corner"></th>';
  html += '<th class="dp-th dp-th--header">ε</th>';
  for (let j = 0; j < n; j++) {
    const isActive = activeJ === j + 1;
    html += `<th class="dp-th dp-th--header${isActive ? ' dp-th--active-col' : ''}">${escHtml(Q[j])}</th>`;
  }
  html += '</tr></thead><tbody>';

  // Rows: ε row + P chars
  for (let i = 0; i <= m; i++) {
    html += '<tr>';
    // Row header
    const rowLabel = i === 0 ? 'ε' : escHtml(P[i - 1]);
    const isActiveRow = activeI === i;
    html += `<th class="dp-th dp-th--header${isActiveRow ? ' dp-th--active-row' : ''}">${rowLabel}</th>`;

    for (let j = 0; j <= n; j++) {
      const val = dpTable[i][j];
      const isActive = i === activeI && j === activeJ;
      const cellClass = [
        'dp-td',
        val ? 'dp-td--true' : 'dp-td--false',
        isActive ? 'dp-td--active' : '',
      ].filter(Boolean).join(' ');
      html += `<td class="${cellClass}" data-i="${i}" data-j="${j}">${val ? 'T' : 'F'}</td>`;
    }

    html += '</tr>';
  }

  html += '</tbody></table>';
  container.innerHTML = html;

  // Scroll the active cell into view
  if (activeI >= 0 && activeJ >= 0) {
    const activeCell = container.querySelector('.dp-td--active');
    if (activeCell) {
      activeCell.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    }
  }
}

// ── String Visualizer ────────────────────────────────────

/**
 * Renders character spans for P and Q in the step visualizer.
 */
export function renderStringSpans(P, Q) {
  const pEl = document.getElementById('viz-p-string');
  const qEl = document.getElementById('viz-q-string');
  if (pEl) pEl.innerHTML = charSpans(P, 'viz-p');
  if (qEl) qEl.innerHTML = charSpans(Q, 'viz-q');
}

/**
 * Updates pointer highlight on P and Q.
 *
 * @param {number} pIndex  — index in P (-1 = none)
 * @param {number} qIndex  — index in Q (-1 = none)
 */
export function highlightPointers(pIndex, qIndex) {
  // Clear all
  document.querySelectorAll('.viz-p-char, .viz-q-char').forEach(el => {
    el.classList.remove('char--active', 'char--plus');
  });

  if (pIndex >= 0) {
    const pChar = document.querySelector(`.viz-p-char[data-index="${pIndex}"]`);
    if (pChar) pChar.classList.add('char--active');
  }
  if (qIndex >= 0) {
    const qChar = document.querySelector(`.viz-q-char[data-index="${qIndex}"]`);
    if (qChar) {
      qChar.classList.add('char--active');
      // If it's a '+', also highlight the preceding char
      if (qChar.textContent === '+' && qIndex > 0) {
        const prevQ = document.querySelector(`.viz-q-char[data-index="${qIndex - 1}"]`);
        if (prevQ) prevQ.classList.add('char--plus');
      }
    }
  }
}

// ── Step Description ─────────────────────────────────────

export function renderStepDescription(step, current, total) {
  const desc = document.getElementById('step-description');
  const counter = document.getElementById('step-counter');
  if (desc) desc.textContent = step ? step.decision : 'Press ▶ Play or ⏭ Next to start stepping through the algorithm.';
  if (counter) counter.textContent = step ? `Step ${current} / ${total}` : `0 / ${total}`;
}

// ── Utility ──────────────────────────────────────────────

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
