/**
 * Catalog: the Sprite Hollow universe (from hollow.js) plus trails, boards and
 * daily missions. Everything the run, the collection book and the codex read.
 */
import {
  SPECIES,
  BIOMES,
  RARITIES,
  RARITY_KEYS,
  POWERUPS,
  TYPES,
  TYPE_BY_ID,
  SHINIES,
  SHINY_BY_ID,
  STAGES,
  SKILLS,
  WEATHERS,
  BOSSES,
  CURRENCIES,
  SPECIALS,
  getSpecies,
  getPuffle,
  puffleId,
  rollWild,
  stageForXp,
  vivid,
  ELEMENTS,
  elementEdge,
  TYPE_ELEMENT,
  elementOfType,
  SPRINKLEPUFF,
} from './hollow.js';

export {
  SPECIES,
  BIOMES,
  RARITIES,
  RARITY_KEYS,
  POWERUPS,
  TYPES,
  TYPE_BY_ID,
  SHINIES,
  SHINY_BY_ID,
  STAGES,
  SKILLS,
  WEATHERS,
  BOSSES,
  CURRENCIES,
  SPECIALS,
  getSpecies,
  getPuffle,
  puffleId,
  rollWild,
  stageForXp,
  vivid,
  ELEMENTS,
  elementEdge,
  TYPE_ELEMENT,
  elementOfType,
  SPRINKLEPUFF,
};

export const TRAILS = [
  { id: 'sakura', name: 'Sakura Drift', price: 0, currency: 'coins', colors: [0xff9ad5, 0xffd0e6, 0xff6fae] },
  { id: 'sparkle', name: 'Stardust', price: 200, currency: 'coins', colors: [0xffeaa3, 0xffffff, 0xffc23c] },
  { id: 'smoke', name: 'Hollow Smoke', price: 350, currency: 'coins', colors: [0xb9a8ff, 0x8f7ad6, 0xe0d6ff] },
  { id: 'rainbow', name: 'Rainbow Wish', price: 600, currency: 'coins', colors: [0xff6f8f, 0x7ef0a0, 0x7ec8ff, 0xffd36e] },
  { id: 'starfall', name: 'Starfall', price: 950, currency: 'coins', colors: [0x8fd8ff, 0xffffff, 0x6fb0ff] },
  { id: 'confetti', name: 'Confetti Trail', price: 300, currency: 'coins', colors: [0xff6f8f, 0xffd34a, 0x7ef0a0, 0x7ec8ff, 0xc6a8ff] },
  { id: 'fire', name: 'Fire Trail', price: 450, currency: 'coins', colors: [0xff4a1c, 0xff8a2a, 0xffd34a] },
  { id: 'pinkfire', name: 'Pink Fire Trail', price: 500, currency: 'coins', colors: [0xff6fae, 0xff9ecf, 0xffc0e0] },
  { id: 'lightning', name: 'Lightning Trail', price: 550, currency: 'coins', colors: [0xfff3a8, 0xffffff, 0xffe066] },
  { id: 'cherryblossom', name: 'Cherry Blossom Trail', price: 400, currency: 'coins', colors: [0xffb3d9, 0xffd0e6, 0xff9ad5] },
  { id: 'bubble', name: 'Bubble Trail', price: 350, currency: 'coins', colors: [0x8fd8ff, 0xc6f6ff, 0xffffff] },
  { id: 'glitch', name: 'Glitch Trail', price: 700, currency: 'coins', colors: [0xc6ff4a, 0xff6fd8, 0x6ff0ff, 0xffd34a] },
  { id: 'aurora', name: 'Aurora Trail', price: 800, currency: 'coins', colors: [0xa8fff0, 0xc6b0ff, 0xff9ecf, 0x8ff0ff] },
  { id: 'frost', name: 'Frost Trail', price: 450, currency: 'coins', colors: [0xd8f6ff, 0xffffff, 0xa8f0ff] },
  { id: 'lava', name: 'Lava Trail', price: 500, currency: 'coins', colors: [0xff6a3c, 0xffa06a, 0xffd34a] },
  { id: 'shadow', name: 'Shadow Trail', price: 600, currency: 'coins', colors: [0x6f5a9c, 0x9d7bff, 0xb9a8ff] },
  { id: 'cosmic', name: 'Cosmic Trail', price: 750, currency: 'coins', colors: [0xa89aff, 0xc6b8ff, 0xffd6ff] },
  { id: 'neon', name: 'Neon Trail', price: 650, currency: 'coins', colors: [0x2ff0c8, 0x5fffd0, 0x8cffe8] },
  { id: 'golden', name: 'Golden Trail', price: 900, currency: 'blossoms', colors: [0xffd34a, 0xffe6a8, 0xfff3b0] },
  { id: 'crystal', name: 'Crystal Trail', price: 850, currency: 'coins', colors: [0x8ff0ff, 0xc6a8ff, 0xffffff] },
  { id: 'candy', name: 'Candy Trail', price: 400, currency: 'coins', colors: [0xff9ecf, 0xffd36e, 0xff6fae] },
  { id: 'nature', name: 'Nature Trail', price: 400, currency: 'coins', colors: [0x63d24a, 0x9dff7a, 0xc6ffd6] },
  { id: 'dream', name: 'Dream Trail', price: 550, currency: 'coins', colors: [0xe0d0ff, 0xc6b8e8, 0xffd6ff] },
  { id: 'ocean', name: 'Ocean Trail', price: 500, currency: 'coins', colors: [0x3fa8e0, 0x8fd8f0, 0xc6f6ff] },
  { id: 'time', name: 'Time Trail', price: 700, currency: 'coins', colors: [0xc6b8e8, 0xd8c8ff, 0xe0d6ff] },
  { id: 'spirit', name: 'Spirit Trail', price: 600, currency: 'coins', colors: [0xc8b6ff, 0xe4d8ff, 0xffffff] },
];

export const BOARDS = [
  { id: 'petal', name: 'Petal Board', price: 0, currency: 'coins', deck: '#ffb3d4', rim: '#ff5f9e', glow: '#ffd0e6' },
  { id: 'cloud', name: 'Cloud Board', price: 500, currency: 'coins', deck: '#e6f7ff', rim: '#8fd0ff', glow: '#ffffff' },
  { id: 'crystal', name: 'Crystal Board', price: 1200, currency: 'coins', deck: '#dcc4ff', rim: '#8f5fff', glow: '#e8d8ff' },
  { id: 'aurora', name: 'Aurora Board', price: 2500, currency: 'coins', deck: '#a8fff0', rim: '#3fd0d6', glow: '#c6fff6' },
];

export const MISSION_POOL = [
  { type: 'blossoms', label: 'Collect {n} crystals', targets: [30, 45, 60], reward: { coins: 70 } },
  { type: 'coins', label: 'Grab {n} candy stars', targets: [35, 55, 75], reward: { coins: 90 } },
  { type: 'distance', label: 'Roll {n} m in one run', targets: [300, 450, 600], reward: { blossoms: 2 } },
  { type: 'gates', label: 'Clear {n} realm portals', targets: [2, 3, 5], reward: { keys: 1 } },
  { type: 'board', label: 'Ride a board {n} times', targets: [1, 2, 3], reward: { coins: 60 } },
  { type: 'boss', label: 'Fell {n} realm bosses', targets: [1, 2, 3], reward: { shards: 2 } },
  { type: 'wild', label: 'Befriend {n} wild puffles', targets: [1, 2, 3], reward: { dust: 2 } },
  { type: 'pickups', label: 'Gather {n} stars & crystals', targets: [70, 100, 140], reward: { blossoms: 1 } },
];

const hash = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

export function missionDateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Deterministic three missions for a given day. */
export function makeDailyMissions(dateKey = missionDateKey()) {
  const seed = hash(dateKey);
  const picks = [...MISSION_POOL];
  const chosen = [];
  for (let i = 0; i < 3 && picks.length; i++) {
    const idx = (seed >>> (i * 5)) % picks.length;
    chosen.push(picks.splice(idx, 1)[0]);
  }
  return chosen.map((m, i) => {
    const target = m.targets[(seed >>> (i * 3)) % m.targets.length];
    return {
      id: `${dateKey}-${m.type}`,
      type: m.type,
      label: m.label.replace('{n}', target),
      target,
      progress: 0,
      done: false,
      reward: m.reward,
    };
  });
}

export const getTrail = (id) => TRAILS.find((t) => t.id === id) || TRAILS[0];
export const getBoard = (id) => BOARDS.find((b) => b.id === id) || BOARDS[0];

export const CURRENCY_NAME = { coins: 'stars', blossoms: 'crystals', keys: 'tokens', shards: 'shards', dust: 'dust', fragments: 'fragments' };

export const PRICE_LABEL = (item) =>
  item.price === 0 ? 'Free' : `${item.price} ${CURRENCY_NAME[item.currency] || item.currency}`;
