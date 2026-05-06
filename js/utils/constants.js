// =========================================================
// constants.js — App-wide constants
// =========================================================

export const COLORS = {
  TRUE: '#10B981',
  FALSE: '#EF4444',
  INVALID: '#F59E0B',
  ACCENT: '#7C3AED',
  BG_DARK: '#0D1117',
  CELL_ACTIVE: '#7C3AED',
  CELL_TRUE: '#10B981',
  CELL_FALSE: '#EF4444',
};

export const TIMING = {
  STEP_SLOW: 1200,
  STEP_NORMAL: 600,
  STEP_FAST: 200,
  TOAST_DURATION: 3500,
  ANIMATION_SHORT: 300,
  ANIMATION_LONG: 600,
};

export const HISTORY_KEY = 'regexMatcherPro_history';
export const THEME_KEY = 'regexMatcherPro_theme';
export const MAX_HISTORY = 10;

export const RESULT = {
  TRUE: 'TRUE',
  FALSE: 'FALSE',
  INVALID: 'INVALID',
};

export const EXAMPLES = [
  { p: 'AAAB', q: 'A+B', label: 'A+ matches AAA, then B' },
  { p: 'AABA', q: 'AA', label: 'Exact two-char match fails' },
  { p: 'ABC',  q: '+AB', label: '+ at start → Invalid Pattern' },
  { p: 'AAAA', q: 'A+',  label: 'A+ matches all four As' },
  { p: 'B',    q: 'A+B', label: 'No A before B → False' },
  { p: 'AAAB', q: 'A++B', label: 'Double ++ → Invalid Pattern' },
];
