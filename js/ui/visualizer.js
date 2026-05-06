// =========================================================
// visualizer.js — Animated pointer system for P/Q strings
// =========================================================

import { highlightPointers } from './renderer.js';
import { TIMING } from '../utils/constants.js';
import { clamp } from '../utils/helpers.js';

export class Visualizer {
  constructor() {
    this._steps = [];
    this._currentStep = -1;
    this._playing = false;
    this._playTimer = null;
    this._speed = TIMING.STEP_NORMAL;
    this._onStepChange = null; // callback(step, index, total)
  }

  /** Load steps and reset playhead */
  load(steps) {
    this._steps = steps;
    this._currentStep = -1;
    this._stopPlay();
  }

  /** Set a callback fired on every step change */
  onStepChange(fn) {
    this._onStepChange = fn;
  }

  /** Set playback speed in ms */
  setSpeed(ms) {
    this._speed = clamp(ms, 50, 5000);
  }

  /** Jump to a specific step index */
  goTo(index) {
    if (!this._steps.length) return;
    this._currentStep = clamp(index, 0, this._steps.length - 1);
    this._emitStep();
  }

  /** Step forward */
  next() {
    if (this._currentStep < this._steps.length - 1) {
      this._currentStep++;
      this._emitStep();
    }
  }

  /** Step backward */
  prev() {
    if (this._currentStep > 0) {
      this._currentStep--;
      this._emitStep();
    }
  }

  /** Reset to beginning */
  reset() {
    this._stopPlay();
    this._currentStep = -1;
    highlightPointers(-1, -1);
    if (this._onStepChange) {
      this._onStepChange(null, 0, this._steps.length);
    }
  }

  /** Start auto-play */
  play() {
    if (this._playing) return;
    if (this._currentStep >= this._steps.length - 1) {
      // Restart from beginning
      this._currentStep = -1;
    }
    this._playing = true;
    this._scheduleNext();
  }

  /** Pause auto-play */
  pause() {
    this._stopPlay();
  }

  isPlaying() { return this._playing; }
  isAtEnd()   { return this._currentStep >= this._steps.length - 1; }
  isAtStart()  { return this._currentStep <= 0; }

  get currentIndex() { return this._currentStep; }
  get totalSteps()   { return this._steps.length; }

  // ── Private ───────────────────────────────────────────

  _scheduleNext() {
    if (!this._playing) return;
    this._playTimer = setTimeout(() => {
      if (this._currentStep < this._steps.length - 1) {
        this._currentStep++;
        this._emitStep();
        this._scheduleNext();
      } else {
        this._playing = false;
        this._emitPlayStateChange();
      }
    }, this._speed);
  }

  _stopPlay() {
    this._playing = false;
    clearTimeout(this._playTimer);
    this._playTimer = null;
    this._emitPlayStateChange();
  }

  _emitStep() {
    const step = this._steps[this._currentStep];
    if (step) {
      highlightPointers(step.pIndex, step.qIndex);
    }
    if (this._onStepChange) {
      this._onStepChange(step, this._currentStep + 1, this._steps.length);
    }
  }

  _emitPlayStateChange() {
    // Update play/pause button UI
    const playBtn = document.getElementById('btn-play');
    if (!playBtn) return;
    if (this._playing) {
      playBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg> Pause`;
      playBtn.classList.add('btn--playing');
    } else {
      playBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg> Play`;
      playBtn.classList.remove('btn--playing');
    }
  }
}
