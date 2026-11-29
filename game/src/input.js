// Input: keyboard and mouse, both gentle. Left and Right (or A and D) turn the
// dial; dragging around the dial turns it too; the two round buttons under the
// dial turn it while held. Space or Enter begins, and R starts a new session
// after the breathing cue. Nothing here is timed: holding a key turns slowly.
import { DIAL } from './config.js';

export const ACTION_BEGIN = 1;
export const ACTION_RESTART = 2;

/** A fresh input state, bound to `canvas` and the two turn buttons. */
export function createInput(canvas, turnLeftButton, turnRightButton) {
  const input = {
    leftHeld: false,
    rightHeld: false,
    dragging: false,
    dragAngle: 0,
    dragDelta: 0,
    actions: 0,
  };

  function angleOf(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 1280;
    const y = ((event.clientY - rect.top) / rect.height) * 720;
    return Math.atan2(y - DIAL.centreY, x - DIAL.centreX);
  }

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      input.leftHeld = true;
      event.preventDefault();
    } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      input.rightHeld = true;
      event.preventDefault();
    } else if (event.key === ' ' || event.key === 'Enter') {
      input.actions |= ACTION_BEGIN;
      event.preventDefault();
    } else if (event.key === 'r' || event.key === 'R') {
      input.actions |= ACTION_RESTART;
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') input.leftHeld = false;
    if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') input.rightHeld = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    input.dragging = true;
    input.dragAngle = angleOf(event);
    input.dragDelta = 0;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!input.dragging) return;
    const angle = angleOf(event);
    let diff = angle - input.dragAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    input.dragAngle = angle;
    input.dragDelta += diff;
  });
  const endDrag = () => {
    input.dragging = false;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  const holdButton = (button, set) => {
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      set(true);
    });
    const release = () => set(false);
    button.addEventListener('pointerup', release);
    button.addEventListener('pointerleave', release);
    button.addEventListener('pointercancel', release);
  };
  if (turnLeftButton) holdButton(turnLeftButton, (value) => { input.leftHeld = value; });
  if (turnRightButton) holdButton(turnRightButton, (value) => { input.rightHeld = value; });

  return input;
}

/**
 * Which way the dial should turn right now. A drag turns the dial by exactly
 * the angle the pointer swept, so dragging feels like holding the ring itself;
 * keys give a steady slow turn instead.
 */
export function inputDirection(input) {
  if (input.dragging && input.dragDelta !== 0) {
    const delta = input.dragDelta;
    input.dragDelta = 0;
    return { drag: delta, keys: 0 };
  }
  if (input.leftHeld && !input.rightHeld) return { drag: 0, keys: -1 };
  if (input.rightHeld && !input.leftHeld) return { drag: 0, keys: 1 };
  return { drag: 0, keys: 0 };
}

/** Take and clear the actions queued since the last call. */
export function takeActions(input) {
  const actions = input.actions;
  input.actions = 0;
  return actions;
}
