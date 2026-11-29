// The screenshot scenes behind ?shot=start|dimmed|breathing. Each one plays the
// real rules forward from a fresh puzzle for a fixed number of steps, steered
// by a simple autopilot that turns the dial the slow way round toward the
// nearest unsettled piece, so the frame is what a real session looks like and
// the same seed always gives the same frame.
import { DIAL, STEP } from './config.js';
import { angleDifference, pieceAngle, stepPuzzle } from './puzzle.js';
import { SCREEN_BREATHING, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { retargetDimming, stepDimming } from './dimming.js';

const DIMMED_SECONDS = 60;
const SAMPLE = STEP;

/** Which way to turn so the nearest unsettled piece reaches its socket. */
function autopilotDirection(puzzle) {
  let best = null;
  let bestDistance = Infinity;
  for (const piece of puzzle.pieces) {
    if (piece.settled) continue;
    const diff = angleDifference(pieceAngle(puzzle, piece), piece.socketAngle);
    if (Math.abs(diff) < bestDistance) {
      bestDistance = Math.abs(diff);
      best = diff;
    }
  }
  if (best === null || bestDistance < 0.02) return 0;
  return best > 0 ? 1 : -1;
}

/**
 * Set `state` to the named scene (start, dimmed or breathing; any other name
 * is start) and return the screen to draw over it.
 */
export function stageShot(name, state) {
  const { puzzle, dimming, breathing } = state;
  if (name === 'breathing') {
    // Turn until every piece has settled, then run the breathing cue to the
    // middle of its first slow in-breath.
    for (let index = 0; index < 1200 / STEP; index += 1) {
      if (puzzle.done) break;
      const settled = stepPuzzle(puzzle, autopilotDirection(puzzle), STEP);
      retargetDimming(dimming, puzzle.settledCount, puzzle.pieces.length);
      stepDimming(dimming, STEP);
      if (settled) retargetDimming(dimming, puzzle.settledCount, puzzle.pieces.length);
    }
    for (let index = 0; index < 600; index += 1) stepDimming(dimming, STEP);
    breathing.elapsed = 2;
    breathing.breath = 0;
    return { screen: SCREEN_BREATHING };
  }
  if (name === 'dimmed') {
    // Play forward until five pieces have settled, then let the dimming ease
    // all the way to its target, so the frame is visibly dimmed and quieted.
    for (let index = 0; index < DIMMED_SECONDS / STEP; index += 1) {
      if (puzzle.settledCount >= 5) break;
      stepPuzzle(puzzle, autopilotDirection(puzzle), STEP);
      retargetDimming(dimming, puzzle.settledCount, puzzle.pieces.length);
      stepDimming(dimming, STEP);
    }
    for (let index = 0; index < 600; index += 1) stepDimming(dimming, STEP);
    return { screen: SCREEN_PLAY };
  }
  // The cover: a fresh puzzle, nothing settled yet, full light. Do not step
  // the puzzle at all here: even a still dial could settle a piece that the
  // shuffle happened to leave on its socket, and the cover must read as the
  // very start of the night.
  return { screen: SCREEN_TITLE };
}
