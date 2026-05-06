// =========================================================
// helpers.js — Utility functions
// =========================================================

/**
 * Formats a Date object as a readable timestamp string.
 * @param {Date} date
 * @returns {string}
 */
export function formatTimestamp(date = new Date()) {
  return date.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

/**
 * Debounce: returns a function that delays invoking `fn` until
 * after `delay` ms have elapsed since the last call.
 * @param {Function} fn
 * @param {number} delay
 * @returns {Function}
 */
export function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Clamps a number between min and max.
 */
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Generates a short unique id.
 */
export function uid() {
  return Math.random().toString(36).slice(2, 9);
}

/**
 * Deep-clone a plain object / array using JSON.
 */
export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Wraps each character in `str` in a <span> element
 * with a given class prefix and index attribute.
 * @param {string} str
 * @param {string} cls  — CSS class prefix
 * @returns {string}  — HTML string
 */
export function charSpans(str, cls) {
  return [...str]
    .map((ch, i) => `<span class="${cls}-char" data-index="${i}">${ch}</span>`)
    .join('');
}

/**
 * Safe localStorage get (returns null on error).
 */
export function lsGet(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}

/**
 * Safe localStorage set (silently fails on quota error).
 */
export function lsSet(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* quota exceeded */ }
}
