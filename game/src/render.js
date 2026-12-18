// Emberfall rendering: builds card faces, hands, boards and HUD from match state.
import { cardById, SUITS, BOARD_SLOTS, AETHER_CAP } from './cards.js';
import { canPlay, legalTargets } from './rules.js';
import { wardenIntent } from './opponent.js';

const el = (id) => document.getElementById(id);
export const boardCardEl = (uid) => document.querySelector(`.board .card[data-uid="${uid}"]`);
export const heroEl = (side) => el(side === 'you' ? 'you-hero' : 'foe-hero');

// One card face. opts: atk/hp overrides for board creatures, classes, key hint.
export function cardElement(def, opts = {}) {
  const suit = SUITS[def.suit];
  const card = document.createElement('div');
  card.className = `card suit-${def.suit} ${opts.classes || ''}`;
  if (opts.uid != null) card.dataset.uid = opts.uid;
  if (opts.handIndex != null) card.dataset.handIndex = opts.handIndex;
  const atk = opts.atk ?? def.atk;
  const hp = opts.hp ?? def.hp;
  const effect = [
    def.keyword ? def.keyword.toUpperCase() : '',
    def.onPlay ? `${{ burn: 'Spark', heal: 'Mend', draw: 'Draw' }[def.onPlay[0]]} ${def.onPlay[1]}` : '',
  ].filter(Boolean).join(' · ');
  card.innerHTML = `
    <div class="card-art"><span class="art-glyph">${def.art}</span><span class="art-suit">${suit.shape}</span></div>
    <div class="card-cost"><b>${def.cost}</b></div>
    <div class="card-name">${def.name}</div>
    ${opts.resonant ? '<div class="keyword-tag">✦ RESONANT</div>' : ''}
    <div class="card-suitline">${suit.shape} ${suit.name}${effect ? ` · ${effect}` : ''} ${suit.shape}</div>
    <div class="card-stats">
      <div class="stat atk ${atk > def.atk ? 'buffed' : ''}"><span class="stat-icon">⚔</span>${atk}</div>
      <div class="stat hp ${hp < (opts.maxHp ?? def.hp) ? 'wounded' : hp > def.hp ? 'buffed' : ''}"><span class="stat-icon">♥</span>${hp}</div>
    </div>
    <div class="ready-ring"></div>
    ${opts.keyHint ? `<div class="hand-key">${opts.keyHint}</div>` : ''}`;
  card.title = `${def.name} — ${suit.shape} ${suit.name}, cost ${def.cost}, ${atk}/${hp}. ${def.text} ${suit.shape} beats ${SUITS[suit.beats].shape} for +1.`;
  return card;
}

function renderFoeHand(state) {
  const hand = el('foe-hand');
  hand.innerHTML = '';
  const n = state.foe.hand.length;
  state.foe.hand.forEach((_, i) => {
    const back = document.createElement('div');
    back.className = 'card-back';
    const off = i - (n - 1) / 2;
    back.style.transform = `rotate(${off * -4.5}deg) translateY(${Math.abs(off) * 7}px)`;
    hand.appendChild(back);
  });
}

function renderYourHand(state, ui) {
  const hand = el('you-hand');
  hand.innerHTML = '';
  const n = state.you.hand.length;
  const yourTurn = state.phase === 'you' && !ui.busy && !state.winner;
  state.you.hand.forEach((card, i) => {
    const def = cardById(card.defId);
    const playable = yourTurn && canPlay(state, 'you', i);
    const classes = [
      playable ? 'playable' : '',
      def.cost > state.you.aether ? 'unaffordable' : '',
      ui.selectedHand === i ? 'selected' : '',
      ui.dealtUid === card.uid ? 'dealt' : '',
    ].join(' ');
    const node = cardElement(def, { uid: card.uid, handIndex: i, classes, keyHint: i + 1 });
    const off = i - (n - 1) / 2;
    node.style.transform = `rotate(${off * 4}deg) translateY(${Math.abs(off) * 5}px)`;
    node.style.zIndex = 10 + i;
    hand.appendChild(node);
  });
}

function renderBoard(state, ui, side) {
  const board = el(side === 'you' ? 'you-board' : 'foe-board');
  board.innerHTML = '';
  const targets = ui.selectedAttacker != null ? legalTargets(state, 'you') : [];
  for (const creature of state[side].board) {
    const def = cardById(creature.defId);
    const classes = [
      side === 'you' && creature.ready && state.phase === 'you' && !ui.busy ? 'ready' : '',
      side === 'you' && !creature.ready && state.phase === 'you' ? 'sleeping' : '',
      ui.selectedAttacker === creature.uid ? 'selected' : '',
      side === 'foe' && targets.includes(creature.uid) ? 'targetable' : '',
      side === 'foe' && ui.aimTarget === creature.uid ? 'aimed' : '',
      ui.slamUid === creature.uid ? 'slammed' : '',
      ui.lungeUid === creature.uid ? (side === 'you' ? 'lunge-up' : 'lunge-down') : '',
      ui.hitUid === creature.uid ? 'hit-flash' : '',
      ui.dyingUids?.includes(creature.uid) ? 'dying' : '',
    ].join(' ');
    board.appendChild(cardElement(def, {
      uid: creature.uid, atk: creature.atk, hp: creature.hp,
      maxHp: creature.maxHp, resonant: creature.resonant, classes,
    }));
  }
  const openForPlay = side === 'you' && state.phase === 'you' && !ui.busy
    && state.you.hand.some((_, i) => canPlay(state, 'you', i));
  for (let s = state[side].board.length; s < BOARD_SLOTS; s++) {
    const slot = document.createElement('div');
    slot.className = `slot ${openForPlay ? 'open-for-play' : ''}`;
    slot.textContent = openForPlay ? '＋' : '✦';
    board.appendChild(slot);
  }
}

function renderHud(state, ui) {
  el('you-life').textContent = Math.max(0, state.you.life);
  el('foe-life').textContent = Math.max(0, state.foe.life);
  el('you-life-fill').style.width = `${Math.max(0, state.you.life / state.you.maxLife) * 100}%`;
  el('foe-life-fill').style.width = `${Math.max(0, state.foe.life / state.foe.maxLife) * 100}%`;
  el('you-deck-count').textContent = state.you.deck.length;
  el('foe-deck-count').textContent = state.foe.deck.length;
  el('foe-intent').textContent = state.winner ? 'Intent: —' : wardenIntent(state);
  el('turn-badge').textContent = state.phase === 'foe' ? `TURN ${state.turn} · WARDEN` : `TURN ${state.turn}`;
  if (ui.message) el('message').textContent = ui.message;
  const gems = el('aether-gems');
  gems.innerHTML = '';
  for (let i = 0; i < Math.min(AETHER_CAP, state.you.maxAether); i++) {
    const gem = document.createElement('span');
    gem.className = `gem ${i < state.you.aether ? '' : 'spent'}`;
    gems.appendChild(gem);
  }
  const track = el('resonance-track');
  track.innerHTML = '';
  for (const suitKey of state.you.suitsPlayed) {
    const pip = document.createElement('span');
    pip.className = 'res-pip';
    pip.textContent = SUITS[suitKey].shape;
    pip.style.background = SUITS[suitKey].colour;
    pip.title = `${SUITS[suitKey].name} played — another ${SUITS[suitKey].shape} resonates +2/+2`;
    track.appendChild(pip);
  }
  const endBtn = el('end-turn');
  const yourTurn = state.phase === 'you' && !ui.busy && !state.winner;
  endBtn.disabled = !yourTurn;
  const anythingToDo = yourTurn && (state.you.hand.some((_, i) => canPlay(state, 'you', i))
    || state.you.board.some((c) => c.ready));
  endBtn.classList.toggle('pulse', yourTurn && !anythingToDo);
  const heroTargetable = ui.selectedAttacker != null && legalTargets(state, 'you').includes('hero');
  el('foe-hero').classList.toggle('targetable', heroTargetable);
  el('foe-hero').classList.toggle('aimed', ui.aimTarget === 'hero');
}

export function renderAll(state, ui) {
  renderFoeHand(state);
  renderYourHand(state, ui);
  renderBoard(state, ui, 'foe');
  renderBoard(state, ui, 'you');
  renderHud(state, ui);
}

// Five showcase cards fanned on the title screen.
export function renderTitleFan() {
  const fan = el('title-fan');
  fan.innerHTML = '';
  const showcase = ['pyreherald', 'tidecaller', 'embertitan', 'skyserpent', 'thornwarden'];
  showcase.forEach((id, i) => {
    const node = cardElement(cardById(id), {});
    const off = i - 2;
    node.style.transform = `rotate(${off * 7}deg) translateY(${Math.abs(off) * 12}px)`;
    node.style.animationDelay = `${i * 0.22}s`;
    node.style.zIndex = 10 - Math.abs(off);
    fan.appendChild(node);
  });
}

export function renderEndScreen(state) {
  const won = state.winner === 'you';
  const screen = el('end-screen');
  screen.className = `screen ${won ? 'win' : 'loss'}`;
  el('end-emblem').textContent = won ? '🏆' : '🌑';
  el('end-title').textContent = won ? 'VICTORY' : 'DEFEAT';
  el('end-flavour').textContent = won
    ? 'The Ashen Warden bows. The lanterns burn bright again.'
    : 'The Warden’s embers swallow the light… this time.';
  el('end-stats').innerHTML = `
    <div class="stat-box"><div class="stat-value">${state.turn}</div><div class="stat-label">TURNS</div></div>
    <div class="stat-box"><div class="stat-value">${Math.max(0, state.you.life)} ♥</div><div class="stat-label">LIFE LEFT</div></div>
    <div class="stat-box"><div class="stat-value">${state.stats.damageDealt}</div><div class="stat-label">DAMAGE DEALT</div></div>
    <div class="stat-box"><div class="stat-value">${state.stats.creaturesSlain}</div><div class="stat-label">CREATURES SLAIN</div></div>`;
}
