// Emberfall effects: floating numbers, spark bursts, banners, ambient embers.
const fxLayer = () => document.getElementById('fx-layer');
const stage = () => document.getElementById('stage');

// Centre of an element in stage coordinates.
export function centreOf(el) {
  const s = stage().getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const scale = s.width / 1280;
  return { x: (r.left + r.width / 2 - s.left) / scale, y: (r.top + r.height / 2 - s.top) / scale };
}

export function floatText(el, text, kind = '') {
  if (!el) return;
  const { x, y } = centreOf(el);
  const node = document.createElement('div');
  node.className = `float-num ${kind}`;
  node.textContent = text;
  node.style.left = `${x}px`;
  node.style.top = `${y - 30}px`;
  fxLayer().appendChild(node);
  setTimeout(() => node.remove(), 1250);
}

export function sparkBurst(el, colour = '#ffd166', count = 16) {
  if (!el) return;
  const { x, y } = centreOf(el);
  for (let i = 0; i < count; i++) {
    const spark = document.createElement('div');
    spark.className = 'spark';
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const dist = 46 + Math.random() * 74;
    spark.style.left = `${x}px`; spark.style.top = `${y}px`;
    spark.style.background = colour;
    spark.style.boxShadow = `0 0 10px ${colour}`;
    spark.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    spark.style.setProperty('--dy', `${Math.sin(angle) * dist - 26}px`);
    fxLayer().appendChild(spark);
    setTimeout(() => spark.remove(), 850);
  }
}

let bannerTimer = null;
export function showBanner(text) {
  const banner = document.getElementById('banner');
  banner.textContent = text;
  banner.classList.remove('hidden', 'show');
  void banner.offsetWidth; // restart the sweep animation
  banner.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => banner.classList.add('hidden'), 1550);
}

// Slow drifting embers behind the table, seeded once at boot.
export function seedEmberField() {
  const field = document.getElementById('ember-field');
  for (let i = 0; i < 26; i++) {
    const mote = document.createElement('div');
    mote.className = 'ember-mote';
    const size = 3 + Math.random() * 6;
    mote.style.width = `${size}px`; mote.style.height = `${size}px`;
    mote.style.left = `${Math.random() * 1280}px`;
    mote.style.top = `${800 + Math.random() * 60}px`;
    mote.style.animationDuration = `${9 + Math.random() * 14}s`;
    mote.style.animationDelay = `${-Math.random() * 16}s`;
    field.appendChild(mote);
  }
}

// Victory confetti: falling ember shards in the four suit colours.
export function confettiRain() {
  const colours = ['#ff7847', '#4dc9ff', '#c9a7ff', '#8fe36b', '#ffd166'];
  const screen = document.getElementById('end-screen');
  for (let i = 0; i < 90; i++) {
    const bit = document.createElement('div');
    bit.className = 'confetti-ember';
    const size = 6 + Math.random() * 9;
    bit.style.width = `${size}px`; bit.style.height = `${size * 0.55}px`;
    bit.style.left = `${Math.random() * 1280}px`;
    bit.style.background = colours[i % colours.length];
    bit.style.animationDuration = `${2.2 + Math.random() * 2.4}s`;
    bit.style.animationDelay = `${Math.random() * 0.9}s`;
    screen.appendChild(bit);
    setTimeout(() => bit.remove(), 5600);
  }
}
