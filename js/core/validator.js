// =========================================================
// validator.js — Pattern syntax validation
// =========================================================

import { RESULT } from '../utils/constants.js';

/**
 * Validates the pattern Q.
 *
 * Rules:
 *  - Pattern must not be empty.
 *  - Pattern must not start with '+'.
 *  - '+' must not follow another '+'.
 *  - '+' must only appear after an uppercase letter.
 *  - Only uppercase letters [A-Z] and '+' are allowed.
 *
 * @param {string} Q
 * @returns {{ valid: boolean, error: string }}
 */
export function validatePattern(Q) {
  if (!Q || Q.trim().length === 0) {
    return { valid: false, error: 'Pattern cannot be empty.' };
  }

  if (Q[0] === '+') {
    return {
      valid: false,
      error: "'+' cannot be the first character — nothing to repeat.",
    };
  }

  for (let i = 0; i < Q.length; i++) {
    const ch = Q[i];

    // Only uppercase letters and '+' are allowed
    if (!/[A-Z+]/.test(ch)) {
      return {
        valid: false,
        error: `Invalid character '${ch}' at position ${i + 1}. Only uppercase letters and '+' are allowed.`,
      };
    }

    if (ch === '+') {
      // Cannot have two consecutive '+'
      if (i > 0 && Q[i - 1] === '+') {
        return {
          valid: false,
          error: `Consecutive '++' at position ${i + 1} is not allowed.`,
        };
      }
      // '+' must follow an uppercase letter (already ensured by first-char check + consecutive check)
    }
  }

  return { valid: true, error: '' };
}

/**
 * Validates the input string P.
 * Only uppercase letters [A-Z] are allowed.
 *
 * @param {string} P
 * @returns {{ valid: boolean, error: string }}
 */
export function validateString(P) {
  if (!P || P.trim().length === 0) {
    return { valid: false, error: 'Input string cannot be empty.' };
  }
  if (!/^[A-Z]+$/.test(P)) {
    return {
      valid: false,
      error: 'String must contain only uppercase letters (A–Z).',
    };
  }
  return { valid: true, error: '' };
}
