// Emberfall input: mouse clicks on cards/heroes plus full keyboard play.
// Handlers supplied by main.js: onHandCard(i), onBoardCard(uid, side),
// onHero(side), onEndTurn(), onKey(action).
export function bindInput(handlers) {
  document.getElementById('you-hand').addEventListener('click', (event) => {
    const card = event.target.closest('.card[data-hand-index]');
    if (card) handlers.onHandCard(Number(card.dataset.handIndex));
  });
  for (const [id, side] of [['you-board', 'you'], ['foe-board', 'foe']]) {
    document.getElementById(id).addEventListener('click', (event) => {
      const card = event.target.closest('.card[data-uid]');
      if (card) handlers.onBoardCard(Number(card.dataset.uid), side);
    });
  }
  document.getElementById('foe-hero').addEventListener('click', () => handlers.onHero('foe'));
  document.getElementById('end-turn').addEventListener('click', () => handlers.onEndTurn());
  document.getElementById('play-button').addEventListener('click', () => handlers.onStart());
  document.getElementById('again-button').addEventListener('click', () => handlers.onStart());

  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key >= '1' && key <= '8') handlers.onKey({ type: 'select-hand', index: Number(key) - 1 });
    else if (key === 'Enter') handlers.onKey({ type: 'confirm' });
    else if (key === ' ') { event.preventDefault(); handlers.onKey({ type: 'end-turn' }); }
    else if (key === 'Escape') handlers.onKey({ type: 'cancel' });
    else if (key === 'ArrowLeft' || key === 'a') handlers.onKey({ type: 'aim', dir: -1 });
    else if (key === 'ArrowRight' || key === 'd') handlers.onKey({ type: 'aim', dir: 1 });
    else if (key === 'Tab') { event.preventDefault(); handlers.onKey({ type: 'cycle-attacker' }); }
    else if (key === 'm') handlers.onKey({ type: 'mute' });
  });
}
