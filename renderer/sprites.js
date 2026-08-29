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

function buildFrame({ blink = false, eating = false, feet = 'A' } = {}) {
  const rows = BODY_ROWS.slice();
  if (blink) rows[4] = EYES_CLOSED_ROW;
  if (eating) rows[7] = MOUTH_OPEN_ROW;
  rows.push(feet === 'A' ? FEET_A : FEET_B);
  return rows;
}

const FRAMES = {
  idle: [buildFrame({ feet: 'A' }), buildFrame({ feet: 'A', blink: true })],
  walk: [buildFrame({ feet: 'A' }), buildFrame({ feet: 'B' })],
  eat: [buildFrame({ feet: 'A', eating: true }), buildFrame({ feet: 'A' })],
  held: [buildFrame({ feet: 'A', blink: false })],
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

function drawHearts(ctx, originX, originY, scale, tick) {
  const bob = Math.sin(tick / 6) * 2;
  ctx.font = `${scale * 2}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('♥', originX + GRID_WIDTH * scale * 0.5, originY - scale + bob);
}

module.exports = { FRAMES, GRID_WIDTH, GRID_HEIGHT, drawFrame, drawHearts };
