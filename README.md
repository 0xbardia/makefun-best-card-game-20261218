# makefun-best-card-game-20261218

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/0xbardia/makefun-best-card-game-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/0xbardia/makefun-best-card-game-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**EMBERFALL — Duel of the Four Currents.** An original card battler: you, the Lantern Keeper, duel the Ashen Warden across a felt table lit by drifting embers. You hold 24 life, the Warden 26; aether grows each turn; creatures strike the turn after they arrive — except Gale ◆, which strikes at once.

Four currents, told apart by colour and shape: **Ember ▲** sparks the enemy hero, **Tide ●** mends and draws, **Gale ◆** is swift, **Root ■** guards. Two twists make every hand a decision:

- **Resonance** — a second card of the same suit in one turn enters **+2/+2**. Hold pairs, strike hard.
- **Counter-current** — ▲ beats ■ beats ◆ beats ● beats ▲ for **+1 damage** when creatures trade blows.

The Warden telegraphs its intent, chases its own resonance pairs, trades when the counter-current favours it, and goes for your hero when it doesn't. Guards must fall before either hero can be struck.

## Play

Static files, no build step, no network: serve `game/` with any static server (`node serve.ts`, then open the printed address) or open `game/index.html` in desktop Chrome.

- **Mouse:** click a glowing card to play it; click a ready creature, then its target.
- **Keyboard:** `1`–`8` select a hand card, `Enter` play/strike, `←`/`→` aim, `Tab` cycle attackers, `Space` end turn, `Esc` cancel, `M` mute.

Sound is synthesized with WebAudio — no audio files. Source is split by job under `game/src/` (cards, deck, rules, opponent, render, effects, input, audio, shots, main); the rules are pure logic with no DOM, so whole duels simulate in tests. `main.ts` hands the entry in: it copies `game/` and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` via the kit's `buildDossier`.

MIT licensed.
