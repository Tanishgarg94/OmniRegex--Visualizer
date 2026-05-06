// =========================================================
// toast.js — Floating notification system
// =========================================================

import { TIMING } from '../utils/constants.js';
import { uid } from '../utils/helpers.js';

let container = null;

function ensureContainer() {
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.setAttribute('aria-live', 'polite');
    document.body.appendChild(container);
  }
}

/**
 * Show a floating toast notification.
 *
 * @param {string} message  — text to display
 * @param {'success'|'error'|'warning'|'info'} type
 * @param {number} [duration]  — ms before auto-dismiss
 */
export function showToast(message, type = 'info', duration = TIMING.TOAST_DURATION) {
  ensureContainer();

  const id = uid();
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.id = `toast-${id}`;
  toast.setAttribute('role', 'alert');

  const icons = {
    success: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>`,
    error:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    warning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    info:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  };

  toast.innerHTML = `
    <span class="toast__icon">${icons[type] || icons.info}</span>
    <span class="toast__message">${message}</span>
    <button class="toast__close" aria-label="Dismiss" onclick="this.parentElement.remove()">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    </button>
  `;

  container.appendChild(toast);

  // Trigger enter animation
  requestAnimationFrame(() => {
    requestAnimationFrame(() => toast.classList.add('toast--visible'));
  });

  // Auto-dismiss
  const timer = setTimeout(() => dismissToast(toast), duration);
  toast.dataset.timer = timer;
}

function dismissToast(toast) {
  toast.classList.remove('toast--visible');
  toast.classList.add('toast--exiting');
  toast.addEventListener('transitionend', () => toast.remove(), { once: true });
}
