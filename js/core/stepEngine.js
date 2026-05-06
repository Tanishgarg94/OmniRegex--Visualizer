// =========================================================
// stepEngine.js — Converts DP computation into step objects
// =========================================================

import { deepClone } from '../utils/helpers.js';

/**
 * Step object structure:
 * {
 *   i: number,           // row index in DP table (0 = empty string row)
 *   j: number,           // col index in DP table (0 = empty pattern col)
 *   pIndex: number,      // character index in P (-1 for header row)
 *   qIndex: number,      // character index in Q (-1 for header col)
 *   pChar: string,       // P[i-1] or ''
 *   qChar: string,       // Q[j-1] or ''
 *   decision: string,    // human-readable description of what happened
 *   value: boolean,      // dp[i][j]
 *   dpSnapshot: boolean[][], // full DP table at this moment
 * }
 */

/**
 * Runs the DP algorithm step-by-step and records every cell evaluation.
 *
 * @param {string} P
 * @param {string} Q
 * @returns {Array<Object>} — array of step objects
 */
export function buildSteps(P, Q) {
  const m = P.length;
  const n = Q.length;
  const steps = [];

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(false));
  dp[0][0] = true;

  // Record the initial state (base case)
  steps.push({
    i: 0, j: 0,
    pIndex: -1, qIndex: -1,
    pChar: '', qChar: '',
    decision: 'Base case: empty string matches empty pattern → TRUE',
    value: true,
    dpSnapshot: deepClone(dp),
  });

  // First row: empty P vs each Q column
  for (let j = 1; j <= n; j++) {
    dp[0][j] = false;
    steps.push({
      i: 0, j,
      pIndex: -1, qIndex: j - 1,
      pChar: '', qChar: Q[j - 1],
      decision: `Empty string cannot match pattern '${Q.slice(0, j)}' ('+' requires ≥1 char) → FALSE`,
      value: false,
      dpSnapshot: deepClone(dp),
    });
  }

  // Fill DP table row by row
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const pChar = P[i - 1];
      const qChar = Q[j - 1];
      let value = false;
      let decision = '';

      if (qChar === '+') {
        const prevQChar = Q[j - 2];
        if (pChar === prevQChar) {
          const exactlyOne = j >= 2 ? dp[i - 1][j - 2] : false;
          const extend = dp[i - 1][j];
          value = exactlyOne || extend;
          if (value) {
            if (exactlyOne && extend) {
              decision = `P[${i - 1}]='${pChar}' matches '${prevQChar}+': both "exactly-one" (dp[${i - 1}][${j - 2}]=T) and "extend" (dp[${i - 1}][${j}]=T) paths → TRUE`;
            } else if (exactlyOne) {
              decision = `P[${i - 1}]='${pChar}' matches '${prevQChar}+': "exactly-one" path (dp[${i - 1}][${j - 2}]=T) → TRUE`;
            } else {
              decision = `P[${i - 1}]='${pChar}' matches '${prevQChar}+': "extend" path (dp[${i - 1}][${j}]=T) → TRUE`;
            }
          } else {
            decision = `P[${i - 1}]='${pChar}' matches '${prevQChar}', but neither dp[${i - 1}][${j - 2}] nor dp[${i - 1}][${j}] is TRUE → FALSE`;
          }
        } else {
          value = false;
          decision = `P[${i - 1}]='${pChar}' ≠ '${prevQChar}' (before '+') → FALSE`;
        }
      } else {
        if (pChar === qChar) {
          value = dp[i - 1][j - 1];
          decision = `P[${i - 1}]='${pChar}' matches Q[${j - 1}]='${qChar}', carry dp[${i - 1}][${j - 1}]=${value} → ${value ? 'TRUE' : 'FALSE'}`;
        } else {
          value = false;
          decision = `P[${i - 1}]='${pChar}' ≠ Q[${j - 1}]='${qChar}' → FALSE`;
        }
      }

      dp[i][j] = value;
      steps.push({
        i, j,
        pIndex: i - 1,
        qIndex: j - 1,
        pChar,
        qChar,
        decision,
        value,
        dpSnapshot: deepClone(dp),
      });
    }
  }

  return steps;
}
