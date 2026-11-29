// Sound, generated locally with WebAudio: no audio files, no network. A soft
// low pad hums underneath the whole session, and each settled piece answers
// with one quiet chime. The pad's volume follows the dimming state, so the
// session gets quieter exactly as gradually as it gets darker. Sound starts
// only after the player's first gesture, as browsers require.
import { DIMMING } from './config.js';

/** A fresh sound state. Nothing is created until `startSound` is called. */
export function createSound() {
  return {
    context: null,
    padGain: null,
    masterGain: null,
    started: false,
    volume: 1,
  };
}

/**
 * Start the pad after a user gesture. Two low sine tones a fifth apart, with a
 * very slow swell, make a warm hum that never startles. Safe to call twice.
 */
export function startSound(sound) {
  if (sound.started) return;
  let context;
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return;
    context = new AudioContext();
  } catch {
    return;
  }
  sound.context = context;
  sound.masterGain = context.createGain();
  sound.masterGain.gain.value = 0;
  sound.masterGain.connect(context.destination);
  sound.padGain = context.createGain();
  sound.padGain.gain.value = 0.05;
  sound.padGain.connect(sound.masterGain);

  const tones = [174.61, 261.63, 349.23];
  for (const frequency of tones) {
    const oscillator = context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    const gain = context.createGain();
    gain.gain.value = frequency === 174.61 ? 0.5 : 0.22;
    oscillator.connect(gain);
    gain.connect(sound.padGain);
    oscillator.start();
  }
  // A slow swell, in and out over about twenty seconds, keeps the hum alive.
  const swell = context.createOscillator();
  swell.type = 'sine';
  swell.frequency.value = 0.05;
  const swellGain = context.createGain();
  swellGain.gain.value = 0.02;
  swell.connect(swellGain);
  swellGain.connect(sound.padGain.gain);
  swell.start();

  sound.started = true;
  sound.volume = 1;
}

/** Ease the master volume toward `volume` (0 to 1) over a couple of seconds. */
export function setSoundVolume(sound, volume) {
  sound.volume = volume;
  if (!sound.started || !sound.context || !sound.masterGain) return;
  const now = sound.context.currentTime;
  sound.masterGain.gain.cancelScheduledValues(now);
  sound.masterGain.gain.setValueAtTime(sound.masterGain.gain.value, now);
  sound.masterGain.gain.linearRampToValueAtTime(Math.max(0.0001, volume * 0.5), now + 2);
}

/** One quiet chime for a settled piece: two soft sine notes, a fifth apart,
    the second arriving a breath later so the chime feels unhurried. */
export function playSettleChime(sound) {
  if (!sound.started || !sound.context || !sound.masterGain) return;
  const context = sound.context;
  const now = context.currentTime;
  const notes = [523.25, 783.99];
  notes.forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    const gain = context.createGain();
    const start = now + index * 0.18;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.16, start + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.6);
    oscillator.connect(gain);
    gain.connect(sound.masterGain);
    oscillator.start(start);
    oscillator.stop(start + 1.8);
  });
}

/** Silence the pad gently when the session ends. */
export function fadeSoundOut(sound) {
  setSoundVolume(sound, DIMMING.endVolume * 0.5);
}
