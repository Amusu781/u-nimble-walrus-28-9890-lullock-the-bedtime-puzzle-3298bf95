// Rendering: everything the player sees, drawn on one canvas in a fixed
// 1280x720 logical space and scaled to the window. Soft shapes, a calm
// low-contrast palette, and a dimming veil that deepens as pieces settle, so
// the scene stays readable even at its darkest. No images are loaded: every
// glyph, star and moon is drawn here.
import { BREATHING, DIAL, FIELD, FONT, FONT_UI, PALETTE } from './config.js';
import { pieceAngle } from './puzzle.js';
import { breathingPhase, breathingWords } from './breathing.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHING = 'breathing';
export const SCREEN_END = 'end';

/** Make a renderer for `canvas`; it keeps its own 2D context and star field. */
export function createRenderer(canvas, stars) {
  const context = canvas.getContext('2d');
  return { canvas, context, stars };
}

/** Fit the 1280x720 field to the canvas and clear it. */
function beginFrame(renderer) {
  const { canvas, context } = renderer;
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.clearRect(0, 0, FIELD.width, FIELD.height);
}

/** One of the eight soft glyphs, drawn at (x, y) in `colour`, about `size` wide. */
export function drawGlyph(context, id, x, y, size, colour) {
  context.save();
  context.translate(x, y);
  context.strokeStyle = colour;
  context.fillStyle = colour;
  context.lineWidth = Math.max(2, size * 0.08);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  const r = size / 2;
  if (id === 'moon') {
    context.beginPath();
    context.arc(0, 0, r * 0.9, Math.PI * 0.35, Math.PI * 1.65);
    context.arc(r * 0.45, -r * 0.25, r * 0.75, Math.PI * 1.55, Math.PI * 0.45, true);
    context.closePath();
    context.fill();
  } else if (id === 'star') {
    context.beginPath();
    for (let point = 0; point < 10; point += 1) {
      const radius = point % 2 === 0 ? r : r * 0.45;
      const angle = (point / 10) * Math.PI * 2 - Math.PI / 2;
      if (point === 0) context.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      else context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    context.closePath();
    context.fill();
  } else if (id === 'cloud') {
    context.beginPath();
    context.arc(-r * 0.45, r * 0.15, r * 0.45, 0, Math.PI * 2);
    context.arc(r * 0.05, -r * 0.25, r * 0.55, 0, Math.PI * 2);
    context.arc(r * 0.55, r * 0.15, r * 0.4, 0, Math.PI * 2);
    context.fill();
  } else if (id === 'drop') {
    context.beginPath();
    context.moveTo(0, -r);
    context.bezierCurveTo(r * 0.8, -r * 0.1, r * 0.7, r * 0.7, 0, r * 0.8);
    context.bezierCurveTo(-r * 0.7, r * 0.7, -r * 0.8, -r * 0.1, 0, -r);
    context.fill();
  } else if (id === 'leaf') {
    context.beginPath();
    context.ellipse(0, 0, r * 0.55, r * 0.9, Math.PI / 4, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(-r * 0.4, r * 0.6);
    context.lineTo(r * 0.5, -r * 0.7);
    context.stroke();
  } else if (id === 'feather') {
    context.beginPath();
    context.ellipse(0, -r * 0.1, r * 0.4, r * 0.85, -Math.PI / 5, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(0, r * 0.9);
    context.lineTo(r * 0.55, -r * 0.85);
    context.stroke();
  } else if (id === 'bell') {
    context.beginPath();
    context.arc(0, -r * 0.1, r * 0.7, Math.PI, 0);
    context.lineTo(r * 0.85, r * 0.55);
    context.lineTo(-r * 0.85, r * 0.55);
    context.closePath();
    context.fill();
    context.beginPath();
    context.arc(0, r * 0.75, r * 0.22, 0, Math.PI * 2);
    context.fill();
  } else {
    // Lantern: a small glowing lamp.
    context.beginPath();
    context.roundRect(-r * 0.55, -r * 0.7, r * 1.1, r * 1.4, r * 0.3);
    context.fill();
    context.beginPath();
    context.moveTo(-r * 0.3, -r * 0.7);
    context.lineTo(0, -r);
    context.lineTo(r * 0.3, -r * 0.7);
    context.stroke();
  }
  context.restore();
}

/** The night sky: a soft gradient, faint stars, and a low glowing moon. */
function drawSky(renderer, brightness) {
  const { context } = renderer;
  const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(1, PALETTE.skyBottom);
  context.fillStyle = gradient;
  context.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const star of renderer.stars) {
    context.globalAlpha = (0.25 + star.twinkle * 0.55) * brightness;
    context.fillStyle = '#e8e4d0';
    context.beginPath();
    context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
  // The quiet moon the dial turns around.
  context.fillStyle = PALETTE.moon;
  context.globalAlpha = 0.9 * brightness + 0.1;
  context.beginPath();
  context.arc(DIAL.centreX, DIAL.centreY, 52, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 0.12 * brightness;
  context.beginPath();
  context.arc(DIAL.centreX, DIAL.centreY, 74, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 1;
}

/** The fixed sockets around the rim, each holding its piece's faint glyph. */
function drawSockets(renderer, puzzle, brightness) {
  const { context } = renderer;
  for (const piece of puzzle.pieces) {
    const x = DIAL.centreX + Math.cos(piece.socketAngle) * (DIAL.outerRadius - 26);
    const y = DIAL.centreY + Math.sin(piece.socketAngle) * (DIAL.outerRadius - 26);
    context.globalAlpha = piece.settled ? 0.95 : 0.5 * brightness + 0.15;
    context.strokeStyle = piece.settled ? PALETTE.settled : PALETTE.socket;
    context.lineWidth = piece.settled ? 3 : 2;
    context.beginPath();
    context.arc(x, y, 34, 0, Math.PI * 2);
    context.stroke();
    drawGlyph(context, piece.piece.id, x, y, 30, piece.settled ? PALETTE.settled : PALETTE.faint);
    context.globalAlpha = 1;
  }
}

/** The turning dial and its pieces: settled pieces stay at their sockets. */
function drawDial(renderer, puzzle, brightness) {
  const { context } = renderer;
  context.globalAlpha = 0.85 * brightness + 0.15;
  context.strokeStyle = PALETTE.ring;
  context.lineWidth = 10;
  context.beginPath();
  context.arc(DIAL.centreX, DIAL.centreY, DIAL.outerRadius, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.arc(DIAL.centreX, DIAL.centreY, DIAL.innerRadius, 0, Math.PI * 2);
  context.stroke();
  context.globalAlpha = 1;
  for (const piece of puzzle.pieces) {
    const angle = piece.settled ? piece.settleAngle : pieceAngle(puzzle, piece);
    const x = DIAL.centreX + Math.cos(angle) * (DIAL.outerRadius - 26);
    const y = DIAL.centreY + Math.sin(angle) * (DIAL.outerRadius - 26);
    if (piece.settled) {
      context.globalAlpha = 0.25 + piece.glow * 0.55;
      context.fillStyle = PALETTE.settled;
      context.beginPath();
      context.arc(x, y, 40, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
    }
    drawGlyph(context, piece.piece.id, x, y, 34, piece.settled ? PALETTE.settled : piece.piece.colour);
  }
}

/** A line of centred text. */
function drawText(context, text, x, y, size, colour, font, alpha) {
  context.save();
  context.globalAlpha = alpha;
  context.fillStyle = colour;
  context.font = `${size}px ${font}`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, x, y);
  context.restore();
}

/** The dimming veil: darkness laid over the scene, never over the words. */
function drawDimVeil(renderer, brightness) {
  const { context } = renderer;
  const darkness = (1 - brightness) * 0.72;
  if (darkness <= 0.001) return;
  context.fillStyle = '#0a0e1c';
  context.globalAlpha = darkness;
  context.fillRect(0, 0, FIELD.width, FIELD.height);
  context.globalAlpha = 1;
}

/** The quiet header and footer, kept readable even at the dim end. */
function drawChrome(renderer, puzzle, dimming) {
  const { context } = renderer;
  const settled = puzzle.settledCount;
  const total = puzzle.pieces.length;
  drawText(context, 'Lullock', 640, 52, 40, PALETTE.text, FONT, 0.95);
  drawText(context, 'the bedtime puzzle that dims you to sleep', 640, 88, 17, PALETTE.muted, FONT_UI, 0.9);
  const progressText = settled === 0
    ? 'Turn the dial slowly — match each piece to its socket'
    : settled < total
      ? `${settled} of ${total} pieces settled — the room grows dimmer, the hum grows quieter`
      : 'Every piece has settled';
  drawText(context, progressText, 640, 668, 17, PALETTE.muted, FONT_UI, 0.9);
  // Small dots showing how many pieces have settled, and how quiet it is.
  for (let index = 0; index < total; index += 1) {
    context.fillStyle = index < settled ? PALETTE.settled : PALETTE.socket;
    context.beginPath();
    context.arc(640 - 84 + index * 24, 632, 5, 0, Math.PI * 2);
    context.fill();
  }
  const volume = Math.round(dimming.volume * 100);
  drawText(context, `dim ${Math.round(dimming.brightness * 100)}% · quiet ${volume}%`, 1180, 668, 13, PALETTE.faint, FONT_UI, 0.85);
}

/** The breathing cue screen: one slow circle, one slow sentence. */
function drawBreathing(renderer, breathing) {
  const { context } = renderer;
  const phase = breathingPhase(breathing);
  const radius = 62 + phase.fullness * 92;
  context.fillStyle = '#141a2c';
  context.fillRect(0, 0, FIELD.width, FIELD.height);
  context.globalAlpha = 0.14;
  context.fillStyle = PALETTE.breath;
  context.beginPath();
  context.arc(640, 350, radius + 26, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 0.9;
  context.beginPath();
  context.arc(640, 350, radius, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 1;
  // The words sit beneath the circle, never inside it: the circle shrinks to
  // a small disc on the out-breath, and words drawn inside it would spill over
  // its edge.
  drawText(context, breathingWords(phase.phase), 640, 545, 32, PALETTE.text, FONT, 1);
  drawText(context, `Breath ${Math.min(breathing.breath + 1, BREATHING.breaths)} of ${BREATHING.breaths}`, 640, 588, 18, PALETTE.muted, FONT_UI, 0.9);
  drawText(context, 'Follow the circle. In for four, out for six.', 640, 620, 16, PALETTE.faint, FONT_UI, 0.85);
  drawText(context, 'Lullock', 640, 52, 40, PALETTE.text, FONT, 0.95);
}

/** The goodnight screen that closes the session. */
function drawEnd(renderer) {
  const { context } = renderer;
  context.fillStyle = '#10152a';
  context.fillRect(0, 0, FIELD.width, FIELD.height);
  drawText(context, 'Goodnight.', 640, 300, 56, PALETTE.text, FONT, 1);
  drawText(context, 'The puzzle is settled, the room is dark, the hum has faded.', 640, 372, 20, PALETTE.muted, FONT_UI, 0.95);
  drawText(context, 'Sleep well.', 640, 408, 20, PALETTE.muted, FONT_UI, 0.95);
  drawText(context, 'Press R or click to play again', 640, 500, 16, PALETTE.faint, FONT_UI, 0.9);
}

/**
 * Paint one frame. `screen` is one of SCREEN_TITLE, SCREEN_PLAY,
 * SCREEN_BREATHING or SCREEN_END. The dim veil sits between the scene and
 * the words, so the puzzle darkens while the text stays readable.
 */
export function draw(renderer, state, screen) {
  const { puzzle, dimming, breathing } = state;
  beginFrame(renderer);
  if (screen === SCREEN_BREATHING) {
    drawBreathing(renderer, breathing);
    return;
  }
  if (screen === SCREEN_END) {
    drawEnd(renderer);
    return;
  }
  drawSky(renderer, dimming.brightness);
  drawSockets(renderer, puzzle, dimming.brightness);
  drawDial(renderer, puzzle, dimming.brightness);
  drawDimVeil(renderer, dimming.brightness);
  drawChrome(renderer, puzzle, dimming);
  if (screen === SCREEN_TITLE) {
    const { context } = renderer;
    context.fillStyle = '#0a0e1c';
    context.globalAlpha = 0.45;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.globalAlpha = 1;
    drawText(context, 'One slow puzzle, then sleep.', 640, 250, 30, PALETTE.text, FONT, 1);
    drawText(context, 'Turn the dial with ← → or by dragging it. Match each piece to its socket.', 640, 300, 18, PALETTE.muted, FONT_UI, 1);
    drawText(context, 'As the pieces settle, the room dims and the hum quiets.', 640, 330, 18, PALETTE.muted, FONT_UI, 1);
    drawText(context, 'Press Space or click to begin', 640, 400, 20, PALETTE.settled, FONT_UI, 1);
  }
}
