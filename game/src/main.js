// Boot and the one loop: input is read every frame, the puzzle advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The session moves between four screens:
// title, play, breathing and goodnight. The dial turns slowly, the room dims
// and the hum quiets as pieces settle, and three slow breaths close the night.
//
// ?seed=N fixes the dial's shuffle. ?shot=start|dimmed|breathing (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { DIAL, FIELD, STEP } from './config.js';
import { createRandom } from './random.js';
import { createPuzzle, stepPuzzle } from './puzzle.js';
import { createDimming, retargetDimming, stepDimming } from './dimming.js';
import { createSound, fadeSoundOut, playSettleChime, setSoundVolume, startSound } from './sound.js';
import { createBreathing, stepBreathing } from './breathing.js';
import { ACTION_BEGIN, ACTION_RESTART, createInput, inputDirection, takeActions } from './input.js';
import { SCREEN_BREATHING, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE, createRenderer, draw } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const turnLeftButton = document.getElementById('turn-left');
const turnRightButton = document.getElementById('turn-right');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

/** The night sky's stars, fixed by the seed so screenshots are repeatable. */
function makeStars(random) {
  const stars = [];
  for (let index = 0; index < 90; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * 560,
      size: 0.8 + random() * 1.6,
      twinkle: random(),
    });
  }
  return stars;
}

function freshState() {
  const random = createRandom(seed);
  return {
    puzzle: createPuzzle(random),
    dimming: createDimming(),
    breathing: createBreathing(),
    stars: makeStars(random),
  };
}

const sound = createSound();
let state = freshState();
const renderer = createRenderer(canvas, state.stars);

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    draw(renderer, state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, turnLeftButton, turnRightButton);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function beginSession() {
    state = freshState();
    renderer.stars = state.stars;
    screen = SCREEN_PLAY;
    startSound(sound);
    setSoundVolume(sound, 1);
    announce('Playing. Turn the dial slowly and match each piece to its socket.');
  }

  function beginBreathing() {
    // The puzzle is done: the dial stops, the hum fades further, and the
    // breathing cue takes over the whole screen.
    screen = SCREEN_BREATHING;
    fadeSoundOut(sound);
    announce('Every piece has settled. Breathe in slowly, and breathe out slowly.');
  }

  function endSession() {
    screen = SCREEN_END;
    announce('Goodnight. Sleep well.');
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    if (screen === SCREEN_BREATHING) {
      if (stepBreathing(state.breathing, STEP)) endSession();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const { drag, keys } = inputDirection(input);
    if (drag !== 0) {
      // Dragging turns the dial by exactly the swept angle, capped so a fast
      // flick still turns slowly: this stays a wind-down, never a spin.
      const maxDrag = (DIAL.maxTurnDegreesPerSecond * Math.PI) / 180 * STEP * 3;
      const clamped = Math.max(-maxDrag, Math.min(maxDrag, drag));
      state.puzzle.rotation += clamped;
      state.puzzle.turnSpeed = clamped / STEP;
    }
    const settled = stepPuzzle(state.puzzle, keys, STEP);
    if (settled) {
      retargetDimming(state.dimming, state.puzzle.settledCount, state.puzzle.pieces.length);
      playSettleChime(sound);
      setSoundVolume(sound, state.dimming.targetVolume);
      announce(`${state.puzzle.settledCount} of ${state.puzzle.pieces.length} pieces settled.`);
    }
    stepDimming(state.dimming, STEP);
    if (state.puzzle.done) beginBreathing();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = takeActions(input);
    if (actions & ACTION_BEGIN) {
      if (screen === SCREEN_TITLE) beginSession();
      else if (screen === SCREEN_END) beginSession();
    }
    if (actions & ACTION_RESTART && screen === SCREEN_END) beginSession();
    if (screen === SCREEN_PLAY || screen === SCREEN_BREATHING) {
      while (accumulator >= STEP && (screen === SCREEN_PLAY || screen === SCREEN_BREATHING)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    draw(renderer, state, screen);
  }

  canvas.addEventListener('click', () => {
    if (screen === SCREEN_TITLE || screen === SCREEN_END) beginSession();
    else startSound(sound);
  });

  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
