// Emberfall card pool: the four currents, their shapes, and every creature.
export const SUITS = {
  ember: { key: 'ember', name: 'EMBER', shape: '▲', colour: '#ff7847', beats: 'root' },
  tide:  { key: 'tide',  name: 'TIDE',  shape: '●', colour: '#4dc9ff', beats: 'ember' },
  gale:  { key: 'gale',  name: 'GALE',  shape: '◆', colour: '#c9a7ff', beats: 'tide' },
  root:  { key: 'root',  name: 'ROOT',  shape: '■', colour: '#8fe36b', beats: 'gale' },
};

// onPlay effects: burn (damage to enemy hero), heal (own hero), draw, mend (heal own creatures)
export const CARD_POOL = [
  // Ember ▲ — fire that bites the hero the moment it lands
  { id: 'ashkit',    name: 'Ashkit Fox',     suit: 'ember', cost: 1, atk: 2, hp: 1, art: '🦊', text: 'Spark: deal 1 to the enemy hero.', onPlay: ['burn', 1] },
  { id: 'coalsprite',name: 'Coal Sprite',    suit: 'ember', cost: 2, atk: 3, hp: 2, art: '🔥', text: 'Spark: deal 1 to the enemy hero.', onPlay: ['burn', 1] },
  { id: 'pyreherald',name: 'Pyre Herald',    suit: 'ember', cost: 3, atk: 4, hp: 3, art: '🐦‍🔥', text: 'Spark: deal 2 to the enemy hero.', onPlay: ['burn', 2] },
  { id: 'magmahound',name: 'Magma Hound',    suit: 'ember', cost: 4, atk: 5, hp: 4, art: '🐺', text: 'Spark: deal 1 to the enemy hero.', onPlay: ['burn', 1] },
  { id: 'embertitan',name: 'Ember Titan',    suit: 'ember', cost: 6, atk: 8, hp: 7, art: '🌋', text: 'Spark: deal 2 to the enemy hero.', onPlay: ['burn', 2] },
  // Tide ● — water that mends and refills the hand
  { id: 'pondherald',name: 'Pond Herald',    suit: 'tide', cost: 1, atk: 1, hp: 3, art: '🐸', text: 'Mend: heal your hero 2.', onPlay: ['heal', 2] },
  { id: 'misteel',   name: 'Mist Eel',       suit: 'tide', cost: 2, atk: 2, hp: 3, art: '🐍', text: 'Flow: draw a card.', onPlay: ['draw', 1] },
  { id: 'tidecaller',name: 'Tidecaller',     suit: 'tide', cost: 3, atk: 3, hp: 4, art: '🧜', text: 'Mend: heal your hero 3.', onPlay: ['heal', 3] },
  { id: 'shellguard',name: 'Shellback Guard',suit: 'tide', cost: 4, atk: 3, hp: 7, art: '🐢', text: 'Guard. Flow: draw a card.', keyword: 'guard', onPlay: ['draw', 1] },
  { id: 'deeplevi',  name: 'Deep Leviathan', suit: 'tide', cost: 6, atk: 7, hp: 9, art: '🐋', text: 'Mend: heal your hero 4.', onPlay: ['heal', 4] },
  // Gale ◆ — wind that strikes the turn it arrives
  { id: 'galesparrow',name: 'Gale Sparrow',  suit: 'gale', cost: 1, atk: 2, hp: 1, art: '🐦', text: 'Swift: strikes at once.', keyword: 'swift' },
  { id: 'galedancer', name: 'Gale Dancer',   suit: 'gale', cost: 2, atk: 3, hp: 2, art: '🦋', text: 'Swift: strikes at once.', keyword: 'swift' },
  { id: 'stormrook',  name: 'Storm Rook',    suit: 'gale', cost: 3, atk: 4, hp: 3, art: '🦅', text: 'Swift: strikes at once.', keyword: 'swift' },
  { id: 'skyserpent', name: 'Sky Serpent',   suit: 'gale', cost: 5, atk: 6, hp: 5, art: '🐉', text: 'Swift: strikes at once.', keyword: 'swift' },
  { id: 'tempestowl', name: 'Tempest Owl',   suit: 'gale', cost: 4, atk: 4, hp: 5, art: '🦉', text: 'Flow: draw a card.', onPlay: ['draw', 1] },
  // Root ■ — earth that stands in the way
  { id: 'briarcub',   name: 'Briar Cub',     suit: 'root', cost: 1, atk: 1, hp: 4, art: '🐻', text: 'Guard: must be struck first.', keyword: 'guard' },
  { id: 'mossback',   name: 'Mossback',      suit: 'root', cost: 2, atk: 2, hp: 5, art: '🦎', text: 'Guard: must be struck first.', keyword: 'guard' },
  { id: 'thornwarden',name: 'Thorn Warden',  suit: 'root', cost: 3, atk: 3, hp: 6, art: '🌵', text: 'Guard: must be struck first.', keyword: 'guard' },
  { id: 'stagelder',  name: 'Stag Elder',    suit: 'root', cost: 5, atk: 5, hp: 8, art: '🦌', text: 'Guard. Mend: heal your hero 2.', keyword: 'guard', onPlay: ['heal', 2] },
  { id: 'rootheart',  name: 'Old Rootheart', suit: 'root', cost: 6, atk: 6, hp: 11, art: '🌳', text: 'Guard: must be struck first.', keyword: 'guard' },
];

export const cardById = (id) => CARD_POOL.find((c) => c.id === id);

// One shared recipe for both duelists: 27 cards, every current represented.
export const DECK_RECIPE = [
  'ashkit', 'ashkit', 'coalsprite', 'coalsprite', 'pyreherald', 'magmahound', 'embertitan',
  'pondherald', 'pondherald', 'misteel', 'misteel', 'tidecaller', 'shellguard', 'deeplevi',
  'galesparrow', 'galesparrow', 'galedancer', 'galedancer', 'stormrook', 'tempestowl', 'skyserpent',
  'briarcub', 'mossback', 'mossback', 'thornwarden', 'stagelder', 'rootheart',
];

export const STARTING_LIFE = 24;
export const BOARD_SLOTS = 4;
export const HAND_LIMIT = 8;
export const AETHER_CAP = 8;
