// Emberfall sound: tiny WebAudio synth — no audio files, no network.
let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() { muted = !muted; return muted; }

function tone(freq, start, dur, type = 'sine', gain = 0.12, slideTo = null) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t0 = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  draw()    { tone(660, 0, 0.09, 'triangle', 0.06, 880); },
  play()    { tone(196, 0, 0.16, 'triangle', 0.16); tone(392, 0.05, 0.14, 'sine', 0.1); },
  resonant(){ [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.07, 0.22, 'triangle', 0.11)); },
  strike()  { tone(160, 0, 0.14, 'sawtooth', 0.09, 70); tone(90, 0.02, 0.18, 'square', 0.06, 50); },
  hurt()    { tone(220, 0, 0.2, 'sawtooth', 0.08, 110); },
  heal()    { tone(587, 0, 0.18, 'sine', 0.09); tone(880, 0.1, 0.24, 'sine', 0.09); },
  death()   { tone(320, 0, 0.3, 'triangle', 0.1, 60); },
  turn()    { tone(440, 0, 0.12, 'triangle', 0.07); tone(587, 0.09, 0.16, 'triangle', 0.07); },
  win()     { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.13, 0.4, 'triangle', 0.13)); },
  lose()    { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.18, 0.42, 'triangle', 0.11)); },
  click()   { tone(880, 0, 0.05, 'square', 0.035); },
};
