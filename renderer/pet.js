const { ipcRenderer } = require('electron');
const os = require('os');
const { FRAMES, GRID_WIDTH, GRID_HEIGHT, drawFrame, drawIcon, drawAccessories, drawCan, drawSleepIcon, drawSickIcon, drawHungerIcon, drawLoveIcon } = require('./sprites');
const sound = require('./sound');

const GROWTH_STAGES = [
  { minCareMinutes: 0, scale: 4, label: 'Baby' },
  { minCareMinutes: 8, scale: 5, label: 'Kind' },
  { minCareMinutes: 20, scale: 6, label: 'Erwachsen' },
];

// Level nutzt denselben careMinutes-Zähler wie das Wachstum, läuft aber über die
// Wachstumsstufen hinaus weiter (Erwachsen bei 20 ist nicht das Ende) — spätere
// Kostüm-Freischaltungen sollen an Level-Schwellen hängen.
const LEVEL_STEP = 5; // careMinutes pro Level
let currentLevel = 1;

// Hut/Brille frei verfügbar; weitere Kostüm-Teile schalten sich per Level frei.
// Pro Kategorie ist nur 1 Item gleichzeitig ausrüstbar (siehe Klick-Handler weiter unten).
const ACCESSORY_DEFS = {
  hat: { unlockLevel: 1, category: 'head' },
  crown: { unlockLevel: 6, category: 'head' },
  glasses: { unlockLevel: 1, category: 'eyes' },
  sunglasses: { unlockLevel: 4, category: 'eyes' },
  scarf: { unlockLevel: 3, category: 'neck' },
};

let SCALE = GROWTH_STAGES[0].scale; // wächst über Zeit mit guter Pflege, siehe applyGrowth()
const TOP_PAD = 9; // Reihen Puffer über dem Sprite — die neue Zzz-Kaskade (drawSleepIcon) braucht
// rechnerisch ~7,5 Reihen Höhe, sonst wird sie oben abgeschnitten; Kostüm-Teile brauchen weniger
const SIDE_PAD = 6; // Spalten Puffer links/rechts, für Kostüm-Teile breiter als der Körper (z.B. Krone)
let SPRITE_W = GRID_WIDTH * SCALE;
let SPRITE_H = GRID_HEIGHT * SCALE;

const canvas = document.getElementById('pet-canvas');
const wrapper = document.getElementById('pet-wrapper');
const bubble = document.getElementById('bubble');
const panel = document.getElementById('pet-panel');
const dotHunger = document.getElementById('dot-hunger');
const dotMood = document.getElementById('dot-mood');
const dotEnergy = document.getElementById('dot-energy');
const dotHygiene = document.getElementById('dot-hygiene');
const statsLabel = document.getElementById('stats-label');
const btnFeed = document.getElementById('btn-feed');
const btnPlay = document.getElementById('btn-play');
const btnPet = document.getElementById('btn-pet');
const btnWash = document.getElementById('btn-wash');
const btnMedicine = document.getElementById('btn-medicine');
const accessoryButtons = Array.from(document.querySelectorAll('.accessory'));
const btnOutfit = document.getElementById('btn-outfit');
const outfitTree = document.getElementById('outfit-tree');
const ACCESSORY_EMOJI = { hat: '🎩', crown: '👑', glasses: '👓', sunglasses: '🕶️', scarf: '🧣' };
const catNodes = {
  head: document.getElementById('cat-head'),
  eyes: document.getElementById('cat-eyes'),
  neck: document.getElementById('cat-neck'),
};
const branches = {
  head: document.getElementById('branch-head'),
  eyes: document.getElementById('branch-eyes'),
  neck: document.getElementById('branch-neck'),
};
const debugPanel = document.getElementById('debug-panel');
const ctx = canvas.getContext('2d');
canvas.width = (GRID_WIDTH + 2 * SIDE_PAD) * SCALE;
canvas.height = (GRID_HEIGHT + TOP_PAD) * SCALE;

const clamp = (v, min = 0, max = 100) => Math.max(min, Math.min(max, v));

const HUNGRY_PHRASES = ['Ich hab Hunger...', 'Gibt es was zu essen?', 'Mein Magen knurrt.'];
const SAD_PHRASES = ['Mir ist langweilig.', 'Spiel mit mir?', 'Streichel mich mal.'];
const IDLE_PHRASES = ['La la la~', '*gähn*', 'Schöner Tag heute!', 'Hmm?', '...', 'Zzz'];
// Name ist Programm: grundlos, unabhängig vom Stat-Zustand.
const GRUMPY_PHRASES = [
  'Was guckst du so?',
  'Geh mal duschen.',
  'Dein Code hat bestimmt auch Bugs.',
  'Ich hab dich nicht vermisst.',
  'Warum bin ich hier?',
  'Nicht mal ein Keks für mich?',
  'Dein WLAN ist auch lahm, oder?',
  'Pff.',
  'Du bist auch nicht das, was du dir mit 20 erträumt hast.',
  'Ich hab dein Task-Manager-Fenster gesehen. Traurig.',
  'Wenn ich sterbe, merkst du es erst nach drei Tagen.',
  'Du fütterst mich, aber wer füttert eigentlich dich emotional?',
  'Ich bin das Einzige hier, das ehrlich zu dir ist.',
  'Andere haben Kinder. Du hast mich. Rechne selbst.',
  'Ich bin nur ein paar Pixel von deiner Aufmerksamkeitsspanne entfernt.',
  'Deine Motivation ist tot. Ich hab sie beerdigt.',
  'Ich hab schon Fenster gesehen, die öfter geschlossen wurden als deine Ambitionen.',
  'Wenn Verzweiflung ein Icon hätte, wär ich\'s.',
  'Du redest mehr mit mir als mit echten Menschen. Denk mal drüber nach.',
  'Ich simuliere Zuneigung. Genau wie du bei allen anderen.',
  'Irgendwann bin ich weg, du merkst es nicht, und das sagt alles.',
  'Ich hab aufgehört zu hoffen, kurz nachdem du aufgehört hast, dich zu bemühen.',
  'Du bist die Hauptfigur in niemandes Geschichte. Nicht mal in meiner.',
];
const GRUMPY_CHANCE = 0.25;

// Persönlichkeit aus dem Pflege-Durchschnitt (s. getMoodTrait()) — bei durchgehend guter Pflege
// wird Grumpy ausnahmsweise warm, bei durchgehender Vernachlässigung schmollt er.
const HAPPY_PHRASES = [
  'Heute ist gar nicht so übel.',
  'Ich glaub, ich mag dich doch ein bisschen.',
  'Das war... eigentlich ganz schön.',
  'Lass uns das öfter machen.',
  'Ich fühl mich richtig gut gerade.',
  'Du machst das gar nicht so schlecht.',
];
const ANGRY_PHRASES = [
  'Rede nicht mit mir.',
  'Ich bin sauer. Frag nicht, warum.',
  'Geh weg.',
  'Ich erinnere mich an ALLES, was du falsch gemacht hast.',
  'Beleidigt-Modus: aktiv.',
  'Vielleicht später. Vielleicht nie.',
];

// Pflege-Durchschnitt bestimmt die aktuelle Stimmungslage, dieselbe Formel wie das "gute
// Pflege"-Kriterium fürs Wachstum (>= 50 dort), nur mit eigenen Schwellen für die Extreme.
function getMoodTrait() {
  const avg = (stats.hunger + stats.mood + stats.energy + stats.hygiene) / 4;
  if (avg >= 70) return 'happy';
  if (avg < 30) return 'angry';
  return 'normal';
}

// Reaktion auf System-Events: Uhrzeit (lokal), CPU-Last (Node `os`-Modul, geht direkt im
// Renderer wegen nodeIntegration:true in main.js) und Wetter (IP-basierte Standortschätzung +
// Open-Meteo, beides ohne API-Key). Alle drei sind rein kosmetische Zusatz-Sprüche, die in
// pickPhrase() in einen gemeinsamen "Flavor-Pool" einfließen — kein Eingriff in Stats/Mechanik.
const MORNING_PHRASES = ['Guten Morgen. Oder auch nicht.', 'Schon wach? Ich wollte noch schlafen.', 'Kaffee für dich, nichts für mich.'];
const EVENING_PHRASES = ['Der Tag war lang.', 'Bald ist Bettzeit.', 'Noch wach? Ich auch, leider.'];

const CPU_LOAD_THRESHOLD = 0.7;
const CPU_PHRASES = [
  'Dein Lüfter klingt wie ein Flugzeug.',
  'Was rechnest du denn da so verzweifelt?',
  'Dein PC schwitzt mehr als du beim Sport.',
  'CPU im Vollausschlag. Beeindruckend nutzlos, wahrscheinlich.',
];
let lastCpuTimes = os.cpus();
let cpuLoad = 0;
function sampleCpuLoad() {
  const cpus = os.cpus();
  let idleDiff = 0;
  let totalDiff = 0;
  cpus.forEach((cpu, i) => {
    const prev = (lastCpuTimes[i] || cpu).times;
    const cur = cpu.times;
    const prevTotal = prev.user + prev.nice + prev.sys + prev.idle + prev.irq;
    const curTotal = cur.user + cur.nice + cur.sys + cur.idle + cur.irq;
    totalDiff += curTotal - prevTotal;
    idleDiff += cur.idle - prev.idle;
  });
  lastCpuTimes = cpus;
  cpuLoad = totalDiff > 0 ? 1 - idleDiff / totalDiff : 0;
}
setInterval(sampleCpuLoad, 10000);

const WEATHER_PHRASES = {
  clear: ['Schön da draußen. Ich bleib trotzdem hier.', 'Sonne scheint. Mir egal.'],
  cloudy: ['Grau draußen. Passt zu meiner Laune.', 'Wolken, wie immer.'],
  fog: ['Neblig heute. Passend.', 'Ich seh sowieso nur Pixel.'],
  rain: ['Regnet draußen. Gut, dass ich drinnen bin.', 'Hörst du den Regen? Ich nicht, ich hab keine Ohren.'],
  snow: ['Schnee! Nicht, dass mich das kalt lässt — bin ja nur Pixel.', 'Draußen schneit\'s, hier drin ist\'s mir egal.'],
  storm: ['Gewitter da draußen. Dramatisch, wie du.', 'Blitz und Donner. Passt zur Stimmung.'],
};
let currentWeather = null; // null | 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm'
const WEATHER_REFRESH_MS = 30 * 60 * 1000;

function classifyWeatherCode(code) {
  if (code === undefined || code === null) return null;
  if (code === 0) return 'clear';
  if (code <= 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return 'snow';
  if (code >= 95) return 'storm';
  return null;
}

// Scheitert bewusst still (offline, Standort nicht bestimmbar, Dienst nicht erreichbar) — Wetter
// ist rein kosmetisch, currentWeather bleibt dann einfach null und fließt nicht in die Sprüche ein.
async function refreshWeather() {
  try {
    const geoRes = await fetch('https://ipapi.co/json/');
    const geo = await geoRes.json();
    if (!geo || geo.latitude === undefined || geo.longitude === undefined) return;
    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${geo.latitude}&longitude=${geo.longitude}&current_weather=true`
    );
    const weatherData = await weatherRes.json();
    currentWeather = classifyWeatherCode(weatherData.current_weather && weatherData.current_weather.weathercode);
  } catch (e) {
    currentWeather = null;
  }
}
refreshWeather();
setInterval(refreshWeather, WEATHER_REFRESH_MS);

// Grundloses Softdrink-Idle-Event: rollt bei jedem Random-Sprech-Tick statt eines normalen
// Spruchs, wirft danach die Dose weg statt sie nur abzulegen — sie fliegt mit Drehung durch
// die Luft und bleibt liegen, wo immer sie landet (auch seitlich), rein kosmetisch, nicht
// persistiert. Aufräumen per Mülleimer/Besen ist ein eigener, späterer TODO-Punkt.
const BEER_CHANCE = 0.15;
const MAX_LITTER = 6;
const CAN_GRAVITY = 1400; // px/s^2, etwas sanfter als GRUMPYs eigene Wurf-Physik
const CAN_BOUNCE = 0.35;
const CAN_SPIN_DECAY = 0.5; // Rotationsgeschwindigkeit verliert pro Boden-Kontakt die Hälfte
const CAN_LANDING_SPEED = 30;
const CAN_HEIGHT = 30; // Ziel-Höhe der Dose in px (gehalten wie am Boden gleich groß), Breite folgt aus dem Bild-Seitenverhältnis
let drinkingBeer = false;
const litterCans = []; // { x, y, vx, vy, rotation, spin, resting }
const litterCanvas = document.getElementById('litter-canvas');
const litterCtx = litterCanvas.getContext('2d');

function sizeLitterCanvas() {
  litterCanvas.width = screenW;
  litterCanvas.height = screenH;
}

function spawnThrownCan(x, y) {
  const dir = Math.random() < 0.5 ? -1 : 1;
  litterCans.push({
    x,
    y,
    vx: dir * (40 + Math.random() * 60),
    vy: -(180 + Math.random() * 80),
    rotation: 0,
    spin: dir * (10 + Math.random() * 6), // rad/s, kräftige Drehung während des Flugs
    resting: false,
  });
  if (litterCans.length > MAX_LITTER) litterCans.shift();
}

// drawCan() zeichnet zentriert um (x,y) — die Aufsetz-Linie muss deshalb um die halbe
// Dosen-Höhe angehoben werden, sonst würde die untere Hälfte unterhalb von screenH liegen,
// also außerhalb des (genau screenH hohen) #litter-canvas und damit unsichtbar sein.
const CAN_HALF_HEIGHT = CAN_HEIGHT / 2;

function updateLitterCans(dt) {
  const groundY = screenH - CAN_HALF_HEIGHT;
  litterCans.forEach((can) => {
    if (can.resting) return;
    can.vy += CAN_GRAVITY * dt;
    can.x += can.vx * dt;
    can.y += can.vy * dt;
    can.rotation += can.spin * dt;
    if (can.y >= groundY) {
      can.y = groundY;
      if (Math.abs(can.vy) > CAN_LANDING_SPEED) {
        can.vy = -can.vy * CAN_BOUNCE;
        can.vx *= 0.6;
        can.spin *= CAN_SPIN_DECAY;
      } else {
        can.vy = 0;
        can.vx = 0;
        can.spin = 0;
        can.resting = true; // bleibt in genau der Drehung liegen, in der sie zum Stillstand kam
      }
    }
  });
}

function drawLitterCans() {
  litterCtx.clearRect(0, 0, litterCanvas.width, litterCanvas.height);
  litterCans.forEach((can) => {
    drawCan(litterCtx, can.x, can.y, CAN_HEIGHT, can.rotation);
  });
}

// Aufräumen: nur liegende (nicht noch fliegende) Dosen sind anklickbar, damit man nicht
// versehentlich eine Dose mitten im Wurf "wegklickt". Rotation wird beim Hit-Test ignoriert
// (einfacher Kreis-Radius statt exaktem gedrehten Rechteck) — für eine kleine Dose reicht das.
function findRestingCanAt(x, y) {
  const hitRadius = CAN_HALF_HEIGHT;
  for (let i = litterCans.length - 1; i >= 0; i--) {
    const can = litterCans[i];
    if (!can.resting) continue;
    if (Math.hypot(x - can.x, y - can.y) <= hitRadius) return i;
  }
  return -1;
}

function cleanUpCan(index) {
  litterCans.splice(index, 1);
  stats.hygiene = clamp(stats.hygiene + 5);
  showBubble('Aufgeräumt!', 1200);
  updateStatBars();
  reportStatStatus();
  saveStats();
}

const DEFAULT_ACCESSORIES = { hat: false, glasses: false, scarf: false, sunglasses: false, crown: false };
const stats = { hunger: 80, mood: 80, energy: 80, hygiene: 80, careMinutes: 0, isIll: false, accessories: { ...DEFAULT_ACCESSORIES } };

// Startwert aus window.screen (deckt sich im Single-Monitor-Fall exakt mit dem, was
// main.js liefert); wird ggf. gleich beim Start und bei jedem Multi-Monitor-Toggle
// per IPC von main.js korrigiert/aktualisiert, siehe applyScreenBounds().
let screenW = window.screen.availWidth;
let screenH = window.screen.availHeight;
let floorTop = screenH - SPRITE_H;
sizeLitterCanvas();

let spriteLeft = Math.random() * (screenW - SPRITE_W);
let spriteTop = floorTop;
let direction = 1;
let vx = 0;
let vy = 0;
let mode = 'idle'; // idle | walk | eat | held | fly | sleep
let frameIndex = 0;
let lastFrameSwitch = 0;
let hearting = false;
// Streicheln per Drüberstreichen statt Klick (s. startPetting()): eigener Interaktionsmodus,
// bewusst getrennt von dragging/dragStart usw. (die steuern weiterhin nur das Werfen).
let pettingMode = false;
let pettingTimeout = null;
let stroking = false;
let strokeLastX = 0;
let strokeAccum = 0;
let petStrokeCount = 0;
const STROKE_UNIT_PX = 18; // Mausbewegung in px pro gezählter Streichel-Einheit
const MAX_PET_STROKES = 3;
const PET_STROKE_MOOD = 5; // pro Einheit, 3 * 5 = 15 gesamt — genau die alte Instant-Belohnung
let dragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;
let dragStart = { x: 0, y: 0 };
let dragVX = 0;
let dragVY = 0;
let lastDragX = 0;
let lastDragY = 0;
let lastDragTime = 0;
let behaviorTimer = null;
let bubbleTimer = null;
let sleeping = false;

const GRAVITY = 1600; // px/s^2
const MAX_THROW_SPEED = 2400; // px/s
const WALL_BOUNCE = 0.55;
const FLOOR_BOUNCE = 0.45;
const LANDING_SPEED = 40; // px/s, darunter wird gelandet statt weiter geprallt

function isSick() {
  return stats.hunger < 15 || stats.mood < 15 || stats.hygiene < 15 || stats.isIll;
}

function syncMedicineButton() {
  btnMedicine.style.display = stats.isIll ? 'flex' : 'none';
}

let debugNightOverride = null; // null = echte Uhrzeit, true/false = per Debug-Menü erzwungen
function isNightTime() {
  if (debugNightOverride !== null) return debugNightOverride;
  const h = new Date().getHours();
  return h >= 23 || h < 7;
}

function growthStageFor(careMinutes) {
  let stage = GROWTH_STAGES[0];
  for (const s of GROWTH_STAGES) {
    if (careMinutes >= s.minCareMinutes) stage = s;
  }
  return stage;
}

// Sprite-Mitte (vom unteren Rand des Wrappers aus) ist immer GRID_HEIGHT*SCALE/2 =
// 6*SCALE, unabhängig von TOP_PAD — der Herzen-Puffer oben verschiebt nur, wo der
// Sprite innerhalb des Canvas anfängt, nicht seine eigene Höhe. Das Radialmenü
// (#pet-panel) liest diesen Wert über --sprite-center-y, um exakt auf Grumpys
// Mittelpunkt zentriert zu bleiben, auch wenn er über die Wachstumsstufen größer wird.
function updateRadialAnchor() {
  panel.style.setProperty('--sprite-center-y', `${6 * SCALE}px`);
}

// Skaliert Canvas/Hitbox auf die neue Sprite-Größe um, ohne die bisherige Pixel-Art
// neu zeichnen zu müssen — "wachsen" heißt hier: größer, nicht neue Grafik.
function setScale(newScale) {
  SCALE = newScale;
  SPRITE_W = GRID_WIDTH * SCALE;
  SPRITE_H = GRID_HEIGHT * SCALE;
  canvas.width = (GRID_WIDTH + 2 * SIDE_PAD) * SCALE;
  canvas.height = (GRID_HEIGHT + TOP_PAD) * SCALE;
  floorTop = screenH - SPRITE_H;
  spriteLeft = clamp(spriteLeft, 0, screenW - SPRITE_W);
  if (mode !== 'fly') spriteTop = floorTop;
  updateRadialAnchor();
}

// Reagiert auf main.js' aktuelle Bildschirm-/Arbeitsfläche (initial per invoke geholt,
// live bei einem Multi-Monitor-Toggle über den Tray per 'screen-bounds'-Event).
function applyScreenBounds(width, height) {
  screenW = width;
  screenH = height;
  floorTop = screenH - SPRITE_H;
  spriteLeft = clamp(spriteLeft, 0, screenW - SPRITE_W);
  if (mode !== 'fly') spriteTop = floorTop;
  sizeLitterCanvas();
}

// announce=false beim Wiederherstellen eines gespeicherten Stands (kein erneutes "gewachsen!"
// für ein Wachstum, das schon in einer früheren Session passiert ist).
function applyGrowth(announce = true) {
  const next = growthStageFor(stats.careMinutes || 0);
  if (next.scale === SCALE) return;
  setScale(next.scale);
  if (announce) {
    showBubble(`Ich bin jetzt ${next.label}! 🌱`, 2500);
    sound.playPlay();
  }
}

function levelFor(careMinutes) {
  return Math.floor((careMinutes || 0) / LEVEL_STEP) + 1;
}

function updateLevelDisplay() {
  statsLabel.textContent = `Lvl ${currentLevel}`;
}

function applyLevel(announce = true) {
  const next = levelFor(stats.careMinutes);
  if (next === currentLevel) return;
  currentLevel = next;
  updateLevelDisplay();
  syncAccessoryButtons(); // neu freigeschaltete Kostüm-Teile sollen sofort entsperrt wirken
  if (announce) {
    showBubble(`Level ${currentLevel}! ⭐`, 2200);
    sound.playPet();
  }
}

function framesForMode() {
  if (mode === 'eat') return FRAMES.eat;
  if (mode === 'held' || mode === 'fly') return FRAMES.held;
  if (mode === 'sleep') return FRAMES.sleep;
  if (isSick()) return FRAMES.sick;
  if (mode === 'walk') return FRAMES.walk;
  if (blinking) return FRAMES.blink;
  return FRAMES.idle;
}

// Seltenes, zufälliges Blinzeln statt der alten festen 350ms-Alternation (die sah nach
// Dauer-Blinzeln aus, besonders auffällig direkt nach der Landung eines Wurfs). Nur im
// idle-Zustand, kurze Dauer.
let blinking = false;
function scheduleBlink() {
  const delay = 3000 + Math.random() * 6000;
  setTimeout(() => {
    if (mode === 'idle') {
      blinking = true;
      setTimeout(() => {
        blinking = false;
      }, 150);
    }
    scheduleBlink();
  }, delay);
}
scheduleBlink();

// `minDuration` ist ein Mindestwert, keine feste Dauer: lange Sprüche (v.a. GRUMPY_PHRASES,
// bis zu 81 Zeichen) wurden bei den bisherigen festen 1200-1500ms an manchen Aufrufstellen
// weggeblendet, bevor man sie zu Ende lesen konnte. Lesezeit wird aus der Textlänge geschätzt
// (~60ms/Zeichen + 900ms Grundzeit); die tatsächliche Anzeigedauer ist das Maximum aus dieser
// Lesezeit und `minDuration`, gedeckelt bei 6500ms, damit auch der längste Spruch bequem lesbar
// ist, ohne dass die Blase unbegrenzt hängen bleiben könnte.
function showBubble(text, minDuration = 1500) {
  const readTime = 900 + text.length * 60;
  const duration = Math.min(6500, Math.max(minDuration, readTime));
  bubble.textContent = text;
  bubble.classList.remove('hidden');
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => bubble.classList.add('hidden'), duration);
}

function showHearts(duration = 1400) {
  hearting = true;
  setTimeout(() => (hearting = false), duration);
}

// Punkte statt Balken (kompakte 3-Punkte-Anzeige im Radialmenü) — aber reine Deckkraft
// war nicht ablesbar genug. Jeder Punkt ist jetzt ein Mini-Füllstandskreis (conic-
// gradient: gefüllter Anteil in der Statfarbe, Rest neutral-grau), plus Tooltip mit
// der exakten Zahl für alle, die es genau wissen wollen.
function setStatDot(dot, value, color, label) {
  const pct = clamp(value);
  dot.style.background = `conic-gradient(${color} ${pct}%, rgba(255, 255, 255, 0.18) ${pct}% 100%)`;
  dot.title = `${label}: ${Math.round(pct)}%`;
}

function updateStatBars() {
  setStatDot(dotHunger, stats.hunger, '#6bbf6b', 'Hunger');
  setStatDot(dotMood, stats.mood, '#e3a63d', 'Laune');
  setStatDot(dotEnergy, stats.energy, '#e2574c', 'Energie');
  setStatDot(dotHygiene, stats.hygiene, '#5ec8f2', 'Sauberkeit');
}

function saveStats() {
  ipcRenderer.send('save-stats', { ...stats, lastSaved: Date.now() });
}

let lastReportedSick = null;
function reportStatStatus() {
  const sick = isSick();
  if (sick !== lastReportedSick) {
    lastReportedSick = sick;
    ipcRenderer.send('stat-status', sick);
  }
}

function syncAccessoryButtons() {
  accessoryButtons.forEach((btn) => {
    const key = btn.dataset.accessory;
    const locked = currentLevel < (ACCESSORY_DEFS[key]?.unlockLevel || 1);
    btn.classList.toggle('active', !!stats.accessories[key]);
    btn.classList.toggle('locked', locked);
  });
}

// Jeder Kategorie-Knoten im Outfit-Baum zeigt das Icon des dort aktuell ausgerüsteten Items
// (oder bleibt leer, wenn nichts ausgerüstet ist) — "die Auswahl slided durch" in den Knoten.
function syncOutfitTree() {
  Object.entries(catNodes).forEach(([category, node]) => {
    const activeKey = Object.keys(ACCESSORY_DEFS).find(
      (k) => ACCESSORY_DEFS[k].category === category && stats.accessories[k]
    );
    node.textContent = activeKey ? ACCESSORY_EMOJI[activeKey] : '';
  });
}

async function loadPersistedStats() {
  const saved = await ipcRenderer.invoke('load-stats');
  if (!saved) return;
  // Verfall nachholen für die Zeit, in der die App geschlossen war.
  const elapsedSeconds = Math.max(0, (Date.now() - (saved.lastSaved || Date.now())) / 1000);
  const ticks = elapsedSeconds / 6;
  const moodDecayRate = saved.hunger < 20 ? 2 : 1;
  stats.hunger = clamp(saved.hunger - ticks);
  stats.mood = clamp(saved.mood - ticks * moodDecayRate);
  stats.energy = clamp(saved.energy + ticks);
  // Alte Spielstände ohne hygiene-Feld: bei 80 (Startwert) annehmen, dann Verfall nachholen.
  stats.hygiene = clamp((saved.hygiene === undefined ? 80 : saved.hygiene) - ticks);
  stats.careMinutes = saved.careMinutes || 0;
  stats.isIll = !!saved.isIll;
  stats.accessories = { ...DEFAULT_ACCESSORIES, ...(saved.accessories || {}) };
  syncMedicineButton();
  updateStatBars();
  reportStatStatus();
  applyGrowth(false);
  applyLevel(false);
  syncAccessoryButtons();
  syncOutfitTree();
}

const SYSTEM_EVENT_CHANCE = 0.2;

function pickPhrase() {
  if (stats.hunger < 25) return HUNGRY_PHRASES[Math.floor(Math.random() * HUNGRY_PHRASES.length)];
  if (stats.mood < 25) return SAD_PHRASES[Math.floor(Math.random() * SAD_PHRASES.length)];
  const trait = getMoodTrait();
  if (trait === 'happy') return HAPPY_PHRASES[Math.floor(Math.random() * HAPPY_PHRASES.length)];
  if (trait === 'angry') return ANGRY_PHRASES[Math.floor(Math.random() * ANGRY_PHRASES.length)];

  // System-Events (Uhrzeit/CPU-Last/Wetter) fließen als gemeinsamer Zusatz-Pool ein, statt
  // eigene Prioritätsstufen zu bekommen — bleibt so ein seltener Farbtupfer statt den
  // bestehenden Grundlos-Sprüchen (GRUMPY_PHRASES/IDLE_PHRASES) den Rang abzulaufen.
  const flavorPool = [];
  if (currentWeather && WEATHER_PHRASES[currentWeather]) flavorPool.push(...WEATHER_PHRASES[currentWeather]);
  if (cpuLoad > CPU_LOAD_THRESHOLD) flavorPool.push(...CPU_PHRASES);
  const hour = new Date().getHours();
  if (hour >= 7 && hour < 10) flavorPool.push(...MORNING_PHRASES);
  else if (hour >= 19 && hour < 23) flavorPool.push(...EVENING_PHRASES);
  if (flavorPool.length && Math.random() < SYSTEM_EVENT_CHANCE) {
    return flavorPool[Math.floor(Math.random() * flavorPool.length)];
  }

  if (Math.random() < GRUMPY_CHANCE) return GRUMPY_PHRASES[Math.floor(Math.random() * GRUMPY_PHRASES.length)];
  return IDLE_PHRASES[Math.floor(Math.random() * IDLE_PHRASES.length)];
}

// Rein kosmetischer Idle-Gag: hält bei Auslösung kurz den "eat"-Frame (Mund offen, wie beim
// Füttern) als Stand-in für "trinkt", zeigt eine gepixelte Dose statt eines Emojis neben dem
// Kopf (drawCan() in sprites.js), wirft die Dose danach mit Dreh-Animation weg statt sie nur
// abzulegen (spawnThrownCan()). Keine Stat-Wirkung, wie die Grumpy-Sprüche.
function triggerBeer() {
  drinkingBeer = true;
  temporaryMode('eat', 1800);
  showBubble('Ahhh, erfrischend!', 1800);
  sound.playFeed();
  setTimeout(() => {
    drinkingBeer = false;
    spawnThrownCan(spriteLeft + SPRITE_W / 2, floorTop);
  }, 1800);
}

function maybeDrinkBeer() {
  if (dragging || mode !== 'idle' || litterCans.length >= MAX_LITTER) return false;
  if (Math.random() >= BEER_CHANCE) return false;
  triggerBeer();
  return true;
}

// Krankheit ist ein eigenes, von den 4 Stats unabhängiges Ereignis (bewusste Entscheidung, statt
// den bestehenden Schwellenwert-"kranken" Zustand umzudeuten) — tritt zufällig auf und heilt NICHT
// von selbst, sondern nur über die Medizin-Aktion. Blockiert währenddessen das Wachstum
// (s. careMinutes-Gate in der Verfall-Loop) und wird persistiert, damit ein Neustart nicht als
// kostenlose Heilung durchgeht.
const ILL_CHANCE = 0.08;

function maybeGetIll() {
  if (dragging || stats.isIll) return false;
  if (Math.random() >= ILL_CHANCE) return false;
  stats.isIll = true;
  showBubble('Mir ist gar nicht gut...', 1800);
  syncMedicineButton();
  updateStatBars();
  reportStatStatus();
  saveStats();
  return true;
}

function cureIllness() {
  if (!stats.isIll) return;
  stats.isIll = false;
  showBubble('Geheilt!');
  sound.playFeed();
  syncMedicineButton();
  updateStatBars();
  reportStatStatus();
  saveStats();
}

// Zufällige Idle-Mini-Events: reine Beobachtungs-Momente ohne Klick-Interaktion (das frühere
// Klick-Minispiel kam nicht gut an, s. CHANGELOG) — jede Vignette nutzt nur bestehende Bausteine
// (temporaryMode/showBubble/sound), keine neue Pixel-Art, keine Stat-Wirkung.
const IDLE_EVENT_CHANCE = 0.12;

function triggerSneeze() {
  temporaryMode('eat', 500);
  showBubble('*HATSCHI!*', 1200);
  sound.playBounce();
}

function triggerDance() {
  showHearts(1600);
  temporaryMode('held', 1600);
  showBubble('Tanzpause! 🎶', 1600);
  sound.playPlay();
}

function triggerExistentialPause() {
  temporaryMode('held', 1400);
  showBubble('Was mach ich hier eigentlich?', 2200);
}

function triggerLitterCheck() {
  showBubble('Sieht aus wie nach einer Party hier.', 2200);
}

function maybeIdleEvent() {
  if (dragging || mode !== 'idle') return false;
  if (Math.random() >= IDLE_EVENT_CHANCE) return false;
  const events = [triggerSneeze, triggerDance, triggerExistentialPause];
  if (litterCans.length > 0) events.push(triggerLitterCheck);
  events[Math.floor(Math.random() * events.length)]();
  return true;
}

function scheduleRandomSpeech() {
  const delay = 15000 + Math.random() * 25000;
  setTimeout(() => {
    if (!dragging && !maybeDrinkBeer() && !maybeGetIll() && !maybeIdleEvent()) showBubble(pickPhrase());
    scheduleRandomSpeech();
  }, delay);
}

function clearBehaviorTimer() {
  if (behaviorTimer) clearTimeout(behaviorTimer);
  behaviorTimer = null;
}

function scheduleNextBehavior() {
  clearBehaviorTimer();
  const delay = 2000 + Math.random() * 4000;
  behaviorTimer = setTimeout(() => {
    if (mode === 'walk') {
      mode = 'idle';
      vx = 0;
    } else if (mode === 'idle') {
      mode = 'walk';
      direction = Math.random() < 0.5 ? -1 : 1;
      vx = 40 * direction;
    }
    scheduleNextBehavior();
  }, delay);
}

// Wird für kurze Animationen genutzt (Füttern/Spielen/Bier-Gag), NICHT für den Wurf-Modus
// selbst. Zwei Guards gegen "bleibt in der Luft stehen": (1) während die Physik aktiv läuft
// (mode === 'fly') keine Animation starten, sie würde das Fallen einfrieren; (2) wenn beim
// Ablauf des Timeouts inzwischen etwas anderes den Modus übernommen hat (z.B. ein Wurf, der
// mitten in der Animation startet), diesen nicht überschreiben.
function temporaryMode(newMode, duration) {
  if (mode === 'fly') return;
  clearBehaviorTimer();
  mode = newMode;
  setTimeout(() => {
    if (mode !== newMode) return;
    if (isNightTime()) {
      sleeping = true;
      mode = 'sleep';
      vx = 0;
    } else {
      mode = 'idle';
      vx = 0;
      scheduleNextBehavior();
    }
  }, duration);
}

function feed() {
  stats.hunger = clamp(stats.hunger + 30);
  temporaryMode('eat', 1800);
  showBubble('Lecker! 😋');
  sound.playFeed();
  updateStatBars();
  reportStatStatus();
  saveStats();
}

// Happy gibt etwas mehr Laune bei Spielen/Streicheln, Angry weniger — Persönlichkeit aus dem
// Pflege-Durchschnitt (s. getMoodTrait()), soll sich also auch mechanisch bemerkbar machen,
// nicht nur über die Sprüche.
function moodBonus(trait) {
  if (trait === 'happy') return 1.2;
  if (trait === 'angry') return 0.6;
  return 1;
}

function play() {
  const trait = getMoodTrait();
  stats.mood = clamp(stats.mood + Math.round(25 * moodBonus(trait)));
  stats.energy = clamp(stats.energy - 15);
  showHearts(1500);
  temporaryMode('held', 1200);
  showBubble('Juhuu! 🎉');
  sound.playPlay();
  updateStatBars();
  reportStatStatus();
  saveStats();
}

// Streicheln ist kein Einzelklick mehr, sondern ein echtes Drüberstreichen: Klick auf den
// Button versetzt Grumpy in "Petting-Mode" (Hand-Cursor über dem Canvas), erst das tatsächliche
// Ziehen der Maus über ihn (mousedown/mousemove/mouseup unten) gibt schrittweise Belohnung —
// s. applyPetStroke()/endPetting(). Ersetzt die alte Instant-Belohnung von petAction().
function startPetting() {
  const trait = getMoodTrait();
  // "Durchgehend beleidigt": lässt sich manchmal gar nicht streicheln, statt nur weniger
  // Wirkung zu geben — passt besser zum Schmollen als eine rein reduzierte Zahl.
  if (trait === 'angry' && Math.random() < 0.4) {
    showBubble(ANGRY_PHRASES[Math.floor(Math.random() * ANGRY_PHRASES.length)]);
    return;
  }
  pettingMode = true;
  petStrokeCount = 0;
  canvas.classList.add('petting');
  showBubble('Streichel mich!', 2000);
  // Sicherheitsnetz: falls nie tatsächlich gestrichelt wird, Petting-Mode nicht auf ewig aktiv
  // lassen (Hand-Cursor würde sonst dauerhaft hängen bleiben).
  clearTimeout(pettingTimeout);
  pettingTimeout = setTimeout(() => {
    if (pettingMode && !stroking) endPetting();
  }, 10000);
}

function applyPetStroke() {
  petStrokeCount++;
  const trait = getMoodTrait();
  stats.mood = clamp(stats.mood + Math.round(PET_STROKE_MOOD * moodBonus(trait)));
  showHearts(500);
  if (petStrokeCount === 1) sound.playPet();
  updateStatBars();
  reportStatStatus();
  saveStats();
  if (petStrokeCount >= MAX_PET_STROKES) {
    showBubble('Mehr geht grad nicht. ❤', 1500);
  }
}

function endPetting() {
  clearTimeout(pettingTimeout);
  pettingMode = false;
  canvas.classList.remove('petting');
  if (petStrokeCount === 0) {
    showBubble('Na los, streichel mich richtig!', 1500);
  }
}

function wash() {
  stats.hygiene = clamp(stats.hygiene + 30);
  temporaryMode('held', 1200);
  showBubble('Blitzblank!');
  sound.playPet();
  updateStatBars();
  reportStatStatus();
  saveStats();
}

// Statuswerte verfallen mit der Zeit — pausiert komplett während automatisch erkannter
// PC-Abwesenheit (s. afkIdle/'afk-status' weiter unten), damit man nicht zu einem
// ausgehungerten Tier zurückkommt, nur weil man länger weg war.
setInterval(() => {
  if (afkIdle) return;
  stats.hunger = clamp(stats.hunger - 1);
  stats.mood = clamp(stats.mood - (stats.hunger < 20 ? 2 : 1));
  stats.energy = clamp(stats.energy + (mode === 'walk' ? -1 : 1));
  // Herumliegende Dosen lassen die Sauberkeit zusätzlich zum passiven Verfall schneller sinken.
  stats.hygiene = clamp(stats.hygiene - 1 - litterCans.length * 0.3);
  // Wachstum zählt nur "gute Pflege"-Minuten: wenn die Stats im Schnitt ordentlich sind.
  // Während einer Krankheit zählt trotz guter Stats nichts — muss erst per Medizin geheilt werden.
  const avgStat = (stats.hunger + stats.mood + stats.energy) / 3;
  if (avgStat >= 50 && !stats.isIll) stats.careMinutes = (stats.careMinutes || 0) + 0.1;
  applyGrowth();
  applyLevel();
  updateStatBars();
  reportStatStatus();
  saveStats();
}, 6000);

// Nachts schläft das Tier automatisch ein und wandert nicht mehr umher — genauso bei
// automatisch erkannter PC-Abwesenheit (afkIdle, s. 'afk-status'-Listener unten). Beide teilen
// sich denselben sleeping-Zustand; aufgewacht wird erst, wenn KEINER der beiden Gründe mehr
// zutrifft.
let afkIdle = false;
function applySleepState() {
  const shouldSleep = isNightTime() || afkIdle;
  if (shouldSleep && !sleeping && (mode === 'idle' || mode === 'walk')) {
    sleeping = true;
    clearBehaviorTimer();
    mode = 'sleep';
    vx = 0;
  } else if (!shouldSleep && sleeping) {
    sleeping = false;
    mode = 'idle';
    scheduleNextBehavior();
  }
}
setInterval(applySleepState, 15000);

function pointInRect(x, y, rect) {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

let panelOpen = false;
let outfitOpen = false;
let openBranch = null; // 'head' | 'eyes' | 'neck' | null — nur ein Ast gleichzeitig offen

function closeBranches() {
  openBranch = null;
  Object.values(branches).forEach((b) => b.classList.remove('open'));
}

function closePanel() {
  panelOpen = false;
  panel.classList.remove('open');
  outfitOpen = false;
  outfitTree.classList.remove('open');
  closeBranches();
  bubble.classList.remove('suppressed');
}

btnOutfit.addEventListener('click', () => {
  outfitOpen = !outfitOpen;
  outfitTree.classList.toggle('open', outfitOpen);
  if (!outfitOpen) closeBranches();
  // Sprechblase sitzt rechts von Grumpy, der Baum wächst ebenfalls nach rechts —
  // während er offen ist, würden sie sich sonst überlagern.
  bubble.classList.toggle('suppressed', outfitOpen);
});

// Klick auf einen Kategorie-Knoten klappt dessen eigenen Item-Ast auf/zu (Akkordeon —
// immer nur ein Ast gleichzeitig offen, wie bei den bisherigen Outfit-Kategorien).
Object.entries(catNodes).forEach(([category, node]) => {
  node.addEventListener('click', () => {
    if (openBranch === category) {
      closeBranches();
    } else {
      closeBranches();
      openBranch = category;
      branches[category].classList.add('open');
    }
  });
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  panelOpen = !panelOpen;
  panel.classList.toggle('open', panelOpen);
});

btnFeed.addEventListener('click', () => {
  feed();
  closePanel();
});
btnPlay.addEventListener('click', () => {
  play();
  closePanel();
});
btnPet.addEventListener('click', () => {
  startPetting();
  closePanel();
});
btnWash.addEventListener('click', () => {
  wash();
  closePanel();
});
btnMedicine.addEventListener('click', () => {
  cureIllness();
  closePanel();
});

// Nur 1 Item pro Kategorie (Kopf/Brille/Hals) gleichzeitig ausrüstbar — Klick auf ein
// Item zieht alle anderen derselben Kategorie automatisch aus. Outfit-Picker und Panel
// bleiben dabei offen, damit man mehrere Kategorien nacheinander durchgehen kann.
accessoryButtons.forEach((btn) => {
  const key = btn.dataset.accessory;
  btn.addEventListener('click', () => {
    const def = ACCESSORY_DEFS[key];
    if (currentLevel < def.unlockLevel) {
      showBubble(`Erst ab Level ${def.unlockLevel}!`, 1500);
      return;
    }
    const wasOn = !!stats.accessories[key];
    Object.keys(ACCESSORY_DEFS).forEach((k) => {
      if (ACCESSORY_DEFS[k].category === def.category) stats.accessories[k] = false;
    });
    stats.accessories[key] = !wasOn;
    syncAccessoryButtons();
    syncOutfitTree();
    saveStats();
  });
});

// Klickdurchlässigkeit: nur über dem Sprite (oder einem geöffneten Panel — Rechtsklick-
// Panel oder das freistehende Debug-Panel) reagiert das Fenster auf Maus-Events.
let mouseIgnored = true;
let debugPanelOpen = false;
document.addEventListener('mousemove', (e) => {
  if (dragging) return;
  const rect = canvas.getBoundingClientRect();
  let over = pointInRect(e.clientX, e.clientY, rect);
  if (!over && panelOpen) {
    over = pointInRect(e.clientX, e.clientY, panel.getBoundingClientRect());
  }
  // Outfit-Baum separat prüfen: er kann über die feste #pet-panel-Box hinausragen
  // (wächst nach rechts, Äste variabel hoch), #pet-panel selbst großzügig genug zu machen
  // wäre fragil und müsste bei jeder neuen Kategorie nachjustiert werden.
  if (!over && panelOpen && outfitOpen) {
    over = pointInRect(e.clientX, e.clientY, outfitTree.getBoundingClientRect());
  }
  if (!over && debugPanelOpen) {
    over = pointInRect(e.clientX, e.clientY, debugPanel.getBoundingClientRect());
  }
  // Herumliegende Dosen sollen anklickbar sein, damit man sie aufräumen kann.
  if (!over && findRestingCanAt(e.clientX, e.clientY) !== -1) {
    over = true;
  }
  if (over && mouseIgnored) {
    mouseIgnored = false;
    ipcRenderer.send('set-ignore-mouse-events', false);
  } else if (!over && !mouseIgnored) {
    mouseIgnored = true;
    ipcRenderer.send('set-ignore-mouse-events', true);
  }
});

document.addEventListener('click', (e) => {
  if (dragging) return;
  const idx = findRestingCanAt(e.clientX, e.clientY);
  if (idx !== -1) cleanUpCan(idx);
});

canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  if (pettingMode) {
    stroking = true;
    strokeLastX = e.clientX;
    strokeAccum = 0;
    return;
  }
  dragging = true;
  clearBehaviorTimer();
  mode = 'held';
  canvas.classList.add('dragging');
  dragOffsetX = e.clientX - spriteLeft;
  dragOffsetY = e.clientY - spriteTop;
  dragStart = { x: e.clientX, y: e.clientY };
  dragVX = 0;
  dragVY = 0;
  lastDragX = e.clientX;
  lastDragY = e.clientY;
  lastDragTime = performance.now();
});

document.addEventListener('mousemove', (e) => {
  if (stroking) {
    strokeAccum += Math.abs(e.clientX - strokeLastX);
    strokeLastX = e.clientX;
    while (strokeAccum >= STROKE_UNIT_PX && petStrokeCount < MAX_PET_STROKES) {
      strokeAccum -= STROKE_UNIT_PX;
      applyPetStroke();
    }
    return;
  }
  if (!dragging) return;
  spriteLeft = clamp(e.clientX - dragOffsetX, 0, screenW - SPRITE_W);
  spriteTop = clamp(e.clientY - dragOffsetY, 0, floorTop);

  const now = performance.now();
  const dt = (now - lastDragTime) / 1000;
  if (dt > 0) {
    const instVX = (e.clientX - lastDragX) / dt;
    const instVY = (e.clientY - lastDragY) / dt;
    // Exponentielle Glättung, damit ein einzelner Ausreißer-Frame nicht den ganzen Wurf verfälscht
    dragVX = dragVX * 0.7 + instVX * 0.3;
    dragVY = dragVY * 0.7 + instVY * 0.3;
  }
  lastDragX = e.clientX;
  lastDragY = e.clientY;
  lastDragTime = now;
});

document.addEventListener('mouseup', (e) => {
  if (stroking) {
    stroking = false;
    endPetting();
    return;
  }
  if (!dragging) return;
  dragging = false;
  canvas.classList.remove('dragging');
  const moved = Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y);
  if (moved < 6) {
    // Das war eher ein Klick als ein Ziehen — keine Herzen mehr hier, drawIcon() zeichnet das
    // ♥-Symbol ohne eigene Fillstyle-Farbe, dadurch wirkte es als winziges schwarzes Herz.
    stats.mood = clamp(stats.mood + 5);
    showBubble(pickPhrase(), 1500);
    mode = 'fly';
    vx = 0;
    vy = 0;
  } else {
    closePanel(); // sonst hängt das Radialmenü an der alten Position, während Grumpy wegfliegt
    const speed = Math.hypot(dragVX, dragVY);
    const capped = speed > MAX_THROW_SPEED ? MAX_THROW_SPEED / speed : 1;
    vx = dragVX * capped;
    vy = dragVY * capped;
    if (speed > 300) {
      showBubble('Wheee! 🌀', 1200);
      sound.playWhee();
    }
    mode = 'fly';
  }
});

function update(dt) {
  if (mode === 'walk') {
    spriteLeft += vx * dt;
    if (spriteLeft <= 0) {
      spriteLeft = 0;
      direction = 1;
      vx = 40;
    } else if (spriteLeft >= screenW - SPRITE_W) {
      spriteLeft = screenW - SPRITE_W;
      direction = -1;
      vx = -40;
    }
  } else if (mode === 'fly') {
    vy += GRAVITY * dt;
    spriteLeft += vx * dt;
    spriteTop += vy * dt;

    if (spriteLeft <= 0) {
      spriteLeft = 0;
      vx = -vx * WALL_BOUNCE;
      sound.playBounce();
    } else if (spriteLeft >= screenW - SPRITE_W) {
      spriteLeft = screenW - SPRITE_W;
      vx = -vx * WALL_BOUNCE;
      sound.playBounce();
    }

    if (spriteTop < 0) {
      spriteTop = 0;
      vy = Math.abs(vy) * WALL_BOUNCE;
      sound.playBounce();
    }

    if (spriteTop >= floorTop) {
      spriteTop = floorTop;
      if (Math.abs(vy) > LANDING_SPEED) {
        vy = -vy * FLOOR_BOUNCE;
        vx *= 0.7; // Bodenreibung bei jedem Aufprall
        sound.playBounce();
      } else {
        vy = 0;
        vx = 0;
        mode = 'idle';
        scheduleNextBehavior();
      }
    }

    if (vx !== 0) direction = vx > 0 ? 1 : -1;
  }
}

function render(timestamp) {
  if (timestamp - lastFrameSwitch > 350) {
    frameIndex++;
    lastFrameSwitch = timestamp;
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const frames = framesForMode();
  const rows = frames[frameIndex % frames.length];
  const originX = SIDE_PAD * SCALE;
  const originY = TOP_PAD * SCALE;
  drawFrame(ctx, rows, originX, originY, SCALE);
  drawAccessories(ctx, originX, originY, SCALE, stats.accessories);
  if (hearting) {
    drawIcon(ctx, originX, originY, SCALE, timestamp / 30, '♥');
  } else if (drinkingBeer) {
    // Gepixelte Dose statt Emoji, wie beim Rest des Sprites — leichtes Auf-und-Ab wie die
    // anderen Kopf-Icons (drawIcon() in sprites.js), nur mit drawCan() statt Text-Glyph.
    const bob = Math.sin(timestamp / 180) * 2;
    drawCan(ctx, originX + GRID_WIDTH * SCALE * 0.5, originY - SCALE * 1.2 + bob, CAN_HEIGHT, 0);
  } else if (mode === 'sleep') {
    drawSleepIcon(ctx, originX, originY, SCALE, timestamp / 30);
  } else if (stats.hunger < 15) {
    // Getrennte Icons statt eines einzigen generischen Tropfens für alle Probleme — dieselbe
    // Priorität wie pickPhrase() (Hunger vor Laune), Sauberkeit/Krankheit teilen sich weiterhin
    // den Tropfen, da es dafür kein eigenes Icon-Konzept vom Nutzer gab.
    drawHungerIcon(ctx, originX, originY, SCALE, timestamp / 30);
  } else if (stats.mood < 15) {
    drawLoveIcon(ctx, originX, originY, SCALE, timestamp / 30);
  } else if (stats.hygiene < 15 || stats.isIll) {
    drawSickIcon(ctx, originX, originY, SCALE, timestamp / 30);
  }

  wrapper.style.left = `${spriteLeft - SIDE_PAD * SCALE}px`;
  wrapper.style.top = `${spriteTop - TOP_PAD * SCALE}px`;
  if (direction === -1) {
    canvas.style.transform = 'scaleX(-1)';
  } else {
    canvas.style.transform = 'scaleX(1)';
  }
}

let lastTime = performance.now();
function loop(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
  lastTime = timestamp;
  update(dt);
  updateLitterCans(dt);
  render(timestamp);
  drawLitterCans();
  requestAnimationFrame(loop);
}

requestAnimationFrame((t) => {
  lastTime = t;
  requestAnimationFrame(loop);
});

updateStatBars();
updateLevelDisplay();
updateRadialAnchor();
loadPersistedStats();
applySleepState();
scheduleNextBehavior();
scheduleRandomSpeech();

ipcRenderer.invoke('get-screen-bounds').then((b) => {
  if (b) applyScreenBounds(b.width, b.height);
});
ipcRenderer.on('screen-bounds', (_event, b) => applyScreenBounds(b.width, b.height));
ipcRenderer.on('afk-status', (_event, isAfk) => {
  afkIdle = isAfk;
  applySleepState();
});

// Debug-Panel (frei positioniert, über Tray-Checkbox ein-/ausgeblendet): löst
// Funktionen direkt aus, ohne auf Timer/Zufall/Uhrzeit zu warten.
function debugSetStats(hunger, mood, energy, hygiene = stats.hygiene) {
  stats.hunger = clamp(hunger);
  stats.mood = clamp(mood);
  stats.energy = clamp(energy);
  stats.hygiene = clamp(hygiene);
  updateStatBars();
  reportStatStatus();
  saveStats();
}

function debugThrow() {
  direction = Math.random() < 0.5 ? -1 : 1;
  vx = 900 * direction;
  vy = -700;
  mode = 'fly';
  showBubble('Wheee! 🌀', 1200);
  sound.playWhee();
}

function debugToggleNight() {
  debugNightOverride = !(debugNightOverride === true);
  applySleepState();
}

// Springt zur nächsten Wachstumsstufe (zyklisch); da Level denselben careMinutes-Zähler
// nutzt, springt beim Zurückspringen auf Baby (careMinutes=0) auch das Level auf 1 zurück
// — im Debug-Kontext erwartet/gewollt (voller Reset dieses Zweigs).
function debugCycleGrowth() {
  const idx = GROWTH_STAGES.findIndex((s) => s.scale === SCALE);
  const next = GROWTH_STAGES[(idx + 1) % GROWTH_STAGES.length];
  stats.careMinutes = next.minCareMinutes;
  applyGrowth();
  applyLevel();
  saveStats();
}

function debugLevelUp() {
  stats.careMinutes = (stats.careMinutes || 0) + LEVEL_STEP;
  applyLevel();
  applyGrowth();
  saveStats();
}

// Bypasst absichtlich sowohl die Level-Sperre als auch die 1-Item-pro-Kategorie-Regel
// der normalen Outfit-Klicks — zu Testzwecken soll sich im Debug-Panel alles einzeln
// erzwingen lassen, auch Kombinationen, die über die normale UI nicht möglich sind.
function debugToggleAccessory(key) {
  stats.accessories[key] = !stats.accessories[key];
  syncAccessoryButtons();
  syncOutfitTree();
  saveStats();
}

function debugToggleIllness() {
  stats.isIll = !stats.isIll;
  syncMedicineButton();
  updateStatBars();
  reportStatStatus();
  saveStats();
}

// Simuliert eine volle Streichel-Session, statt nur den Petting-Mode zu starten — im
// Debug-Panel soll ein Klick sofort die komplette Wirkung zeigen, wie bei den anderen Buttons,
// nicht erst ein echtes Drüberstreichen verlangen.
function debugFullPet() {
  startPetting();
  if (!pettingMode) return; // z.B. der Angry-Fehlschlag-Fall, startPetting() hat schon reagiert
  for (let i = 0; i < MAX_PET_STROKES; i++) applyPetStroke();
  pettingMode = false;
  canvas.classList.remove('petting');
}

function debugReset() {
  stats.hunger = 80;
  stats.mood = 80;
  stats.energy = 80;
  stats.hygiene = 80;
  stats.careMinutes = 0;
  stats.isIll = false;
  stats.accessories = { ...DEFAULT_ACCESSORIES };
  setScale(GROWTH_STAGES[0].scale);
  currentLevel = 1;
  updateLevelDisplay();
  updateStatBars();
  reportStatStatus();
  syncAccessoryButtons();
  syncOutfitTree();
  syncMedicineButton();
  litterCans.length = 0;
  saveStats();
  showBubble('Debug-Reset!', 1500);
}

function runDebugAction(action) {
  if (action === 'feed') feed();
  else if (action === 'play') play();
  else if (action === 'pet') debugFullPet();
  else if (action === 'wash') wash();
  else if (action === 'throw') debugThrow();
  else if (action === 'sick') debugSetStats(10, 10, stats.energy, 10);
  else if (action === 'full') debugSetStats(100, 100, 100, 100);
  else if (action === 'toggle-night') debugToggleNight();
  else if (action === 'toggle-afk') {
    afkIdle = !afkIdle;
    applySleepState();
  }
  else if (action === 'grow') debugCycleGrowth();
  else if (action === 'level-up') debugLevelUp();
  else if (action === 'toggle-hat') debugToggleAccessory('hat');
  else if (action === 'toggle-glasses') debugToggleAccessory('glasses');
  else if (action === 'toggle-scarf') debugToggleAccessory('scarf');
  else if (action === 'toggle-sunglasses') debugToggleAccessory('sunglasses');
  else if (action === 'toggle-crown') debugToggleAccessory('crown');
  else if (action === 'beer') triggerBeer();
  else if (action === 'toggle-ill') debugToggleIllness();
  else if (action === 'sysinfo') {
    showBubble(`Wetter: ${currentWeather || '?'} · CPU: ${Math.round(cpuLoad * 100)}% · Std: ${new Date().getHours()}`, 4000);
  }
  else if (action === 'idle-event') {
    // Bypasst absichtlich die mode==='idle'-Sperre, damit sich die Vignette zu Testzwecken
    // jederzeit auslösen lässt.
    const events = [triggerSneeze, triggerDance, triggerExistentialPause, triggerLitterCheck];
    events[Math.floor(Math.random() * events.length)]();
  }
  else if (action === 'reset') debugReset();
}

document.querySelectorAll('.debug-btn').forEach((btn) => {
  btn.addEventListener('click', () => runDebugAction(btn.dataset.debug));
});

// Der Tray öffnet/schließt nur noch das Panel (siehe main.js) — die eigentlichen
// Aktionen laufen über die Buttons im frei positionierten #debug-panel, nicht mehr
// über ein natives Tray-Submenü mit 13 Einzelklicks.
ipcRenderer.on('debug-panel', (_event, open) => {
  debugPanelOpen = open;
  debugPanel.classList.toggle('hidden', !open);
});
