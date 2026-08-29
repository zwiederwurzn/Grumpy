// Pixel-Art des Tamagotchis, komplett als Farb-Raster im Code definiert.
// '.' = transparent, alles andere ist ein Key in COLORS.

const COLORS = {
  B: '#2b1d0e', // Umriss
  O: '#ffcb47', // Körper
  S: '#f0a93c', // Körper-Schatten (unten)
  K: '#2b1d0e', // Pupille
  P: '#ff9fb0', // Wangen
  M: '#7a3b1e', // offener Mund
};

const BODY_ROWS = [
  '....BBBB....',
  '..BBOOOOBB..',
  '.BOOOOOOOOB.',
  'BOOOOOOOOOOB',
  'BOOKOOOOKOOB', // Augen offen
  'BOOOOOOOOOOB',
  'BOPOOOOOOPOB', // Wangen
  'BOOOOOOOOOOB', // normaler Mundbereich
  'BOOOOOOOOOOB',
  '.BOOOOOOOOB.',
  '..BBSSSSBB..',
];

const EYES_CLOSED_ROW = 'BOOOOOOOOOOB';
const MOUTH_OPEN_ROW = 'BOOOOMMOOOOB';

const FEET_A = '...BB..BB...';
const FEET_B = '..BB....BB..';

const NO_CHEEKS_ROW = 'BOOOOOOOOOOB';

function buildFrame({ blink = false, eating = false, feet = 'A', sad = false } = {}) {
  const rows = BODY_ROWS.slice();
  if (blink || sad) rows[4] = EYES_CLOSED_ROW;
  if (eating) rows[7] = MOUTH_OPEN_ROW;
  if (sad) rows[6] = NO_CHEEKS_ROW; // keine geröteten Wangen, wenn krank/traurig
  rows.push(feet === 'A' ? FEET_A : FEET_B);
  return rows;
}

const FRAMES = {
  idle: [buildFrame({ feet: 'A' }), buildFrame({ feet: 'A', blink: true })],
  walk: [buildFrame({ feet: 'A' }), buildFrame({ feet: 'B' })],
  eat: [buildFrame({ feet: 'A', eating: true }), buildFrame({ feet: 'A' })],
  held: [buildFrame({ feet: 'A', blink: false })],
  sick: [buildFrame({ feet: 'A', sad: true }), buildFrame({ feet: 'B', sad: true })],
  sleep: [buildFrame({ feet: 'A', blink: true })],
};

const GRID_WIDTH = 13;
const GRID_HEIGHT = 12;

function drawFrame(ctx, rows, originX, originY, scale) {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const key = row[x];
      if (key === '.') continue;
      ctx.fillStyle = COLORS[key] || '#000000';
      ctx.fillRect(originX + x * scale, originY + y * scale, scale, scale);
    }
  }
}

// Zeichnet ein kleines animiertes Symbol (Herz/Schweißtropfen/Schlaf-Zzz) über dem Kopf.
function drawIcon(ctx, originX, originY, scale, tick, symbol, xFrac = 0.5) {
  const bob = Math.sin(tick / 6) * 2;
  ctx.font = `${scale * 1.8}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(symbol, originX + GRID_WIDTH * scale * xFrac, originY - scale * 0.4 + bob);
}

module.exports = { FRAMES, GRID_WIDTH, GRID_HEIGHT, drawFrame, drawIcon };
