// Meist winzige, synthetisierte Soundeffekte über die Web Audio API (keine Audio-Dateien
// nötig), bis auf den Wurf-Sound, der eine echte MP3 abspielt (renderer/sounds/wheee.mp3).
// Hinweis: Browsern erlauben Audio erst nach einer echten Nutzer-Geste im Fenster;
// bis der Spieler das erste Mal auf das Tier geklickt hat, bleibt es stumm.

const { ipcRenderer } = require('electron');

let audioCtx = null;
function getCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

function beep(freq, duration = 0.1, type = 'square', delay = 0, gain = 0.05) {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  osc.connect(g).connect(ctx.destination);

  const start = ctx.currentTime + delay;
  g.gain.setValueAtTime(gain, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.start(start);
  osc.stop(start + duration);
}

function playFeed() {
  beep(520, 0.09, 'square', 0);
  beep(660, 0.09, 'square', 0.09);
}

function playPlay() {
  beep(440, 0.08, 'square', 0);
  beep(660, 0.08, 'square', 0.08);
  beep(880, 0.12, 'square', 0.16);
}

function playPet() {
  beep(700, 0.1, 'sine', 0, 0.04);
}

function playBounce() {
  beep(300, 0.07, 'triangle', 0, 0.04);
}

// Wurf-Sound: entweder eine echte Aufnahme (MP3) oder der ursprüngliche synthetisierte
// Sweep — per Tray umschaltbar (siehe main.js), beide teilen sich WHEE_VOLUME.
let WHEE_VOLUME = 0.3; // Default; wird gleich per IPC vom im Tray gespeicherten Wert überschrieben
let WHEE_SOURCE = 'mp3'; // 'mp3' | 'synth'
const WHEE_FADE = 0.35; // Sekunden Fade-out am Ende der MP3
const wheeeAudio = new Audio('sounds/wheee.mp3');
wheeeAudio.preload = 'auto';

ipcRenderer.invoke('get-wheee-volume').then((v) => {
  if (typeof v === 'number') WHEE_VOLUME = v;
});
ipcRenderer.on('wheee-volume', (_event, v) => {
  WHEE_VOLUME = v;
});

ipcRenderer.invoke('get-wheee-source').then((s) => {
  if (s === 'mp3' || s === 'synth') WHEE_SOURCE = s;
});
ipcRenderer.on('wheee-source', (_event, s) => {
  WHEE_SOURCE = s;
});

let wheeeDuration = null;
wheeeAudio.addEventListener('loadedmetadata', () => {
  wheeeDuration = wheeeAudio.duration;
});

let wheeeGain = null;
function connectWheee() {
  if (wheeeGain) return wheeeGain;
  const ctx = getCtx();
  const source = ctx.createMediaElementSource(wheeeAudio);
  wheeeGain = ctx.createGain();
  source.connect(wheeeGain).connect(ctx.destination);
  return wheeeGain;
}

function playWheeMp3() {
  try {
    const ctx = getCtx();
    const gain = connectWheee();
    const duration = wheeeDuration || 1.2; // Fallback, falls Metadaten noch nicht geladen sind

    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.setValueAtTime(WHEE_VOLUME, ctx.currentTime);
    const fadeStart = Math.max(0, duration - WHEE_FADE);
    gain.gain.setValueAtTime(WHEE_VOLUME, ctx.currentTime + fadeStart);
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + duration);

    wheeeAudio.currentTime = 0;
    wheeeAudio.play().catch(() => {});
  } catch {
    // z.B. wenn die Datei fehlt — Wurf soll deswegen nicht crashen.
  }
}

// Ursprünglicher synthetisierter Sweep, bevor es die MP3-Aufnahme gab: gleitender
// Pitch rauf, kurz gehalten, wieder leicht runter. Peak-Gain proportional zu
// WHEE_VOLUME (0.1x davon, angelehnt an das ursprüngliche Verhältnis 0.06/0.6).
function playWheeSynth() {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.connect(g).connect(ctx.destination);

  const start = ctx.currentTime;
  const duration = 0.5;
  const peak = WHEE_VOLUME * 0.1;
  osc.frequency.setValueAtTime(320, start);
  osc.frequency.exponentialRampToValueAtTime(900, start + duration * 0.55);
  osc.frequency.exponentialRampToValueAtTime(650, start + duration);

  g.gain.setValueAtTime(0.0001, start);
  if (peak > 0.0001) g.gain.exponentialRampToValueAtTime(peak, start + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.start(start);
  osc.stop(start + duration);
}

function playWhee() {
  if (WHEE_SOURCE === 'synth') playWheeSynth();
  else playWheeMp3();
}

module.exports = { playFeed, playPlay, playPet, playBounce, playWhee };
