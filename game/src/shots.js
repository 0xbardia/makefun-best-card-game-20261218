// Deterministic showcase states for screenshots: ?shot=title|table|win|loss
// Seeds a real match state through the same rules helpers normal play uses.
import { createMatch, placeCreature, giveCard } from './rules.js';
import { makeRng } from './deck.js';

export function shotName() {
  const name = new URLSearchParams(location.search).get('shot');
  return ['title', 'table', 'win', 'loss'].includes(name) ? name : null;
}

// A mid-duel table: both boards full of readable creatures, hands dealt,
// life totals wounded, a resonance pair waiting in the player's hand.
export function seedTableShot() {
  const state = createMatch(makeRng(20261218));
  state.phase = 'you';
  state.turn = 6;
  state.you.life = 17; state.foe.life = 13;
  state.you.maxAether = 6; state.you.aether = 4;
  state.you.suitsPlayed = ['ember'];
  state.you.hand = []; state.foe.hand = [];
  // Warden board: a guard wall, burn threat, swift serpent.
  placeCreature(state, 'foe', 'thornwarden', { hp: 4, ready: true });
  placeCreature(state, 'foe', 'pyreherald', { ready: true });
  placeCreature(state, 'foe', 'skyserpent', { hp: 3, ready: false });
  // Your board: resonant titan, tidecaller, ready rook.
  placeCreature(state, 'you', 'embertitan', { atk: 10, hp: 8, maxHp: 9, ready: true, resonant: true });
  placeCreature(state, 'you', 'tidecaller', { ready: true });
  placeCreature(state, 'you', 'stormrook', { hp: 2, ready: true });
  // Hands: you hold an Ember pair for resonance; Warden holds five backs.
  for (const id of ['coalsprite', 'magmahound', 'galedancer', 'mossback', 'misteel']) giveCard(state, 'you', id);
  for (const id of ['ashkit', 'briarcub', 'galedancer', 'pondherald', 'stormrook']) giveCard(state, 'foe', id);
  state.you.deck = state.you.deck.slice(0, 14);
  state.foe.deck = state.foe.deck.slice(0, 13);
  return state;
}

export function seedEndShot(won) {
  const state = seedTableShot();
  state.winner = won ? 'you' : 'foe';
  state.phase = 'over';
  state.turn = won ? 9 : 11;
  state.you.life = won ? 9 : 0;
  state.foe.life = won ? 0 : 6;
  state.stats = { cardsPlayed: 14, damageDealt: 31, creaturesSlain: 7 };
  return state;
}
