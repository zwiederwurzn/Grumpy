const { ipcRenderer } = require('electron');
const { FRAMES, GRID_WIDTH, GRID_HEIGHT, drawFrame, drawHearts } = require('./sprites');

const SCALE = 6;
const TOP_PAD = 3; // Reihen Puffer über dem Sprite, für Herzen
const SPRITE_W = GRID_WIDTH * SCALE;
const SPRITE_H = GRID_HEIGHT * SCALE;

const canvas = document.getElementById('pet-canvas');
const wrapper = document.getElementById('pet-wrapper');
const bubble = document.getElementById('bubble');
const ctx = canvas.getContext('2d');
canvas.width = GRID_WIDTH * SCALE;
canvas.height = (GRID_HEIGHT + TOP_PAD) * SCALE;

const clamp = (v, min = 0, max = 100) => Math.max(min, Math.min(max, v));

const HUNGRY_PHRASES = ['Ich hab Hunger...', 'Gibt es was zu essen?', 'Mein Magen knurrt.'];
const SAD_PHRASES = ['Mir ist langweilig.', 'Spiel mit mir?', 'Streichel mich mal.'];
const IDLE_PHRASES = ['La la la~', '*gähn*', 'Schöner Tag heute!', 'Hmm?', '...', 'Zzz'];

const stats = { hunger: 80, mood: 80, energy: 80 };

let floorTop = window.screen.availHeight - SPRITE_H;
let screenW = window.screen.availWidth;

let spriteLeft = Math.random() * (screenW - SPRITE_W);
let spriteTop = floorTop;
let direction = 1;
let vx = 0;
let vy = 0;
let mode = 'idle'; // idle | walk | eat | held | fall
let frameIndex = 0;
let lastFrameSwitch = 0;
let hearting = false;
let dragging = false;
let dragOffsetX = 0;
let dragOffsetY = 0;
let dragStart = { x: 0, y: 0 };
let behaviorTimer = null;
let bubbleTimer = null;

function framesForMode() {
  if (mode === 'eat') return FRAMES.eat;
  if (mode === 'walk') return FRAMES.walk;
  if (mode === 'held' || mode === 'fall') return FRAMES.held;
  return FRAMES.idle;
}

function showBubble(text, duration = 2200) {
  bubble.textContent = text;
  bubble.classList.remove('hidden');
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => bubble.classList.add('hidden'), duration);
}

function showHearts(duration = 1400) {
  hearting = true;
  setTimeout(() => (hearting = false), duration);
}

function pickPhrase() {
  if (stats.hunger < 25) return HUNGRY_PHRASES[Math.floor(Math.random() * HUNGRY_PHRASES.length)];
  if (stats.mood < 25) return SAD_PHRASES[Math.floor(Math.random() * SAD_PHRASES.length)];
  return IDLE_PHRASES[Math.floor(Math.random() * IDLE_PHRASES.length)];
}

function scheduleRandomSpeech() {
  const delay = 15000 + Math.random() * 25000;
  setTimeout(() => {
    if (!dragging) showBubble(pickPhrase());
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

function temporaryMode(newMode, duration) {
  clearBehaviorTimer();
  mode = newMode;
  setTimeout(() => {
    mode = 'idle';
    vx = 0;
    scheduleNextBehavior();
  }, duration);
}

function feed() {
  stats.hunger = clamp(stats.hunger + 30);
  temporaryMode('eat', 1800);
  showBubble('Lecker! 😋');
}

function play() {
  stats.mood = clamp(stats.mood + 25);
  stats.energy = clamp(stats.energy - 15);
  showHearts(1500);
  temporaryMode('held', 1200);
  showBubble('Juhuu! 🎉');
}

function petAction() {
  stats.mood = clamp(stats.mood + 15);
  showHearts(1400);
  showBubble('❤');
}

ipcRenderer.on('action', (_event, type) => {
  if (dragging) return;
  if (type === 'feed') feed();
  else if (type === 'play') play();
  else if (type === 'pet') petAction();
});

// Statuswerte verfallen mit der Zeit
setInterval(() => {
  stats.hunger = clamp(stats.hunger - 1);
  stats.mood = clamp(stats.mood - (stats.hunger < 20 ? 2 : 1));
  stats.energy = clamp(stats.energy + (mode === 'walk' ? -1 : 1));
}, 6000);

// Klickdurchlässigkeit: nur über dem Sprite reagiert das Fenster auf Maus-Events
let mouseIgnored = true;
document.addEventListener('mousemove', (e) => {
  if (dragging) return;
  const rect = canvas.getBoundingClientRect();
  const over =
    e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
  if (over && mouseIgnored) {
    mouseIgnored = false;
    ipcRenderer.send('set-ignore-mouse-events', false);
  } else if (!over && !mouseIgnored) {
    mouseIgnored = true;
    ipcRenderer.send('set-ignore-mouse-events', true);
  }
});

canvas.addEventListener('mousedown', (e) => {
  dragging = true;
  clearBehaviorTimer();
  mode = 'held';
  canvas.classList.add('dragging');
  dragOffsetX = e.clientX - spriteLeft;
  dragOffsetY = e.clientY - spriteTop;
  dragStart = { x: e.clientX, y: e.clientY };
});

document.addEventListener('mousemove', (e) => {
  if (!dragging) return;
  spriteLeft = clamp(e.clientX - dragOffsetX, 0, screenW - SPRITE_W);
  spriteTop = clamp(e.clientY - dragOffsetY, 0, floorTop);
});

document.addEventListener('mouseup', (e) => {
  if (!dragging) return;
  dragging = false;
  canvas.classList.remove('dragging');
  const moved = Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y);
  if (moved < 6) {
    // Das war eher ein Klick als ein Ziehen
    stats.mood = clamp(stats.mood + 5);
    showHearts(1200);
    showBubble('Hey! 👋', 1500);
  }
  mode = 'fall';
  vy = 0;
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
  } else if (mode === 'fall') {
    vy += 600 * dt;
    spriteTop += vy * dt;
    if (spriteTop >= floorTop) {
      spriteTop = floorTop;
      vy = 0;
      mode = 'idle';
      scheduleNextBehavior();
    }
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
  const originX = 0;
  const originY = TOP_PAD * SCALE;
  drawFrame(ctx, rows, originX, originY, SCALE);
  if (hearting) drawHearts(ctx, originX, originY, SCALE, timestamp / 30);

  wrapper.style.left = `${spriteLeft}px`;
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
  render(timestamp);
  requestAnimationFrame(loop);
}

requestAnimationFrame((t) => {
  lastTime = t;
  requestAnimationFrame(loop);
});

scheduleNextBehavior();
scheduleRandomSpeech();
