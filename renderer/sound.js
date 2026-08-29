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

// Echte Aufnahme fürs Werfen statt synthetisiertem Sweep. Die Datei selbst endet
// abrupt, daher läuft sie über einen GainNode, der sie am Ende sanft ausblendet.
let WHEE_VOLUME = 0.3; // Default; wird gleich per IPC vom im Tray gespeicherten Wert überschrieben
const WHEE_FADE = 0.35; // Sekunden Fade-out am Ende
const wheeeAudio = new Audio('sounds/wheee.mp3');
wheeeAudio.preload = 'auto';

ipcRenderer.invoke('get-wheee-volume').then((v) => {
  if (typeof v === 'number') WHEE_VOLUME = v;
});
ipcRenderer.on('wheee-volume', (_event, v) => {
  WHEE_VOLUME = v;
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

function playWhee() {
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

module.exports = { playFeed, playPlay, playPet, playBounce, playWhee };
