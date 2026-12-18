// Emberfall decks: seeded randomness, shuffling, drawing.
import { DECK_RECIPE, HAND_LIMIT } from './cards.js';

// Small fast PRNG so screenshot states and tests can be deterministic.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

let uidCounter = 1;
export function nextUid() { return uidCounter++; }

export function buildDeck(rng) {
  const deck = DECK_RECIPE.map((defId) => ({ uid: nextUid(), defId }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Draw up to n cards; a full hand burns the draw, an empty deck bites for 1 (fatigue).
export function drawCards(player, n, events) {
  for (let k = 0; k < n; k++) {
    if (player.deck.length === 0) {
      player.life -= 1;
      events.push({ type: 'fatigue', side: player.side, amount: 1 });
      continue;
    }
    const card = player.deck.pop();
    if (player.hand.length >= HAND_LIMIT) {
      events.push({ type: 'burned-draw', side: player.side, defId: card.defId });
    } else {
      player.hand.push(card);
      events.push({ type: 'draw', side: player.side, uid: card.uid });
    }
  }
}
