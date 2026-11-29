// Lullock tuning: every number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size. Everything here is slow on purpose: this is a
// wind-down, not a race.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The moon dial: eight soft pieces turn together around one quiet moon. */
export const DIAL = {
  centreX: 640,
  centreY: 372,
  outerRadius: 218,
  innerRadius: 118,
  pieceCount: 8,
  /** Degrees a piece may be off its socket and still settle, gently: wide
      enough that a slow dial never overshoots a match, narrow enough that a
      settle still feels earned. */
  settleWindowDegrees: 7,
  /** The dial's top turning speed, degrees per second: slow, always. */
  maxTurnDegreesPerSecond: 16,
  /** How quickly the dial eases up to speed and back down again. */
  turnEase: 1.8,
};

/** How long a settled piece glows before the glow fades back to a soft light. */
export const SETTLE_GLOW_SECONDS = 2.5;

/** Dimming: brightness and volume fall smoothly from the opening to the dim end. */
export const DIMMING = {
  /** Brightness (1 = opening light) when every piece has settled. */
  endBrightness: 0.42,
  /** Sound volume (1 = opening volume) when every piece has settled. */
  endVolume: 0.14,
  /** Seconds over which a settle's dimming eases in, so light never jumps. */
  easeSeconds: 3.0,
};

export const BREATHING = {
  /** Slow breaths in the closing cue: in for 4 seconds, out for 6. */
  breaths: 3,
  inSeconds: 4,
  outSeconds: 6,
  holdSeconds: 0.8,
};

/** The eight pieces of the dial, each with its own soft colour and glyph. */
export const PIECES = [
  { id: 'moon', label: 'Moon', colour: '#e8d9a8' },
  { id: 'star', label: 'Star', colour: '#f4d35e' },
  { id: 'cloud', label: 'Cloud', colour: '#cfd8e8' },
  { id: 'drop', label: 'Raindrop', colour: '#9cc8e8' },
  { id: 'leaf', label: 'Leaf', colour: '#a8c8a0' },
  { id: 'feather', label: 'Feather', colour: '#e8c8d8' },
  { id: 'bell', label: 'Bell', colour: '#e8b88a' },
  { id: 'lantern', label: 'Lantern', colour: '#f0c078' },
];

export const PALETTE = {
  backdrop: '#1c2438',
  skyTop: '#2a3450',
  skyBottom: '#1a2033',
  panel: '#232c44',
  panelSoft: '#2c3752',
  text: '#e9e4d8',
  muted: '#a9b0c4',
  faint: '#7d86a0',
  moon: '#f2e6bd',
  ring: '#4a5578',
  socket: '#39415f',
  settled: '#d8c98a',
  breath: '#c8d8e8',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
