# OmniRegex Visualizer

An interactive, visually rich web app that implements regular expression matching with **`+` (one or more)**, step-by-step DP simulation, match history, and pattern validation — built with vanilla HTML/CSS/JS.

## Features

- ✅ Pattern matching using dynamic programming
- 🔬 Step-by-step DP table visualizer (Play/Pause/Next/Prev)
- 📜 Last 10 matches saved in `localStorage`
- ⚠️ Pattern validation with descriptive error messages
- 🌓 Dark / Light mode toggle
- 📱 Fully responsive

## Supported Syntax

| Character | Meaning |
|---|---|
| `A`–`Z` | Match exactly that uppercase letter |
| `+` | One or more of the **preceding** character |

## Examples

| P | Q | Result |
|---|---|---|
| `AAAB` | `A+B` | ✅ TRUE |
| `AABA` | `AA` | ❌ FALSE |
| `ABC` | `+AB` | ⚠️ INVALID |
| `AAAA` | `A+` | ✅ TRUE |

## Usage

Open `index.html` in any modern browser (ES modules supported). No build step required.

## Algorithm

Uses a 2D DP table where `dp[i][j] = true` if `P[0..i-1]` matches `Q[0..j-1]`.

- **Letter match**: `dp[i][j] = dp[i-1][j-1]` when `P[i-1] === Q[j-1]`
- **`+` (one-or-more)**: `dp[i][j] = dp[i-1][j-2]` (exactly one) OR `dp[i-1][j]` (extend), provided `P[i-1] === Q[j-2]`
