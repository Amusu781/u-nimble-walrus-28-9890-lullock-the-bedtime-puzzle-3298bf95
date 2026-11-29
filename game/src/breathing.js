// The closing breathing cue: three slow breaths that end the session. Breathe
// in for four seconds, hold a breath, breathe out for six, hold again. The
// cue's circle grows as the player breathes in and shrinks as they breathe
// out, and the words say which is which, so the cue can be followed with
// eyes closed. Nothing here is timed or scored.
import { BREATHING } from './config.js';

/** The four parts of one slow breath, in order. */
export const BREATH_IN = 'in';
export const BREATH_HOLD_IN = 'hold-in';
export const BREATH_OUT = 'out';
export const BREATH_HOLD_OUT = 'hold-out';

/** A fresh breathing cue, not yet started. */
export function createBreathing() {
  return {
    elapsed: 0,
    breath: 0,
    done: false,
  };
}

/** How long one whole breath lasts, in seconds. */
export function breathDuration() {
  return BREATHING.inSeconds + BREATHING.holdSeconds + BREATHING.outSeconds + BREATHING.holdSeconds;
}

/** Advance the cue one fixed step; returns true when the last breath finishes. */
export function stepBreathing(breathing, step) {
  if (breathing.done) return true;
  breathing.elapsed += step;
  const total = breathDuration() * BREATHING.breaths;
  if (breathing.elapsed >= total) {
    breathing.done = true;
    breathing.breath = BREATHING.breaths;
    return true;
  }
  breathing.breath = Math.floor(breathing.elapsed / breathDuration());
  return false;
}

/**
 * Where the cue is right now: which part of the breath, how far through it
 * (0 to 1), and how full the breathing circle should be (0 = smallest, 1 =
 *  largest). The circle fills smoothly through the in-breath and empties
 *  through the out-breath, and rests at each end during the holds.
 */
export function breathingPhase(breathing) {
  const into = breathing.elapsed - breathing.breath * breathDuration();
  const { inSeconds, holdSeconds, outSeconds } = BREATHING;
  if (into < inSeconds) {
    const t = into / inSeconds;
    return { phase: BREATH_IN, progress: t, fullness: smooth(t) };
  }
  if (into < inSeconds + holdSeconds) {
    return { phase: BREATH_HOLD_IN, progress: (into - inSeconds) / holdSeconds, fullness: 1 };
  }
  if (into < inSeconds + holdSeconds + outSeconds) {
    const t = (into - inSeconds - holdSeconds) / outSeconds;
    return { phase: BREATH_OUT, progress: t, fullness: 1 - smooth(t) };
  }
  return { phase: BREATH_HOLD_OUT, progress: (into - inSeconds - holdSeconds - outSeconds) / holdSeconds, fullness: 0 };
}

/** The words shown for each part of the breath. */
export function breathingWords(phase) {
  if (phase === BREATH_IN) return 'Breathe in…';
  if (phase === BREATH_HOLD_IN) return 'Hold, softly…';
  if (phase === BREATH_OUT) return 'Breathe out…';
  return 'Rest…';
}

/** Smooth easing: slow at both ends, steady in the middle, like a real breath. */
function smooth(t) {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}
