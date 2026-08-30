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
  Z: '#8ecae6', // Schlaf-Symbol (Zzz)
};

// Drei getrennte Status-Icons statt eines generischen (der Tropfen deckte bisher Hunger/Laune/
// Sauberkeit/Krankheit gleichzeitig ab und war zu groß) — Marker-Zeichen ist bewusst generisch
// 'X', da jedes Icon nur eine Farbe braucht (per Aufruf übergeben statt über COLORS-Lookup, s.
// drawStatusIcon()). Kleiner als vorher (iconScale 0.4 statt 0.6 beim alten Tropfen).
const SICK_ROWS = [
  '....X....',
  '...XXX...',
  '..XXXXX..',
  '.XXXXXXX.',
  'XXXXXXXXX',
  'XXXXXXXXX',
  '.XXXXXXX.',
  '..XXXXX..',
];
const HUNGER_ROWS = [
  'XX......XX',
  'XX......XX',
  '.XXXXXXXX.',
  '.XXXXXXXX.',
  'XX......XX',
  'XX......XX',
];
const LOVE_ROWS = [
  '.XX.XX.',
  'XXXXXXX',
  'XXXXXXX',
  '.XXXXX.',
  '..XXX..',
  '...X...',
];

// Zeichnet ein Status-Icon mit seiner Unterkante bei (originX + GRID_WIDTH*scale*0.8, originY -
// scale*0.4 + bob) — dieselbe Position/xFrac wie der bisherige drawIcon()-Aufruf.
function drawStatusIcon(ctx, rows, color, originX, originY, scale, tick) {
  const iconScale = scale * 0.4;
  const bob = Math.sin(tick / 6) * 2;
  const width = rows[0].length * iconScale;
  const anchorX = originX + GRID_WIDTH * scale * 0.8 - width / 2;
  const anchorY = originY - scale * 0.4 + bob - rows.length * iconScale;
  for (let row = 0; row < rows.length; row++) {
    const line = rows[row];
    for (let col = 0; col < line.length; col++) {
      if (line[col] === '.') continue;
      ctx.fillStyle = color;
      ctx.fillRect(anchorX + col * iconScale, anchorY + row * iconScale, iconScale, iconScale);
    }
  }
}

function drawSickIcon(ctx, originX, originY, scale, tick) {
  drawStatusIcon(ctx, SICK_ROWS, '#5ec8f2', originX, originY, scale, tick);
}
function drawHungerIcon(ctx, originX, originY, scale, tick) {
  drawStatusIcon(ctx, HUNGER_ROWS, '#e8e0d0', originX, originY, scale, tick);
}
function drawLoveIcon(ctx, originX, originY, scale, tick) {
  drawStatusIcon(ctx, LOVE_ROWS, '#9a6b7a', originX, originY, scale, tick);
}

// Aufsteigende Zzz-Kaskade (Variante "Groß & fett" aus dem Mockup) statt 💤-Emoji, s.
// "Keine Emojis als Grafik-Ersatz"-Regel in CLAUDE.md. Eigene, feinere Pixelgröße als der
// Körper (halbe Zellgröße, s. drawSleepIcon()), da das 22x13-Raster bei voller Körper-Skalierung
// riesig neben dem nur 12 Spalten breiten Körper wirken würde.
const SLEEP_ROWS = [
  '.............ZZZZZZZZZ',
  '....................ZZ',
  '...................ZZ.',
  '..................ZZ..',
  '......ZZZZZZ.....ZZ...',
  '..........ZZ...ZZ.....',
  '.........ZZ...ZZ......',
  '........ZZ...ZZ.......',
  '......ZZ.....ZZZZZZZZZ',
  'ZZZZ..ZZZZZZ..........',
  '...Z..................',
  '..Z...................',
  'ZZZZ..................',
];

// Zeichnet die Zzz-Kaskade mit ihrer untersten Zeile bei (anchorX, anchorY) — wächst wie im
// Mockup nach oben rechts (großes Z oben, kleines Z unten links, ansteigend). Leichtes
// Auf-und-Ab wie beim bisherigen Emoji-Icon.
function drawSleepIcon(ctx, originX, originY, scale, tick) {
  const iconScale = scale / 2;
  const bob = Math.sin(tick / 6) * 2;
  const anchorX = originX + GRID_WIDTH * scale * 0.55;
  const anchorY = originY - scale * 1.5 + bob;
  const bottomRow = SLEEP_ROWS.length - 1;
  for (let row = 0; row < SLEEP_ROWS.length; row++) {
    const line = SLEEP_ROWS[row];
    for (let col = 0; col < line.length; col++) {
      if (line[col] === '.') continue;
      ctx.fillStyle = COLORS.Z;
      ctx.fillRect(anchorX + col * iconScale, anchorY - (bottomRow - row) * iconScale, iconScale, iconScale);
    }
  }
}

// Getränkedose als echte Bilddatei statt Farb-Raster (Grumpy-Projekt-Regel: keine Emojis, aber
// für Detailgrad wie Farbverläufe/feine Schattierung reicht das Zeichen-Raster-System nicht —
// dafür gibt's jetzt renderer/assets/*.png, per <img> geladen und mit drawImage() gezeichnet).
// canImage.src ist relativ zu index.html (renderer/), zeigt also auf renderer/assets/can.png.
// Bis die Datei existiert, zeichnet drawCan() einfach nichts (kein Crash, kein Platzhalter).
const canImage = new Image();
canImage.src = 'assets/can.png';

// Zeichnet die Dose zentriert um (x, y) mit der gewünschten Ziel-Höhe (Breite ergibt sich aus
// dem Seitenverhältnis der Bilddatei), optional gedreht (Radiant) — dieselbe Grafik dient sowohl
// für "steht"/"wird gehalten" (rotation 0) als auch für "liegt auf der Seite" (±90°) oder jede
// Zwischenposition während des Wurfs.
function drawCan(ctx, x, y, height, rotation = 0) {
  if (!canImage.complete || canImage.naturalWidth === 0) return;
  const width = height * (canImage.naturalWidth / canImage.naturalHeight);
  ctx.save();
  ctx.translate(x, y);
  if (rotation) ctx.rotate(rotation);
  ctx.drawImage(canImage, -width / 2, -height / 2, width, height);
  ctx.restore();
}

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
  // Augen bleiben bei "traurig" bewusst offen (nicht mehr über sad geschlossen) — sonst sieht
  // man nie Grumpys Augen, solange irgendein Stat kritisch ist, und die neuen Status-Icons
  // (Hunger/Liebe/Krank) sind dann die einzige sichtbare Information, ohne dass das Gesicht
  // komplett ausdruckslos wirkt.
  if (blink) rows[4] = EYES_CLOSED_ROW;
  if (eating) rows[7] = MOUTH_OPEN_ROW;
  if (sad) rows[6] = NO_CHEEKS_ROW; // keine geröteten Wangen, wenn krank/traurig
  rows.push(feet === 'A' ? FEET_A : FEET_B);
  return rows;
}

const FRAMES = {
  // Bewusst nur 1 Frame — vorher wechselte idle alle 350ms fix zwischen offen/blinzelnd
  // (dauerhaftes 50/50-Blinzeln statt "selten"). Das eigentliche Blinzeln ist jetzt ein
  // seltenes, zufälliges Extra (s. FRAMES.blink + blinking-State in pet.js).
  idle: [buildFrame({ feet: 'A' })],
  blink: [buildFrame({ feet: 'A', blink: true })],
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
// Nur noch fürs ♥-Hearting-Symbol genutzt (Sleep/Sick/Hunger/Love-Icons haben eigene
// drawXIcon()-Funktionen mit fester Farbe, s.o.). fillStyle explizit setzen — sonst übernimmt
// fillText() die zuletzt vom Körper-Zeichnen gesetzte Farbe (sah dadurch wie ein winziges
// schwarzes Herz statt eines echten Herzens aus).
function drawIcon(ctx, originX, originY, scale, tick, symbol, xFrac = 0.5) {
  const bob = Math.sin(tick / 6) * 2;
  ctx.font = `${scale * 1.8}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b81';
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

module.exports = { FRAMES, GRID_WIDTH, GRID_HEIGHT, drawFrame, drawIcon, drawAccessories, drawCan, drawSleepIcon, drawSickIcon, drawHungerIcon, drawLoveIcon };
