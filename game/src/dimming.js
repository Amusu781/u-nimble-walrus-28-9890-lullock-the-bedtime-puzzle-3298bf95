// Dimming and quieting: the session's slow fade. As pieces settle, the scene's
// brightness and the sound's volume ease from their bright opening toward the
// dim end, over a few seconds each time, so light and volume never jump.
// Brightness and volume are separate smooth values with their own targets,
// both driven by how many pieces have settled.
import { DIMMING } from './config.js';

/** A fresh dimming state: full light, full volume, nothing yet eased. */
export function createDimming() {
  return {
    brightness: 1,
    volume: 1,
    targetBrightness: 1,
    targetVolume: 1,
  };
}

/** Point the fade at the targets for `settled` pieces out of `total`. */
export function retargetDimming(dimming, settled, total) {
  const progress = total === 0 ? 0 : settled / total;
  dimming.targetBrightness = 1 - progress * (1 - DIMMING.endBrightness);
  dimming.targetVolume = 1 - progress * (1 - DIMMING.endVolume);
}

/**
 * Ease brightness and volume toward their targets one fixed step. The ease is
 * exponential with a time constant of DIMMING.easeSeconds, so a settle fades
 * in over a few unhurried seconds and never steps.
 */
export function stepDimming(dimming, step) {
  const ease = 1 - Math.exp(-step / DIMMING.easeSeconds);
  dimming.brightness += (dimming.targetBrightness - dimming.brightness) * ease;
  dimming.volume += (dimming.targetVolume - dimming.volume) * ease;
}

/** How dim the scene is right now, 0 in full light, 1 at the dim end. The
    renderer turns this into the veil over the scene; the words stay readable. */
export function dimmingAmount(dimming) {
  return 1 - dimming.brightness;
}
