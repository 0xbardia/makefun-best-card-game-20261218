// Emberfall main: boot, turn sequencing, animation presentation, win/loss flow.
import { cardById, SUITS } from './cards.js';
import { makeRng } from './deck.js';
import { createMatch, beginTurn, playCard, strike, canPlay, legalTargets, readyAttackers } from './rules.js';
import { choosePlay, chooseStrike } from './opponent.js';
import { renderAll, renderTitleFan, renderEndScreen, boardCardEl, heroEl } from './render.js';
import { floatText, sparkBurst, showBanner, seedEmberField, confettiRain } from './effects.js';
import { bindInput } from './input.js';
import { sfx, toggleMute } from './audio.js';
import { shotName, seedTableShot, seedEndShot } from './shots.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const el = (id) => document.getElementById(id);

let state = createMatch(makeRng(Date.now() % 2147483647));
const ui = {
  busy: false, message: 'Your move, Lantern Keeper.',
  selectedHand: null, selectedAttacker: null, aimTarget: null,
  slamUid: null, lungeUid: null, hitUid: null, dealtUid: null, dyingUids: [],
};
const draw = () => renderAll(state, ui);
const say = (text) => { ui.message = text; draw(); };

// Present rule events as animation, sound and narration, one beat at a time.
async function presentEvents(events) {
  for (const ev of events) {
    if (ev.type === 'play') {
      const def = cardById(ev.defId);
      ui.slamUid = ev.uid; draw();
      if (ev.resonant) { showBanner('✦ RESONANCE ✦'); sfx.resonant(); }
      else sfx.play();
      say(ev.side === 'you'
        ? `${def.name} joins your line${ev.resonant ? ' — RESONANT +2/+2!' : '.'}`
        : `The Warden summons ${def.name}${ev.resonant ? ' — RESONANT +2/+2!' : '.'}`);
      sparkBurst(boardCardEl(ev.uid), SUITS[def.suit].colour, ev.resonant ? 26 : 12);
      await sleep(ev.resonant ? 780 : 520);
      ui.slamUid = null;
    } else if (ev.type === 'hero-damage') {
      const hero = heroEl(ev.side);
      hero.classList.add('hurt');
      floatText(hero, `-${ev.amount} ♥`, 'bad');
      sfx.hurt();
      say(`${ev.source} sparks ${ev.side === 'you' ? 'you' : 'the Warden'} for ${ev.amount}.`);
      await sleep(560);
      hero.classList.remove('hurt');
    } else if (ev.type === 'hero-heal' && ev.amount > 0) {
      floatText(heroEl(ev.side), `+${ev.amount} ♥`, 'good');
      sfx.heal();
      await sleep(460);
    } else if (ev.type === 'draw' && ev.side === 'you') {
      ui.dealtUid = ev.uid; sfx.draw(); draw();
      await sleep(300);
      ui.dealtUid = null;
    } else if (ev.type === 'strike-hero') {
      ui.lungeUid = ev.uid; draw(); sfx.strike();
      await sleep(280);
      const hero = heroEl(ev.side === 'you' ? 'foe' : 'you');
      hero.classList.add('hurt');
      floatText(hero, `-${ev.amount} ♥`, 'bad');
      sparkBurst(hero, '#ff7847', 18);
      say(ev.side === 'you' ? `Direct hit! The Warden takes ${ev.amount}.` : `The Warden strikes you for ${ev.amount}!`);
      await sleep(560);
      hero.classList.remove('hurt');
      ui.lungeUid = null;
    } else if (ev.type === 'strike-creature') {
      ui.lungeUid = ev.uid; ui.hitUid = ev.targetUid; draw(); sfx.strike();
      await sleep(280);
      floatText(boardCardEl(ev.targetUid), `-${ev.dealt}`, 'bad');
      floatText(boardCardEl(ev.uid), `-${ev.taken}`, 'bad');
      if (ev.counter) floatText(boardCardEl(ev.targetUid), 'COUNTER +1', 'info');
      sparkBurst(boardCardEl(ev.targetUid), '#ffd166', 16);
      await sleep(600);
      ui.lungeUid = null; ui.hitUid = null;
    } else if (ev.type === 'death') {
      const def = cardById(ev.defId);
      sparkBurst(el(ev.side === 'you' ? 'you-board' : 'foe-board'), SUITS[def.suit].colour, 22);
      sfx.death();
      say(`${def.name} falls.`);
      await sleep(420);
    } else if (ev.type === 'fatigue') {
      floatText(heroEl(ev.side), '-1 ♥ fatigue', 'bad');
      await sleep(500);
    }
    draw();
    if (state.winner) break;
  }
  draw();
}

async function finishIfOver() {
  if (!state.winner) return false;
  ui.busy = true; ui.selectedAttacker = null; ui.aimTarget = null;
  draw();
  await sleep(900);
  renderEndScreen(state);
  el('end-screen').classList.remove('hidden');
  if (state.winner === 'you') { sfx.win(); confettiRain(); } else sfx.lose();
  ui.busy = false;
  return true;
}

async function playerPlay(handIndex) {
  if (ui.busy || state.phase !== 'you' || state.winner) return;
  if (!canPlay(state, 'you', handIndex)) {
    const def = cardById(state.you.hand[handIndex].defId);
    say(state.you.board.length >= 4
      ? 'Your line is full — four creatures at most.'
      : `${def.name} costs ${def.cost} ◆ — you have ${state.you.aether}.`);
    sfx.click();
    return;
  }
  ui.busy = true; ui.selectedHand = null; ui.selectedAttacker = null; ui.aimTarget = null;
  await presentEvents(playCard(state, 'you', handIndex));
  ui.busy = false;
  if (!(await finishIfOver())) hintNextMove();
}

async function playerStrike(attackerUid, target) {
  if (ui.busy || state.phase !== 'you' || state.winner) return;
  ui.busy = true; ui.selectedAttacker = null; ui.aimTarget = null;
  await presentEvents(strike(state, 'you', attackerUid, target));
  ui.busy = false;
  if (!(await finishIfOver())) hintNextMove();
}

function hintNextMove() {
  const ready = readyAttackers(state, 'you').length;
  const playable = state.you.hand.some((_, i) => canPlay(state, 'you', i));
  if (ready > 0) say(`⚔ ${ready} creature${ready > 1 ? 's' : ''} ready — click one, then its target.`);
  else if (playable) say('Play a card — a second of the same suit resonates +2/+2.');
  else say('Nothing left to do — end your turn.');
  draw();
}

async function wardenTurn() {
  ui.busy = true; ui.selectedAttacker = null; ui.aimTarget = null; ui.selectedHand = null;
  showBanner("WARDEN'S TURN");
  sfx.turn();
  say('The Ashen Warden stirs…');
  await sleep(950);
  await presentEvents(beginTurn(state, 'foe'));
  draw();
  await sleep(420);
  // Summon phase: the Warden plays its best cards, chasing resonance pairs.
  for (let guard = 0; guard < 8 && !state.winner; guard++) {
    const pick = choosePlay(state);
    if (pick < 0) break;
    await presentEvents(playCard(state, 'foe', pick));
    await sleep(240);
  }
  // Strike phase: favourable trades first, then the hero.
  for (let guard = 0; guard < 8 && !state.winner; guard++) {
    const move = chooseStrike(state);
    if (!move) break;
    await presentEvents(strike(state, 'foe', move.attackerUid, move.target));
    await sleep(240);
  }
  if (await finishIfOver()) return;
  state.turn += 1;
  const events = beginTurn(state, 'you');
  showBanner('YOUR TURN');
  sfx.turn();
  await presentEvents(events);
  ui.busy = false;
  hintNextMove();
}

function selectAttacker(uid) {
  ui.selectedAttacker = uid;
  ui.selectedHand = null;
  const targets = legalTargets(state, 'you');
  ui.aimTarget = targets.includes('hero') ? 'hero' : targets[0];
  const def = cardById(state.you.board.find((c) => c.uid === uid).defId);
  const guards = targets.filter((t) => t !== 'hero')
    .some((t) => cardById(state.foe.board.find((c) => c.uid === t).defId).keyword === 'guard');
  say(guards
    ? `${def.name} must break the ■ guard first — click it to strike.`
    : `${def.name} ready — click the Warden or a creature to strike.`);
  sfx.click();
  draw();
}

const handlers = {
  onStart() {
    el('title-screen').classList.add('hidden');
    el('end-screen').classList.add('hidden');
    state = createMatch(makeRng((Date.now() ^ (Math.random() * 1e9)) % 2147483647));
    ui.busy = false; ui.selectedAttacker = null; ui.selectedHand = null; ui.aimTarget = null;
    beginTurn(state, 'you');
    showBanner('YOUR TURN');
    sfx.turn();
    say('Duel! Play a card — pairs of one suit resonate +2/+2.');
    draw();
  },
  onHandCard(index) {
    if (ui.busy || state.phase !== 'you') return;
    if (ui.selectedHand === index || canPlay(state, 'you', index)) playerPlay(index);
    else { ui.selectedHand = index; playerPlay(index); }
  },
  onBoardCard(uid, side) {
    if (ui.busy || state.phase !== 'you' || state.winner) return;
    if (side === 'you') {
      const creature = state.you.board.find((c) => c.uid === uid);
      if (!creature) return;
      if (ui.selectedAttacker === uid) { ui.selectedAttacker = null; ui.aimTarget = null; hintNextMove(); }
      else if (creature.ready) selectAttacker(uid);
      else say(`${cardById(creature.defId).name} is gathering strength — it strikes next turn.`);
    } else if (ui.selectedAttacker != null && legalTargets(state, 'you').includes(uid)) {
      playerStrike(ui.selectedAttacker, uid);
    } else {
      const creature = state.foe.board.find((c) => c.uid === uid);
      if (creature) {
        const def = cardById(creature.defId);
        say(`${def.name}: ${creature.atk}⚔ ${creature.hp}♥ — ${SUITS[def.suit].shape} ${SUITS[def.suit].name}. ${def.text}`);
        draw();
      }
    }
  },
  onHero(side) {
    if (side !== 'foe' || ui.busy || state.phase !== 'you') return;
    if (ui.selectedAttacker != null && legalTargets(state, 'you').includes('hero')) {
      playerStrike(ui.selectedAttacker, 'hero');
    } else if (ui.selectedAttacker != null) {
      say('A ■ guard blocks the way — it must fall first.');
    }
  },
  onEndTurn() {
    if (ui.busy || state.phase !== 'you' || state.winner) return;
    sfx.click();
    wardenTurn();
  },
  onKey(action) {
    const titleUp = !el('title-screen').classList.contains('hidden');
    const endUp = !el('end-screen').classList.contains('hidden');
    if (action.type === 'mute') { say(toggleMute() ? 'Sound off.' : 'Sound on.'); return; }
    if ((titleUp || endUp) && action.type === 'confirm') { handlers.onStart(); return; }
    if (ui.busy || state.phase !== 'you' || state.winner) return;
    if (action.type === 'select-hand' && action.index < state.you.hand.length) {
      ui.selectedHand = action.index; ui.selectedAttacker = null; ui.aimTarget = null;
      const def = cardById(state.you.hand[action.index].defId);
      say(`${def.name} — ${def.cost}◆ ${def.atk}⚔ ${def.hp}♥. Enter to play.`);
      draw();
    } else if (action.type === 'confirm') {
      if (ui.selectedAttacker != null && ui.aimTarget != null) playerStrike(ui.selectedAttacker, ui.aimTarget);
      else if (ui.selectedHand != null) playerPlay(ui.selectedHand);
      else {
        const ready = readyAttackers(state, 'you');
        if (ready.length > 0) selectAttacker(ready[0].uid);
      }
    } else if (action.type === 'aim' && ui.selectedAttacker != null) {
      const targets = legalTargets(state, 'you');
      const at = Math.max(0, targets.indexOf(ui.aimTarget));
      ui.aimTarget = targets[(at + action.dir + targets.length) % targets.length];
      draw();
    } else if (action.type === 'cycle-attacker') {
      const ready = readyAttackers(state, 'you');
      if (ready.length === 0) return;
      const at = ready.findIndex((c) => c.uid === ui.selectedAttacker);
      selectAttacker(ready[(at + 1) % ready.length].uid);
    } else if (action.type === 'end-turn') handlers.onEndTurn();
    else if (action.type === 'cancel') {
      ui.selectedAttacker = null; ui.selectedHand = null; ui.aimTarget = null;
      hintNextMove();
    }
  },
};

// Scale the fixed 1280x800 stage to any desktop window.
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  el('stage').style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);

// Boot: title over a fresh table, or a deterministic screenshot state.
seedEmberField();
renderTitleFan();
bindInput(handlers);
fitStage();
const shot = shotName();
if (shot === 'table') {
  state = seedTableShot();
  el('title-screen').classList.add('hidden');
  ui.message = '✦ Resonance ready: another ▲ enters +2/+2 — Titan must break the ■ guard!';
  const titan = state.you.board[0];
  ui.selectedAttacker = titan.uid;
  ui.aimTarget = state.foe.board[0].uid; // the Thorn Warden guard
  draw();
} else if (shot === 'win' || shot === 'loss') {
  state = seedEndShot(shot === 'win');
  el('title-screen').classList.add('hidden');
  draw();
  renderEndScreen(state);
  el('end-screen').classList.remove('hidden');
  if (shot === 'win') confettiRain();
} else {
  beginTurn(state, 'you');
  draw();
}
