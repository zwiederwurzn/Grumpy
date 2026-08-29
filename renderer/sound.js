// Winzige, synthetisierte Soundeffekte über die Web Audio API — keine Audio-Dateien nötig.
// Hinweis: Browsern erlauben Audio erst nach einer echten Nutzer-Geste im Fenster;
// bis der Spieler das erste Mal auf das Tier geklickt hat, bleibt es stumm.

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

// Gleitender Pitch (rauf, kurz gehalten, wieder leicht runter) fürs Werfen — klassisches "Wheee!".
function playWhee() {
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.connect(g).connect(ctx.destination);

  const start = ctx.currentTime;
  const duration = 0.5;
  osc.frequency.setValueAtTime(320, start);
  osc.frequency.exponentialRampToValueAtTime(900, start + duration * 0.55);
  osc.frequency.exponentialRampToValueAtTime(650, start + duration);

  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(0.06, start + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.start(start);
  osc.stop(start + duration);
}

module.exports = { playFeed, playPlay, playPet, playBounce, playWhee };
