// The Ashen Warden: a readable opponent. It favours Ember burn and Root guards,
// telegraphs its intent, trades when the counter-current favours it, else goes for the hero.
import { cardById } from './cards.js';
import { canPlay, legalTargets, readyAttackers, counterBonus, isResonant } from './rules.js';

// What the Warden is about to do, in words the player can plan around.
export function wardenIntent(state) {
  const foe = state.foe;
  const ready = readyAttackers(state, 'foe');
  const boardPower = ready.reduce((sum, c) => sum + c.atk, 0);
  const guards = state.you.board.some((c) => cardById(c.defId).keyword === 'guard');
  if (boardPower >= state.you.life && !guards) return 'Intent: ⚔ lethal strike!';
  if (ready.length > 0 && guards) return 'Intent: ⚔ breaking your guard';
  if (ready.length > 0) return `Intent: ⚔ striking for ${boardPower}`;
  if (foe.hand.length >= 6) return 'Intent: ▲ hoarding a resonance';
  if (foe.life <= 8) return 'Intent: ● mending its wounds';
  return 'Intent: ▲ gathering embers…';
}

// Score a hand card for the Warden: resonance pairs and burn finishers score high.
export function scorePlay(state, handIndex) {
  const foe = state.foe;
  const def = cardById(foe.hand[handIndex].defId);
  let score = def.atk * 2 + def.hp + def.cost;
  if (isResonant(foe, def)) score += 9;                       // chase the +2/+2
  if (foe.hand.some((c, i) => i !== handIndex && cardById(c.defId).suit === def.suit
      && cardById(c.defId).cost <= foe.aether - def.cost)) score += 5; // set up a pair
  if (def.onPlay?.[0] === 'burn') score += state.you.life <= 6 ? 12 : 3;
  if (def.onPlay?.[0] === 'heal') score += foe.life <= 10 ? 7 : 1;
  if (def.keyword === 'guard' && foe.life <= 12) score += 5;
  if (def.keyword === 'swift') score += 3;
  return score;
}

// Next card the Warden wants to play, or -1 when it is done summoning.
export function choosePlay(state) {
  let best = -1; let bestScore = 0;
  state.foe.hand.forEach((_, i) => {
    if (!canPlay(state, 'foe', i)) return;
    const s = scorePlay(state, i);
    if (s > bestScore) { bestScore = s; best = i; }
  });
  return best;
}

// Next strike for the Warden: favourable trades first (counter-current, clean kills),
// otherwise the hero. Returns { attackerUid, target } or null.
export function chooseStrike(state) {
  const attackers = readyAttackers(state, 'foe');
  if (attackers.length === 0) return null;
  const targets = legalTargets(state, 'foe');
  const creatureTargets = targets.filter((t) => t !== 'hero');
  let best = null;
  for (const attacker of attackers) {
    const atkDef = cardById(attacker.defId);
    for (const uid of creatureTargets) {
      const defender = state.you.board.find((c) => c.uid === uid);
      const defDef = cardById(defender.defId);
      const dealt = attacker.atk + counterBonus(atkDef, defDef);
      const taken = defender.atk + counterBonus(defDef, atkDef);
      const kills = dealt >= defender.hp;
      const survives = taken < attacker.hp;
      let value = 0;
      if (kills && survives) value = 30 + defender.atk * 2;       // free kill
      else if (kills && defender.atk >= attacker.atk) value = 18; // even trade up
      else if (defDef.keyword === 'guard') value = 10 + dealt;    // chew the wall
      if (value > 0 && (!best || value > best.value)) {
        best = { attackerUid: attacker.uid, target: uid, value };
      }
    }
  }
  if (best) return best;
  // No good trade: hit the hero with the biggest ready creature (guards may force a target).
  const biggest = [...attackers].sort((a, b) => b.atk - a.atk)[0];
  if (targets.includes('hero')) return { attackerUid: biggest.uid, target: 'hero', value: 1 };
  const weakestGuard = creatureTargets
    .map((uid) => state.you.board.find((c) => c.uid === uid))
    .sort((a, b) => a.hp - b.hp)[0];
  return { attackerUid: biggest.uid, target: weakestGuard.uid, value: 1 };
}
