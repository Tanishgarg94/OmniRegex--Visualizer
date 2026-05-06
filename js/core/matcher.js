// =========================================================
// matcher.js — DP-based regex matching (supports A-Z and '+')
// =========================================================

import { RESULT } from '../utils/constants.js';

/**
 * Matches string P against pattern Q using dynamic programming.
 *
 * '+' means "one or more of the preceding character".
 *
 * @param {string} P  — input string (uppercase letters)
 * @param {string} Q  — pattern (uppercase letters + '+')
 * @returns {{ result: string, dpTable: boolean[][] }}
 *          result is RESULT.TRUE or RESULT.FALSE
 */
export function match(P, Q) {
  const m = P.length;
  const n = Q.length;

  // dp[i][j] = true if P[0..i-1] matches Q[0..j-1]
  // Dimensions: (m+1) x (n+1)
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(false));

  dp[0][0] = true;

  // Fill the first row (P is empty, Q may still match if pattern is just chars)
  // With '+' meaning 1+, an empty P cannot match any non-empty pattern
  // (unlike '*' which allows 0 occurrences).
  for (let j = 1; j <= n; j++) {
    dp[0][j] = false; // '+' requires at least one char, so empty string can't match
  }

  // Fill DP table
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const pChar = P[i - 1];   // current char in P
      const qChar = Q[j - 1];   // current char in Q

      if (qChar === '+') {
        // '+' extends the previous pattern character Q[j-2]
        const prevQChar = Q[j - 2]; // the char before '+'

        // Two ways to satisfy char+:
        // 1. Use exactly one occurrence: dp[i-1][j-1] must be true AND P[i-1] === prevQChar
        //    Wait — if Q[j-1] is '+', then Q[j-2] is the char.
        //    "exactly one" means P[i-1] === prevQChar AND dp[i-1][j-2+1] = dp[i-1][j-1]
        //    Actually with '+', the char is at j-2 and '+' at j-1:
        //    - Exactly 1: dp[i-1][j-2] AND P[i-1]===prevQChar  (consume prevQChar once, before '+')
        //    - Extend (one more): dp[i-1][j] AND P[i-1]===prevQChar  ('+' still "active")
        
        if (pChar === prevQChar) {
          // "exactly one" transition — we just consumed one character matching prevQChar
          const exactlyOne = j >= 2 ? dp[i - 1][j - 2] : false;
          // "extend" transition — one more of the same char
          const extend = dp[i - 1][j];
          dp[i][j] = exactlyOne || extend;
        } else {
          dp[i][j] = false;
        }
      } else {
        // qChar is a letter — must match exactly
        if (pChar === qChar) {
          dp[i][j] = dp[i - 1][j - 1];
        } else {
          dp[i][j] = false;
        }
      }
    }
  }

  return {
    result: dp[m][n] ? RESULT.TRUE : RESULT.FALSE,
    dpTable: dp,
  };
}
