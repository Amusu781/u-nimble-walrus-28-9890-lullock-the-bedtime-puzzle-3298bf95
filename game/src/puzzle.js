// The moon dial puzzle: one slow rotating ring of eight soft pieces. Each piece
// has a matching socket fixed around the rim. Turn the dial, gently, until a
// piece lines up with its socket; it settles there with a soft glow and stays
// put while the rest of the ring keeps turning. When every piece has settled,
// the puzzle is done and the breathing cue begins. There is no score, no timer
// and no way to fail: a piece simply waits until it lines up.
import { DIAL, PIECES, SETTLE_GLOW_SECONDS } from './config.js';
import { shuffle } from './random.js';

const TWO_PI = Math.PI * 2;
const STEP_RADIANS = TWO_PI / PIECES.length;

/** Smallest signed angle from `from` to `to`, in radians, between -PI and PI. */
export function angleDifference(from, to) {
  let diff = to - from;
  while (diff > Math.PI) diff -= TWO_PI;
  while (diff < -Math.PI) diff += TWO_PI;
  return diff;
}

/**
 * Build a fresh puzzle. The sockets keep the pieces' order around the rim; the
 * pieces start shuffled on the dial, so the player must turn the ring to find
 * each match. `random` decides the shuffle, so a seed fixes the layout.
 */
export function createPuzzle(random) {
  const order = shuffle(PIECES.map((piece, index) => index), random);
  const pieces = order.map((pieceIndex, slot) => ({
    piece: PIECES[pieceIndex],
    // The socket this piece belongs to, as a fixed angle around the rim.
    socketAngle: pieceIndex * STEP_RADIANS - Math.PI / 2,
    // Where the piece sits on the dial right now, as a slot angle.
    slotAngle: slot * STEP_RADIANS - Math.PI / 2,
    settled: false,
    glow: 0,
  }));
  return {
    // The dial's current rotation, in radians. Pieces ride on it until settled.
    rotation: 0,
    // The dial's current turning speed, radians per second.
    turnSpeed: 0,
    pieces,
    settledCount: 0,
    done: false,
    // Seconds since the last piece settled; drives the settle glow.
    sinceSettle: 99,
  };
}

/** The dial angle, in radians, of a piece that has not settled yet. */
export function pieceAngle(puzzle, piece) {
  return piece.slotAngle + puzzle.rotation;
}

/**
 * Advance the puzzle one fixed step. `direction` is -1, 0 or 1: which way the
 * player is turning the dial. The dial eases up to its slow top speed and back
 * down, never jumps. Returns true when a piece settled on this step.
 */
export function stepPuzzle(puzzle, direction, step) {
  const maxSpeed = (DIAL.maxTurnDegreesPerSecond * Math.PI) / 180;
  const wanted = direction * maxSpeed;
  const ease = 1 - Math.exp(-DIAL.turnEase * step);
  puzzle.turnSpeed += (wanted - puzzle.turnSpeed) * ease;
  puzzle.rotation += puzzle.turnSpeed * step;
  puzzle.sinceSettle += step;

  let settledOne = false;
  for (const piece of puzzle.pieces) {
    if (piece.settled) {
      piece.glow = Math.max(0, piece.glow - step / SETTLE_GLOW_SECONDS);
      continue;
    }
    const diff = angleDifference(pieceAngle(puzzle, piece), piece.socketAngle);
    const window = (DIAL.settleWindowDegrees * Math.PI) / 180;
    // The dial turns slowly (16 degrees a second), so the piece spends almost a
    // second inside its window: settling on alignment alone is gentle enough,
    // and a held key never blocks a settle.
    if (Math.abs(diff) <= window) {
      piece.settled = true;
      piece.glow = 1;
      piece.settleAngle = piece.socketAngle;
      puzzle.settledCount += 1;
      puzzle.sinceSettle = 0;
      settledOne = true;
    }
  }
  if (puzzle.settledCount === puzzle.pieces.length) puzzle.done = true;
  return settledOne;
}

/** How far through the session the player is, 0 at the first turn, 1 when done. */
export function puzzleProgress(puzzle) {
  return puzzle.settledCount / puzzle.pieces.length;
}
