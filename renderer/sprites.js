// Pixel-Art des Tamagotchis, komplett als Farb-Raster im Code definiert.
// '.' = transparent, alles andere ist ein Key in COLORS.

const COLORS = {
  B: '#2b1d0e', // Umriss
  O: '#ffcb47', // Körper
  S: '#f0a93c', // Körper-Schatten (unten)
  K: '#2b1d0e', // Pupille
  P: '#ffcb47', // Wangen | alter Wert #ff9fb0
  M: '#7a3b1e', // offener Mund
  C: '#c0392b', // Schal
  H: '#e35c94', // Kronen-Edelstein (Pink)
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

// Kostüm-Overlays: eigene kleine Pixel-Rows, die zusätzlich zum Frame gezeichnet werden.
// Rows sind i.d.R. 12 Zeichen breit wie BODY_ROWS (nicht GRID_WIDTH=13, das schon vorher
// nicht zur tatsächlichen Sprite-Breite passte) — Ausnahme CROWN_ROWS, s.u. Ist eine Row
// breiter/schmaler als der Körper, gleicht ihr *_X_OFFSET (in drawAccessories()) das per
// horizontalem Versatz aus, damit sie trotzdem zentriert sitzt.
// HAT_ROWS/CROWN_ROWS sitzen direkt über Zeile 0 (Kopf), GLASSES_ROW/SUNGLASSES_ROW
// überdecken Zeile 4 (Augen), SCARF_ROWS überdeckt Zeile 7 (Mundbereich) + eine
// hängende Spitze in Zeile 8.
const HAT_ROWS = [
  '....BBB.....',
  '..BBBBBBB...',
];
const GLASSES_ROW = '..BBB..BBB..';
const SCARF_ROWS = [
  '.CCCCCCCCCC.',
  '........CC..',
];
// Breiteres, durchgehendes Visier statt zweier Einzelgläser — dadurch von der
// normalen Brille klar unterscheidbar, nicht nur über die (gleiche) Farbe.
const SUNGLASSES_ROW = '.BBBBBBBBBB.';
// 16 statt 12 Zeichen breit (erster Schritt Richtung eines detaillierteren Referenz-Designs:
// 3 sichtbare Zacken-Cluster + Karo-Edelstein-Band + zweifarbiges Gold), deshalb per
// CROWN_X_OFFSET um 2 Spalten nach links zentriert (s. drawAccessories()). Bewusst noch der
// warme Sprite-Umriss (B) statt reinem Schwarz aus der Vorlage, für denselben Look wie der
// Rest des Sprites — im Editor leicht auf eine eigene Farbe umstellbar, falls gewünscht.
const CROWN_ROWS = [
  '.......OO.......',
  '.....O.OO.O.....',
  '.O.H.OOOOOO.H.O.',
  'BOHOHOHOOHOHOHOB',
  'BOHOOOOOOOOOOHOB',
  'BSSSSSSSSSSSSSSB',
  'BBBBBBBBBBBBBBBB',
];
const CROWN_X_OFFSET = -2;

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

function drawPixelRow(ctx, row, originX, y, scale, xOffset = 0) {
  for (let x = 0; x < row.length; x++) {
    const key = row[x];
    if (key === '.') continue;
    ctx.fillStyle = COLORS[key] || '#000000';
    ctx.fillRect(originX + (x + xOffset) * scale, y, scale, scale);
  }
}

// Zeichnet alle aktiven Kostüm-Teile zusätzlich zum Frame. Muss nach drawFrame()
// aufgerufen werden, damit z.B. die Brille die Augen überdeckt statt umgekehrt.
// Krone geht vor Hut (falls beide aktiv wären), Sonnenbrille vor normaler Brille —
// jeweils dieselbe Kopf-/Augen-Zeile, das zuletzt Gezeichnete gewinnt.
function drawAccessories(ctx, originX, originY, scale, { hat, glasses, scarf, sunglasses, crown } = {}) {
  if (hat) {
    // Unterste Zeile bewusst 3 Reihen tiefer als "genau über dem Kopf" (- 3), damit sie die
    // schmale Kopfspitze (Zeile 0) überdeckt statt nur darüber zu schweben.
    HAT_ROWS.forEach((row, i) => {
      drawPixelRow(ctx, row, originX, originY - (HAT_ROWS.length - i - 3) * scale, scale);
    });
  }
  if (crown) {
    CROWN_ROWS.forEach((row, i) => {
      drawPixelRow(ctx, row, originX, originY - (CROWN_ROWS.length - i - 3) * scale, scale, CROWN_X_OFFSET);
    });
  }
  if (glasses) {
    drawPixelRow(ctx, GLASSES_ROW, originX, originY + 4 * scale, scale);
  }
  if (sunglasses) {
    drawPixelRow(ctx, SUNGLASSES_ROW, originX, originY + 4 * scale, scale);
  }
  if (scarf) {
    SCARF_ROWS.forEach((row, i) => {
      drawPixelRow(ctx, row, originX, originY + (7 + i) * scale, scale);
    });
  }
}

module.exports = { FRAMES, GRID_WIDTH, GRID_HEIGHT, drawFrame, drawIcon, drawAccessories };
