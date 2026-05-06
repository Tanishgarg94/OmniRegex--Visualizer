// =========================================================
// HistoryPanel.js — localStorage match history component
// =========================================================

import { lsGet, lsSet, formatTimestamp } from '../utils/helpers.js';
import { HISTORY_KEY, MAX_HISTORY, RESULT } from '../utils/constants.js';

/**
 * Manages the match history panel backed by localStorage.
 */
export class HistoryPanel {
  constructor(onRerun) {
    this._onRerun = onRerun; // callback(p, q) when user clicks a history entry
    this._entries = lsGet(HISTORY_KEY) || [];
    this._render();
  }

  /**
   * Add a new match entry to history.
   * @param {string} p
   * @param {string} q
   * @param {string} result — RESULT.TRUE | RESULT.FALSE | RESULT.INVALID
   */
  add(p, q, result) {
    const entry = {
      p, q, result,
      timestamp: new Date().toISOString(),
    };
    // Remove duplicates (same p+q)
    this._entries = this._entries.filter(e => !(e.p === p && e.q === q));
    this._entries.unshift(entry);
    if (this._entries.length > MAX_HISTORY) {
      this._entries = this._entries.slice(0, MAX_HISTORY);
    }
    lsSet(HISTORY_KEY, this._entries);
    this._render();
  }

  /** Clear all history */
  clear() {
    this._entries = [];
    lsSet(HISTORY_KEY, []);
    this._render();
  }

  // ── Private ───────────────────────────────────────────

  _render() {
    const panel = document.getElementById('history-list');
    const emptyState = document.getElementById('history-empty');
    const countBadge = document.getElementById('history-count');

    if (!panel) return;

    if (countBadge) countBadge.textContent = this._entries.length;

    if (this._entries.length === 0) {
      panel.innerHTML = '';
      if (emptyState) emptyState.style.display = 'flex';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';

    panel.innerHTML = this._entries.map((entry, i) => {
      const { badge, glow } = resultMeta(entry.result);
      const ts = formatTimestamp(new Date(entry.timestamp));
      return `
        <div class="history-item history-item--${entry.result.toLowerCase()}" 
             data-index="${i}" 
             role="button" 
             tabindex="0"
             title="Click to re-run this match">
          <div class="history-item__main">
            <span class="history-badge ${glow}">${badge}</span>
            <div class="history-item__strings">
              <span class="history-label">P:</span>
              <code class="history-code">${escHtml(entry.p)}</code>
              <span class="history-sep">↔</span>
              <span class="history-label">Q:</span>
              <code class="history-code">${escHtml(entry.q)}</code>
            </div>
          </div>
          <div class="history-item__meta">
            <span class="history-ts">${ts}</span>
            <svg class="history-replay-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.89"/>
            </svg>
          </div>
        </div>
      `;
    }).join('');

    // Event delegation
    panel.querySelectorAll('.history-item').forEach(el => {
      const handler = () => {
        const idx = parseInt(el.dataset.index, 10);
        const entry = this._entries[idx];
        if (entry && this._onRerun) this._onRerun(entry.p, entry.q);
      };
      el.addEventListener('click', handler);
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') handler(); });
    });
  }
}

function resultMeta(result) {
  switch (result) {
    case RESULT.TRUE:    return { badge: '✅ TRUE',           glow: 'history-badge--true'    };
    case RESULT.FALSE:   return { badge: '❌ FALSE',          glow: 'history-badge--false'   };
    case RESULT.INVALID: return { badge: '⚠️ INVALID',        glow: 'history-badge--invalid' };
    default:             return { badge: result,              glow: '' };
  }
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
