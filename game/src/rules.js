// Emberfall rules: match state, playing cards, resonance, counter-currents, combat.
// Pure logic — no DOM — so whole duels can be simulated in tests.
import { cardById, SUITS, STARTING_LIFE, BOARD_SLOTS, AETHER_CAP } from './cards.js';
import { buildDeck, drawCards, nextUid } from './deck.js';

export function makePlayer(side, rng) {
  return {
    side, life: STARTING_LIFE, maxLife: STARTING_LIFE,
    hand: [], deck: buildDeck(rng), board: [],
    aether: 0, maxAether: 0, suitsPlayed: [], turnsTaken: 0,
  };
}

export function createMatch(rng) {
  const state = {
    turn: 1, phase: 'title', winner: null,
    you: makePlayer('you', rng), foe: makePlayer('foe', rng),
    stats: { cardsPlayed: 0, damageDealt: 0, creaturesSlain: 0 },
  };
  // The Warden is a boss: two extra life offsets the player's first move.
  state.foe.life = STARTING_LIFE + 2;
  state.foe.maxLife = STARTING_LIFE + 2;
  const opening = [];
  drawCards(state.you, 5, opening);
  drawCards(state.foe, 5, opening);
  return state;
}

export const otherSide = (side) => (side === 'you' ? 'foe' : 'you');
export const playerOf = (state, side) => state[side];

export function beginTurn(state, side) {
  const p = playerOf(state, side);
  const events = [];
  p.turnsTaken += 1;
  p.maxAether = Math.min(AETHER_CAP, 2 + p.turnsTaken); // 3 on turn one, +1 each turn
  p.aether = p.maxAether;
  p.suitsPlayed = [];
  for (const c of p.board) c.ready = true;
  if (p.turnsTaken > 1 || side === 'foe') drawCards(p, 1, events);
  state.phase = side;
  return events;
}

export function canPlay(state, side, handIndex) {
  const p = playerOf(state, side);
  const card = p.hand[handIndex];
  if (!card || state.winner) return false;
  const def = cardById(card.defId);
  return def.cost <= p.aether && p.board.length < BOARD_SLOTS;
}

export function isResonant(player, def) {
  return player.suitsPlayed.includes(def.suit);
}

// Play a hand card onto the board. Returns events for animation and narration.
export function playCard(state, side, handIndex) {
  const p = playerOf(state, side);
  const foe = playerOf(state, otherSide(side));
  const events = [];
  if (!canPlay(state, side, handIndex)) return events;
  const [card] = p.hand.splice(handIndex, 1);
  const def = cardById(card.defId);
  p.aether -= def.cost;
  const resonant = isResonant(p, def);
  p.suitsPlayed.push(def.suit);
  const creature = {
    uid: card.uid, defId: def.id,
    atk: def.atk + (resonant ? 2 : 0),
    hp: def.hp + (resonant ? 2 : 0),
    maxHp: def.hp + (resonant ? 2 : 0),
    ready: def.keyword === 'swift',
    resonant,
  };
  p.board.push(creature);
  if (side === 'you') state.stats.cardsPlayed += 1;
  events.push({ type: 'play', side, uid: creature.uid, defId: def.id, resonant });
  if (def.onPlay) {
    const [kind, amount] = def.onPlay;
    if (kind === 'burn') {
      foe.life -= amount;
      if (side === 'you') state.stats.damageDealt += amount;
      events.push({ type: 'hero-damage', side: foe.side, amount, source: def.name });
    } else if (kind === 'heal') {
      const healed = Math.min(amount, p.maxLife - p.life);
      p.life += healed;
      events.push({ type: 'hero-heal', side, amount: healed, source: def.name });
    } else if (kind === 'draw') {
      drawCards(p, amount, events);
      events.push({ type: 'flow', side, source: def.name });
    }
  }
  checkWinner(state, events);
  return events;
}

// Counter-current: the suit wheel ▲>■>◆>●>▲ grants +1 attack damage.
export function counterBonus(attackerDef, defenderDef) {
  return SUITS[attackerDef.suit].beats === defenderDef.suit ? 1 : 0;
}

// Legal strike targets for a ready creature: guards first, else any creature or the hero.
export function legalTargets(state, side) {
  const foe = playerOf(state, otherSide(side));
  const guards = foe.board.filter((c) => cardById(c.defId).keyword === 'guard');
  if (guards.length > 0) return guards.map((c) => c.uid);
  return [...foe.board.map((c) => c.uid), 'hero'];
}

export function readyAttackers(state, side) {
  return playerOf(state, side).board.filter((c) => c.ready && c.atk > 0);
}

// Resolve one strike. target is a creature uid or 'hero'. Creatures trade blows.
export function strike(state, side, attackerUid, target) {
  const p = playerOf(state, side);
  const foe = playerOf(state, otherSide(side));
  const events = [];
  const attacker = p.board.find((c) => c.uid === attackerUid);
  if (!attacker || !attacker.ready || state.winner) return events;
  if (!legalTargets(state, side).includes(target)) return events;
  attacker.ready = false;
  const atkDef = cardById(attacker.defId);
  if (target === 'hero') {
    foe.life -= attacker.atk;
    if (side === 'you') state.stats.damageDealt += attacker.atk;
    events.push({ type: 'strike-hero', side, uid: attackerUid, amount: attacker.atk });
  } else {
    const defender = foe.board.find((c) => c.uid === target);
    const defDef = cardById(defender.defId);
    const dealt = attacker.atk + counterBonus(atkDef, defDef);
    const taken = defender.atk + counterBonus(defDef, atkDef);
    defender.hp -= dealt;
    attacker.hp -= taken;
    if (side === 'you') state.stats.damageDealt += dealt;
    events.push({
      type: 'strike-creature', side, uid: attackerUid, targetUid: target,
      dealt, taken, counter: counterBonus(atkDef, defDef) > 0,
    });
    for (const [owner, creature] of [[foe, defender], [p, attacker]]) {
      if (creature.hp <= 0) {
        owner.board = owner.board.filter((c) => c.uid !== creature.uid);
        if (side === 'you' && owner === foe) state.stats.creaturesSlain += 1;
        events.push({ type: 'death', side: owner.side, uid: creature.uid, defId: creature.defId });
      }
    }
  }
  checkWinner(state, events);
  return events;
}

export function checkWinner(state, events) {
  if (state.winner) return;
  if (state.foe.life <= 0 && state.you.life > 0) state.winner = 'you';
  else if (state.you.life <= 0 && state.foe.life > 0) state.winner = 'foe';
  else if (state.you.life <= 0 && state.foe.life <= 0) state.winner = 'foe'; // Warden holds ties
  if (state.winner) {
    state.phase = 'over';
    events.push({ type: 'game-over', winner: state.winner });
  }
}

// Convenience for screenshot seeding: place a creature directly, already seasoned.
export function placeCreature(state, side, defId, opts = {}) {
  const def = cardById(defId);
  const creature = {
    uid: nextUid(), defId,
    atk: opts.atk ?? def.atk, hp: opts.hp ?? def.hp, maxHp: opts.maxHp ?? def.hp,
    ready: opts.ready ?? false, resonant: opts.resonant ?? false,
  };
  playerOf(state, side).board.push(creature);
  return creature;
}

export function giveCard(state, side, defId) {
  const card = { uid: nextUid(), defId };
  playerOf(state, side).hand.push(card);
  return card;
}
