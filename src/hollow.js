import { cosmosBloodline } from './armyverse-cosmos.js';
/**
 * Sprite Hollow: Puffle Rush Realms
 * The universe data — puffle types, rarities, shiny forms, evolution stages,
 * skills, realms (biomes), weather, power-ups, bosses and collectibles.
 * Everything the collection book, the codex and the run pull from.
 */

/* ── palette helper (shared by the 3D puffle and the card portrait) ── */

export function vivid(hex, { sat = 0.08, dark = 0.06 } = {}) {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d > 0.0001) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  const ns = Math.min(1, s + sat);
  const nl = l >= 0.985 || l < 0.2 ? l : l - dark;
  const hue2rgb = (p, q, t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  let nr = nl;
  let ng = nl;
  let nb = nl;
  if (ns > 0) {
    const q = nl < 0.5 ? nl * (1 + ns) : nl + ns - nl * ns;
    const p = 2 * nl - q;
    nr = hue2rgb(p, q, h + 1 / 3);
    ng = hue2rgb(p, q, h);
    nb = hue2rgb(p, q, h - 1 / 3);
  }
  const to = (v) =>
    Math.round(Math.max(0, Math.min(1, v)) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${to(nr)}${to(ng)}${to(nb)}`;
}

function toHsl(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d > 0.0001) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return { h, s, l };
}

export function hslHex(hex, dh = 0, ds = 0, dl = 0) {
  const { h, s, l } = toHsl(hex);
  const nh = (h + dh + 1) % 1;
  const ns = Math.max(0, Math.min(1, s + ds));
  const nl = Math.max(0.04, Math.min(0.98, l + dl));
  const hue2rgb = (p, q, t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = nl < 0.5 ? nl * (1 + ns) : nl + ns - nl * ns;
  const p = 2 * nl - q;
  const r = hue2rgb(p, q, nh + 1 / 3);
  const g = hue2rgb(p, q, nh);
  const b = hue2rgb(p, q, nh - 1 / 3);
  const to = (v) =>
    Math.round(Math.max(0, Math.min(1, v)) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}

/* ── 15 puffle types ──────────────────────────────────────────── */

export const TYPES = [
  { id: 'candy', name: 'Candy Puffle', element: 'Sugar', accessory: 'petal', skill: 'Coin Burst',
    blurb: 'A walking sweet shop. Smells of strawberry fizz.',
    pal: { a: '#ffd9ea', b: '#ff6fae', fluff: '#ffa8d0', belly: '#fff5fb', cheek: '#ff5f97', iris: '#c93f78', crystal: '#ffd36e', aura: '#ffb3d9' } },
  { id: 'radioactive', name: 'Radioactive Puffle', element: 'Toxin', accessory: 'leaf', skill: 'Toxic Nova',
    blurb: 'Glows gently. Do not lick. It has strong opinions about licking.',
    pal: { a: '#e6ffb0', b: '#7ce02a', fluff: '#b6f45c', belly: '#f6ffe0', cheek: '#ffb03c', iris: '#4f8f1a', crystal: '#c6ff4a', aura: '#b6ff6a' } },
  { id: 'crystal', name: 'Crystal Puffle', element: 'Prism', accessory: 'crown', skill: 'Crystal Vision',
    blurb: 'Chimes when the light hits its crown.',
    pal: { a: '#eaf6ff', b: '#6fd0ff', fluff: '#a8e6ff', belly: '#ffffff', cheek: '#ffa3d0', iris: '#2f8fc4', crystal: '#c6a8ff', aura: '#9fe4ff' } },
  { id: 'shadow', name: 'Shadow Puffle', element: 'Umbra', accessory: 'crescent', skill: 'Speed Dash',
    blurb: 'Steps between one heartbeat and the next.',
    pal: { a: '#6f5a9c', b: '#241a45', fluff: '#6a55a8', belly: '#2a1d4d', cheek: '#ff7fb0', iris: '#ffd6a8', crystal: '#9d7bff', aura: '#8a6ad6' } },
  { id: 'celestial', name: 'Celestial Puffle', element: 'Star', accessory: 'halo', skill: 'Celestial Flight',
    blurb: 'Carries a little of every sky it has crossed.',
    pal: { a: '#fffbe0', b: '#ffd15c', fluff: '#ffe9a0', belly: '#fffdf0', cheek: '#ff9f6a', iris: '#c98a12', crystal: '#fff3a8', aura: '#ffe066' } },
  { id: 'nature', name: 'Nature Puffle', element: 'Bloom', accessory: 'leaf', skill: 'Air Glide',
    blurb: 'Flowers open when it laughs.',
    pal: { a: '#eaffc9', b: '#63d24a', fluff: '#a8ee7c', belly: '#fbfff0', cheek: '#ff9fc4', iris: '#3f8f3a', crystal: '#9dff7a', aura: '#bfff92' } },
  { id: 'frost', name: 'Frost Puffle', element: 'Ice', accessory: 'ice', skill: 'Frost Shield',
    blurb: 'Leaves tiny snowprints on warm afternoons.',
    pal: { a: '#eefcff', b: '#8fdcff', fluff: '#c4f0ff', belly: '#ffffff', cheek: '#ffb8e4', iris: '#3f8fc4', crystal: '#a8f0ff', aura: '#c8f4ff' } },
  { id: 'lava', name: 'Lava Puffle', element: 'Ember', accessory: 'star', skill: 'Magma Dash',
    blurb: 'Lava lamps are its lullabies.',
    pal: { a: '#ffe0a8', b: '#ff6a3c', fluff: '#ffa06a', belly: '#ffe9c9', cheek: '#ff4f7a', iris: '#a8341a', crystal: '#ffd36e', aura: '#ff8a4a' } },
  { id: 'lightning', name: 'Lightning Puffle', element: 'Spark', accessory: 'star', skill: 'Lightning Warp',
    blurb: 'Static clings to its fluff on dry days.',
    pal: { a: '#fffbd0', b: '#ffd02a', fluff: '#ffe86a', belly: '#fffdf0', cheek: '#ff7fd0', iris: '#a86a12', crystal: '#fff3a8', aura: '#ffe066' } },
  { id: 'ocean', name: 'Ocean Puffle', element: 'Tide', accessory: 'leaf', skill: 'Air Glide',
    blurb: 'Smells of salt and naps on warm rocks.',
    pal: { a: '#d8f6ff', b: '#3fa8e0', fluff: '#8fd8f0', belly: '#f4feff', cheek: '#ffa8c4', iris: '#1f6fa8', crystal: '#c6f6ff', aura: '#8fe8ff' } },
  { id: 'time', name: 'Time Puffle', element: 'Chronos', accessory: 'halo', skill: 'Celestial Flight',
    blurb: 'Always early. Always late. Never on time.',
    pal: { a: '#f0e8ff', b: '#7a6ab0', fluff: '#c6b8e8', belly: '#fbf8ff', cheek: '#ffb3d9', iris: '#5a4a8a', crystal: '#e0d6ff', aura: '#c6b8e8' } },
  { id: 'cosmic', name: 'Cosmic Puffle', element: 'Cosmos', accessory: 'crescent', skill: 'Star Storm',
    blurb: 'Keeps a tiny galaxy in its belly fluff.',
    pal: { a: '#b0a8ff', b: '#2a2a6a', fluff: '#8f8fe0', belly: '#2f2f66', cheek: '#ffb3f0', iris: '#e0d6ff', crystal: '#fff0ff', aura: '#a8a8ff' } },
  { id: 'dream', name: 'Dream Puffle', element: 'Slumber', accessory: 'crescent', skill: 'Star Storm',
    blurb: 'Half awake, half made of clouds.',
    pal: { a: '#f3e8ff', b: '#b48cff', fluff: '#d8c0ff', belly: '#fdf6ff', cheek: '#ffa8da', iris: '#7a52c9', crystal: '#ffd6ff', aura: '#dfc4ff' } },
  { id: 'neon', name: 'Neon Puffle', element: 'Spark', accessory: 'prime', skill: 'Lightning Warp',
    blurb: 'Buzzes at a frequency only parties understand.',
    pal: { a: '#d9fff6', b: '#2ff0c8', fluff: '#8cffe8', belly: '#f2fffd', cheek: '#ff5fb0', iris: '#1f9f8c', crystal: '#ff6fd8', aura: '#5fffd0' } },
  { id: 'galaxy', name: 'Galaxy Puffle', element: 'Cosmos', accessory: 'star', skill: 'Magnet Aura',
    blurb: 'A pocket of night sky with a heartbeat.',
    pal: { a: '#8f7ae6', b: '#2e2160', fluff: '#9b82ec', belly: '#342058', cheek: '#ff8fd6', iris: '#c9a8ff', crystal: '#ffd6ff', aura: '#9a7bff' } },
  { id: 'spirit', name: 'Spirit Puffle', element: 'Soul', accessory: 'halo', skill: 'Double Jump',
    blurb: 'Guards the gateways between hollows.',
    pal: { a: '#ffffff', b: '#c8b6ff', fluff: '#e4d8ff', belly: '#ffffff', cheek: '#ffb3d9', iris: '#7a5fd6', crystal: '#d9c6ff', aura: '#cbb6ff' } },
  { id: 'cyber', name: 'Cyber Puffle', element: 'Circuit', accessory: 'prime', skill: 'Speed Dash',
    blurb: 'Runs on bubblegum and bandwidth.',
    pal: { a: '#dff2ff', b: '#5f8fd6', fluff: '#9fc4f0', belly: '#f4f9ff', cheek: '#ff7fd0', iris: '#2f5fc4', crystal: '#6ff0ff', aura: '#8fc8ff' } },
  { id: 'ancient', name: 'Ancient Puffle', element: 'Rune', accessory: 'antler', skill: 'Hollow Shield',
    blurb: 'Older than the first gate, younger than the first joke.',
    pal: { a: '#ffeccb', b: '#c98a52', fluff: '#e8c08a', belly: '#fff8ec', cheek: '#ff9a8a', iris: '#7a4a2a', crystal: '#5fe6cf', aura: '#ffd9a8' } },
  { id: 'royal', name: 'Royal Puffle', element: 'Crown', accessory: 'crown', skill: 'Magnet Aura',
    blurb: 'Expects a red carpet. Accepts a golden path.',
    pal: { a: '#fff2c9', b: '#b06ae0', fluff: '#e0b0ff', belly: '#fff8ff', cheek: '#ff7fbf', iris: '#6a2fa0', crystal: '#ffd36e', aura: '#d8a8ff' } },
  { id: 'redkin', name: 'Redkin', element: 'Harvest', accessory: 'leaf', skill: 'Coin Burst',
    blurb: 'Half pumpkin, half radish, all heart. Rolls like a dream.',
    pal: { a: '#ff9a5a', b: '#d83a22', fluff: '#ffb284', belly: '#fff2dc', cheek: '#ff6f8f', iris: '#9a2a10', crystal: '#ffd36e', aura: '#ffb284' } },
  { id: 'shark', name: 'Smallfin', element: 'Tide', accessory: 'fin', skill: 'Magnet Aura',
    blurb: 'Small but fierce. Smells of salt and ambition.',
    pal: { a: '#b0d8ff', b: '#3a8fd6', fluff: '#8fc4f0', belly: '#e8f4ff', cheek: '#ff8fc4', iris: '#1f6fa8', crystal: '#8ff0ff', aura: '#6fc8ff' } },
  { id: 'pigeon', name: 'Pigeon', element: 'Wind', accessory: 'wing', skill: 'Air Glide',
    blurb: 'Coos at the moon. Navigates by instinct and breadcrumbs.',
    pal: { a: '#d8d0c8', b: '#8a8078', fluff: '#c0b8b0', belly: '#f0ece8', cheek: '#ff9fc4', iris: '#4a4038', crystal: '#c8c0b8', aura: '#b0a8a0' } },
  { id: 'dog', name: 'Barkin', element: 'Loyalty', accessory: 'collar', skill: 'Frost Shield',
    blurb: 'Loyal to the bone. Fetches stars, crystals, and compliments.',
    pal: { a: '#d4a87a', b: '#8a6038', fluff: '#c49868', belly: '#f0e4d4', cheek: '#ff8fc4', iris: '#5a3818', crystal: '#ffd36e', aura: '#e0b888' } },
  { id: 'unicorn', name: 'Dreaming', element: 'Dream', accessory: 'horn', skill: 'Celestial Flight',
    blurb: 'Half awake, half made of rainbows and wishes.',
    pal: { a: '#ffc8e8', b: '#d888ff', fluff: '#e8b0ff', belly: '#fff0fa', cheek: '#ff9fd4', iris: '#8a4fc4', crystal: '#ffd6ff', aura: '#e8c0ff' } },
  { id: 'skull', name: 'Sugar Skull', element: 'Spirit', accessory: 'skull', skill: 'Toxic Nova',
    blurb: 'Sweet to the bone. Celebrates every day like it is the last.',
    pal: { a: '#ffffff', b: '#ff8fc2', fluff: '#ffc8e0', belly: '#ffffff', cheek: '#ff4f8f', iris: '#c93f78', crystal: '#ffffff', aura: '#ffb3d9' } },
];

export const TYPE_BY_ID = Object.fromEntries(TYPES.map((t) => [t.id, t]));

/** Every type's battle element. */
export const TYPE_ELEMENT = {
  candy: 'candy', radioactive: 'toxic', crystal: 'crystal', shadow: 'dark', celestial: 'celestial',
  nature: 'nature', frost: 'frost', lava: 'lava', dream: 'dream', neon: 'electric', galaxy: 'cosmic',
  spirit: 'spirit', cyber: 'cyber', ancient: 'time', royal: 'light', lightning: 'electric',
  ocean: 'water', time: 'time', cosmic: 'cosmic',
  shark: 'water', pigeon: 'wind', dog: 'light', unicorn: 'dream', skull: 'spirit', redkin: 'nature',
};

export const elementOfType = (typeId) => TYPE_ELEMENT[typeId] || 'candy';

/* ── 14 rarities ──────────────────────────────────────────────── */

export const RARITIES = {
  common: { label: 'Common', color: '#a8e0b0', edge: '#4f8f5f', tier: 0, weight: 30, mul: 1.0 },
  uncommon: { label: 'Uncommon', color: '#8fe0c8', edge: '#2f8f77', tier: 1, weight: 22, mul: 1.1 },
  rare: { label: 'Rare', color: '#8fd0ff', edge: '#2f6fbf', tier: 2, weight: 16, mul: 1.25 },
  epic: { label: 'Epic', color: '#c7a4ff', edge: '#6a3fc0', tier: 3, weight: 11, mul: 1.45 },
  legendary: { label: 'Legendary', color: '#ffd36e', edge: '#b8791a', tier: 4, weight: 7, mul: 1.7 },
  mythic: { label: 'Mythic', color: '#ff9ab8', edge: '#b02f5c', tier: 5, weight: 4.5, mul: 2.0 },
  ancient: { label: 'Ancient', color: '#d6b98f', edge: '#7d5a2a', tier: 6, weight: 3, mul: 2.35 },
  divine: { label: 'Divine', color: '#fff2b8', edge: '#b8912a', tier: 7, weight: 2, mul: 2.75 },
  cosmic: { label: 'Cosmic', color: '#a8b8ff', edge: '#3f4fc0', tier: 8, weight: 1.3, mul: 3.2 },
  celestial: { label: 'Celestial', color: '#c6fff6', edge: '#2f9f9a', tier: 9, weight: 0.9, mul: 3.7 },
  hollowborn: { label: 'Hollowborn', color: '#bfa8ff', edge: '#5b3b9c', tier: 10, weight: 0.5, mul: 4.6 },
  eternal: { label: 'Eternal', color: '#ffe6a8', edge: '#a86fd6', tier: 11, weight: 0.24, mul: 5.4 },
  creator: { label: 'Creator', color: '#ffffff', edge: '#ff6fb0', tier: 12, weight: 0.08, mul: 7.0 },
};

export const RARITY_KEYS = Object.keys(RARITIES);

/* ── shiny variants ───────────────────────────────────────────── */

export const SHINIES = [
  { id: 'shiny', name: 'Shiny', cls: 'sh-shiny', mul: 1.15, tint: { s: 0.12, l: 0.04 }, blurb: 'Sparkles under any light.' },
  { id: 'rainbow', name: 'Rainbow', cls: 'sh-rainbow', mul: 1.3, tint: null, rainbow: true, blurb: 'Every hair a different colour.' },
  { id: 'crystal', name: 'Crystal', cls: 'sh-crystal', mul: 1.45, tint: { h: 0.02, s: 0.06, l: 0.1 }, blurb: 'Fur like cut glass.' },
  { id: 'neon', name: 'Neon', cls: 'sh-neon', mul: 1.55, tint: { h: 0.1, s: 0.3, l: 0.1 }, blurb: 'Glows at a frequency only parties understand.' },
  { id: 'cosmic', name: 'Cosmic', cls: 'sh-galaxy', mul: 1.7, tint: { h: 0.03, s: 0.18, l: -0.14 }, blurb: 'Bottled starlight in every curl.' },
  { id: 'celestial', name: 'Celestial', cls: 'sh-eternal', mul: 1.85, tint: { s: 0.1, l: 0.16 }, blurb: 'Carries a halo of its own dawn.' },
  { id: 'prism', name: 'Prism', cls: 'sh-prismatic', mul: 2.0, tint: { h: 0.12, s: 0.2, l: 0.06 }, blurb: 'Refracts into seven puffles.' },
  { id: 'eternal', name: 'Eternal', cls: 'sh-eternal', mul: 2.3, tint: { s: 0.22, l: 0.12 }, blurb: 'Will outlive the hollow itself.' },
  { id: 'creator', name: 'Creator', cls: 'sh-creator', mul: 2.8, tint: { s: 0.3, l: 0.18 }, blurb: 'Signed by whoever wrote the stars.' },
];

export const SHINY_BY_ID = Object.fromEntries(SHINIES.map((s) => [s.id, s]));

/* ── evolution ────────────────────────────────────────────────── */

export const STAGES = [
  { id: 'baby', name: 'Baby', scale: 0.8, aura: 0.5, xp: 0 },
  { id: 'young', name: 'Young', scale: 0.9, aura: 0.7, xp: 120 },
  { id: 'adult', name: 'Adult', scale: 1.0, aura: 0.95, xp: 320 },
  { id: 'elder', name: 'Elder', scale: 1.08, aura: 1.2, xp: 700 },
  { id: 'legendary', name: 'Legendary', scale: 1.15, aura: 1.5, xp: 1200 },
  { id: 'divine', name: 'Divine', scale: 1.22, aura: 1.85, xp: 1900 },
  { id: 'cosmic', name: 'Cosmic', scale: 1.3, aura: 2.3, xp: 2800 },
  { id: 'eternal', name: 'Eternal', scale: 1.4, aura: 3.0, xp: 4000 },
];

/* ── elements: strengths and weaknesses ───────────────────────── */

export const ELEMENTS = {
  candy: { name: 'Candy', color: '#ff8fc2', strong: ['nature', 'dream'], weak: ['toxic', 'lava'] },
  frost: { name: 'Frost', color: '#8fdcff', strong: ['nature', 'water'], weak: ['lava', 'crystal'] },
  lava: { name: 'Lava', color: '#ff6a3c', strong: ['frost', 'crystal'], weak: ['water', 'toxic'] },
  crystal: { name: 'Crystal', color: '#8ff0ff', strong: ['frost', 'light'], weak: ['lava', 'time'] },
  toxic: { name: 'Toxic', color: '#c6ff4a', strong: ['candy', 'nature'], weak: ['light', 'frost'] },
  nature: { name: 'Nature', color: '#63d24a', strong: ['water', 'spirit'], weak: ['lava', 'frost'] },
  water: { name: 'Water', color: '#3fa8e0', strong: ['lava', 'dark'], weak: ['electric', 'frost'] },
  light: { name: 'Light', color: '#fff3b0', strong: ['dark', 'spirit'], weak: ['cosmic', 'crystal'] },
  dark: { name: 'Darkness', color: '#6f5a9c', strong: ['dream', 'light'], weak: ['light', 'water'] },
  spirit: { name: 'Spirit', color: '#c6ffd6', strong: ['dark', 'dream'], weak: ['light', 'cosmic'] },
  electric: { name: 'Electric', color: '#ffe86a', strong: ['water', 'cyber'], weak: ['nature', 'crystal'] },
  cosmic: { name: 'Cosmic', color: '#a89aff', strong: ['light', 'spirit'], weak: ['time', 'dark'] },
  dream: { name: 'Dream', color: '#e0d0ff', strong: ['time', 'spirit'], weak: ['dark', 'electric'] },
  time: { name: 'Time', color: '#c6b8e8', strong: ['cosmic', 'crystal'], weak: ['dream', 'chaos'] },
  celestial: { name: 'Celestial', color: '#fff0a8', strong: ['dark', 'toxic'], weak: ['time', 'cosmic'] },
  cyber: { name: 'Circuit', color: '#8fc8ff', strong: ['electric', 'dream'], weak: ['nature', 'toxic'] },
  chaos: { name: 'Chaos', color: '#ff7fd0', strong: ['time', 'cosmic'], weak: ['celestial', 'light'] },
};

/** +25% when your element beats theirs, -20% when it loses. */
export function elementEdge(mine, theirs) {
  const a = ELEMENTS[mine];
  const b = ELEMENTS[theirs];
  if (!a || !b) return 0;
  if (a.strong.includes(theirs)) return 1;
  if (a.weak.includes(theirs)) return -1;
  return 0;
}

export function stageForXp(xp = 0) {
  let stage = STAGES[0];
  for (const s of STAGES) if (xp >= s.xp) stage = s;
  return stage;
}

/* ── skills ───────────────────────────────────────────────────── */

export const SKILLS = {
  'Double Jump': { icon: '⇈', blurb: 'One extra hop in mid-air.' },
  'Air Glide': { icon: '☁', blurb: 'Hold jump to float on fluff wings.' },
  'Magnet Aura': { icon: '⌾', blurb: 'Collectibles lean toward you.' },
  'Coin Burst': { icon: '✦', blurb: 'Every candy star is worth extra.' },
  'Speed Dash': { icon: '»', blurb: 'Runs a little hotter than the rest.' },
  'Crystal Vision': { icon: '◈', blurb: 'Crystals count double.' },
  'Frost Shield': { icon: '❄', blurb: 'Starts each run shielded.' },
  'Toxic Nova': { icon: '☢', blurb: 'First hit is burned away.' },
  'Star Storm': { icon: '★', blurb: 'Combo multiplier climbs faster.' },
  'Celestial Flight': { icon: '✧', blurb: 'Glides over the first stretch.' },
  'Rainbow Bounce': { icon: '🌈', blurb: 'Double tap to bounce and vacuum up nearby rewards.' },
  'Sweet Attraction': { icon: '🍬', blurb: 'Collectibles drift toward you all run long.' },
};

/* ── realms (each is a biome) ─────────────────────────────────── */

const realm = (id, name, biome, pal, weather, boss, blurb, bossAlt = null) => ({
  id, name, biome, blurb, weather, boss, bossAlt,
  grass: pal.grass, grassAlt: pal.grassAlt, dirt: pal.dirt, rock: pal.rock,
  rockDark: pal.rockDark, leaf: pal.leaf, leafDark: pal.leafDark,
  blossom: pal.blossom, crystal: pal.crystal, sky: pal.sky, fog: pal.fog,
});

export const BIOMES = [
  realm('candy', 'Candy Kingdom', 'Bubble Gum Fields',
    { grass: '#7ee04e', grassAlt: '#6bd23f', dirt: '#c98a62', rock: '#ff9ecf', rockDark: '#e0709f', leaf: '#58d84a', leafDark: '#3fbf3d', blossom: '#ff9ecf', crystal: '#ffd36e', sky: '#ffd6ea', fog: '#ffe0f0' },
    ['Candy Storms', 'Sparkle Rain'], 'candyKing', 'Bubblegum hills, chocolate rivers and more sugar than sense.'),
  realm('radioactive', 'Radioactive Wasteland', 'Toxic Swamps',
    { grass: '#b6e84a', grassAlt: '#9fd83a', dirt: '#6a7a3a', rock: '#8fae4a', rockDark: '#5f7a2a', leaf: '#c6ff4a', leafDark: '#8fbf2a', blossom: '#e0ff7a', crystal: '#c6ff4a', sky: '#dfffc4', fog: '#d2f0b0' },
    ['Toxic Fog', 'Meteor Showers'], 'radioactiveTitan', 'Glow-green swamps that hum at night.'),
  realm('crystal', 'Crystal Caverns', 'Crystal Forests',
    { grass: '#7ef0d6', grassAlt: '#63e0c6', dirt: '#6a7ac0', rock: '#8fa8e8', rockDark: '#5f78c0', leaf: '#7ee8d8', leafDark: '#5fc0b8', blossom: '#c6fff6', crystal: '#8ff0ff', sky: '#d8f6ff', fog: '#c6ecff' },
    ['Crystal Blizzards', 'Sparkle Rain'], 'crystalDragon', 'A forest that rings when the wind finds it.'),
  realm('frost', 'Frozen Tundra', 'Frozen Lakes',
    { grass: '#dff6ff', grassAlt: '#c6ecff', dirt: '#9fb8d6', rock: '#b0cbe8', rockDark: '#8aa4c8', leaf: '#d8f4ff', leafDark: '#a8d0e8', blossom: '#ffffff', crystal: '#a8f0ff', sky: '#eaf8ff', fog: '#d8eefc' },
    ['Crystal Blizzards', 'Aurora Nights'], 'frostQueen', 'Snow so still you can hear it settle.'),
  realm('shadow', 'Shadow Hollow', 'Mushroom Jungles',
    { grass: '#8a6ad6', grassAlt: '#7458c0', dirt: '#4a3a72', rock: '#6a55a0', rockDark: '#493a72', leaf: '#9f8fe0', leafDark: '#6a55a8', blossom: '#c6a8ff', crystal: '#9d7bff', sky: '#b9a2ff', fog: '#a48bd6' },
    ['Celestial Storms', 'Toxic Fog'], 'shadowBeast', 'Quiet, purple, and full of listening mushrooms.'),
  realm('neon', 'Neon Metropolis', 'Rainbow Canyons',
    { grass: '#4ff0d0', grassAlt: '#3fd8c0', dirt: '#3f4a8a', rock: '#5f6fd6', rockDark: '#3f4fa0', leaf: '#5fffe0', leafDark: '#2fc0b0', blossom: '#ff6fd8', crystal: '#6ff0ff', sky: '#c6f6ff', fog: '#a8e8ff' },
    ['Rainbow Winds', 'Sparkle Rain'], 'neonPrince', 'A city that never stops humming.'),
  realm('dream', 'Dream Meadows', 'Cotton Candy Mountains',
    { grass: '#dff0ff', grassAlt: '#cbe4ff', dirt: '#b0a8d6', rock: '#c6b8f0', rockDark: '#9a8ac6', leaf: '#d6e8ff', leafDark: '#a8c0ee', blossom: '#ffc6ea', crystal: '#e0d0ff', sky: '#ffe0f4', fog: '#f0e6ff' },
    ['Aurora Nights', 'Rainbow Winds'], 'dreamEater', 'Where naps go when they grow up.'),
  realm('spirit', 'Spirit Forest', 'Star Gardens',
    { grass: '#b0f0c0', grassAlt: '#98e0ac', dirt: '#7aa88a', rock: '#9fc6b0', rockDark: '#7aa08c', leaf: '#c6ffd6', leafDark: '#8fd0a0', blossom: '#e0fff0', crystal: '#c6fff6', sky: '#e6fff4', fog: '#d0f6e6' },
    ['Toxic Fog', 'Aurora Nights'], 'spiritKeeper', 'Lanterns that light themselves for visitors.'),
  realm('sky', 'Sky Kingdom', 'Floating Islands',
    { grass: '#dff6ff', grassAlt: '#c6ecff', dirt: '#a8c6e8', rock: '#c6d8f0', rockDark: '#9fb2d6', leaf: '#e0f4ff', leafDark: '#b0d4ea', blossom: '#ffffff', crystal: '#c6f6ff', sky: '#eaf8ff', fog: '#e0f2ff' },
    ['Rainbow Rain', 'Aurora Nights'], 'skyWarden', 'Islands stacked all the way to the clouds.'),
  realm('ocean', 'Ocean Depths', 'Crystal Valleys',
    { grass: '#8ff0e0', grassAlt: '#6fd8c8', dirt: '#2f6f8a', rock: '#3f8fa8', rockDark: '#266a80', leaf: '#8ff0e0', leafDark: '#4fbfb0', blossom: '#d8fffa', crystal: '#8ff0ff', sky: '#bff0ff', fog: '#a8e0f0' },
    ['Sparkle Storms', 'Crystal Blizzards'], 'tideQueen', 'Sunlight in stripes, whales in the distance.'),
  realm('volcano', 'Volcano Core', 'Magma Fields',
    { grass: '#ffb07a', grassAlt: '#ff9050', dirt: '#8a3a2a', rock: '#a84a2a', rockDark: '#6f2a1a', leaf: '#ffb07a', leafDark: '#d06a3a', blossom: '#ffd36e', crystal: '#ff8a4a', sky: '#ffd0a8', fog: '#ffb890' },
    ['Meteor Showers', 'Toxic Fog'], 'coreTitan', 'Even the rocks are warm to the touch.'),
  realm('temple', 'Celestial Temple', 'Celestial Clouds',
    { grass: '#fff2c9', grassAlt: '#ffe6a8', dirt: '#c6a870', rock: '#e0d0a8', rockDark: '#b8a880', leaf: '#fff6d0', leafDark: '#d8c690', blossom: '#fff8e0', crystal: '#fff0a8', sky: '#fff8e6', fog: '#fff2d8' },
    ['Celestial Storms', 'Aurora Nights'], 'templeGuardian', 'Bells that ring without wind.'),
  realm('galaxy', 'Galaxy Frontier', 'Galaxy Gardens',
    { grass: '#a89aff', grassAlt: '#8f7ae6', dirt: '#3f3a8a', rock: '#5f52a8', rockDark: '#3a2f7a', leaf: '#c6b8ff', leafDark: '#8f7ae6', blossom: '#ffd6ff', crystal: '#c6d8ff', sky: '#b0a8ff', fog: '#a8a0e8' },
    ['Cosmic Eclipses', 'Meteor Showers'], 'galaxySerpent', 'The last quiet place before the rift.', 'galaxyWarden'),
  realm('rift', 'Time Rift', 'Rainbow Cliffs',
    { grass: '#e0d8f0', grassAlt: '#cfc6e6', dirt: '#7a6a9a', rock: '#9a8ac6', rockDark: '#6a5a96', leaf: '#e8e0ff', leafDark: '#b8a8e0', blossom: '#ffd6ff', crystal: '#e0d6ff', sky: '#e6e0ff', fog: '#d8d0f0' },
    ['Time Distortions', 'Celestial Storms'], 'riftKeeper', 'Yesterday is just up the path.'),
  realm('creator', 'Creator Realm', 'Cotton Candy Mountains',
    { grass: '#ffffff', grassAlt: '#fff2ff', dirt: '#d8c0e8', rock: '#f0e0ff', rockDark: '#c6a8d8', leaf: '#ffffff', leafDark: '#e0c8f0', blossom: '#ffe0ff', crystal: '#ffffff', sky: '#fff8ff', fog: '#fdf0ff' },
    ['Celestial Storms', 'Rainbow Rain'], 'creatorPuffle', 'Where the stars are signed before they fall.', 'eternalLord'),
  realm('farland', 'Farland Flora', 'Alien Gardens',
    { grass: '#9a6ae8', grassAlt: '#7a4ad0', dirt: '#3a2a6a', rock: '#5a4aa8', rockDark: '#3a2a7a', leaf: '#c68aff', leafDark: '#8a5ae0', blossom: '#ffd6ff', crystal: '#8ff0ff', sky: '#b8a0ff', fog: '#a890e8' },
    ['Cosmic Eclipses', 'Rainbow Rain'], 'farlandGuardian', 'Purple grass and pink alien trees on a world that is not ours.'),
];

export const WEATHERS = {
  'Sparkle Rain': { color: '#fff3b0', accent: '#ffffff', speed: 9, density: 1.0, icon: '✦' },
  'Candy Storms': { color: '#ff9ecf', accent: '#fff0f8', speed: 13, density: 1.3, icon: '🍬' },
  'Crystal Blizzards': { color: '#d8f6ff', accent: '#ffffff', speed: 15, density: 1.5, icon: '❄' },
  'Toxic Fog': { color: '#c6ff7a', accent: '#e0ffb0', speed: 3, density: 0.7, icon: '☣' },
  'Meteor Showers': { color: '#ffb36a', accent: '#ffe0a8', speed: 18, density: 1.1, icon: '☄' },
  'Rainbow Winds': { color: '#ffd6ff', accent: '#a8fff0', speed: 11, density: 1.0, icon: '🌈' },
  'Aurora Nights': { color: '#a8fff0', accent: '#c6b0ff', speed: 5, density: 0.9, icon: '✧' },
  'Celestial Storms': { color: '#fff0a8', accent: '#ffffff', speed: 16, density: 1.4, icon: '★' },
  'Rainbow Rain': { color: '#ff9ecf', accent: '#8ff0ff', speed: 10, density: 1.2, icon: '🌈' },
  'Sparkle Storms': { color: '#ffffff', accent: '#ffe27a', speed: 14, density: 1.5, icon: '✦' },
  'Candy Snow': { color: '#ffd6ee', accent: '#ffffff', speed: 6, density: 1.4, icon: '❅' },
  'Time Distortions': { color: '#d8c8ff', accent: '#fff0ff', speed: 4, density: 0.8, icon: '⧗' },
  'Cosmic Eclipses': { color: '#3a2f6a', accent: '#ffd6ff', speed: 7, density: 1.0, icon: '◑' },
};

/* ── power-ups ────────────────────────────────────────────────── */

export const POWERUPS = {
  magnet: { name: 'Magmelon', color: '#ff7fbf', icon: '≈', duration: 9 },
  shield: { name: 'Hollow Shield', color: '#7ee6ff', icon: '✧', duration: 14 },
  boost: { name: 'Galaxy Boost', color: '#ffd34a', icon: '✦', duration: 10 },
  glide: { name: 'Celestial Flight', color: '#bfa8ff', icon: '☁', duration: 5 },
  spring: { name: 'Jump Plum', color: '#8ff0a8', icon: '⇧', duration: 12 },
  berry: { name: 'Boomberry', color: '#ff7f8f', icon: '✹', duration: 0 },
  freeze: { name: 'Freeze Time', color: '#8fd8ff', icon: '❄', duration: 4 },
  dash: { name: 'Magma Dash', color: '#ff7a4a', icon: '»', duration: 6 },
  radio: { name: 'Radio Burst', color: '#c6ff4a', icon: '☢', duration: 5 },
  collector: { name: 'Crystal Collector', color: '#c6a8ff', icon: '◈', duration: 10 },
  rainbowDash: { name: 'Rainbow Dash', color: '#ff8fc2', icon: '🌈', duration: 7 },
  crystalBooster: { name: 'Crystal Booster', color: '#8ff0ff', icon: '◈', duration: 9 },
  giant: { name: 'Giant Growth', color: '#8ff0a8', icon: '⬆', duration: 8 },
  doubleRewards: { name: 'Double Rewards', color: '#ffd34a', icon: '×2', duration: 12 },
  tripleXp: { name: 'Triple XP', color: '#bfa8ff', icon: '×3', duration: 12 },
  rocket: { name: 'Rocket Launch', color: '#ff7a4a', icon: '➤', duration: 6 },
  warp: { name: 'Galaxy Warp', color: '#a89aff', icon: '✧', duration: 8 },
  luckyStar: { name: 'Lucky Star', color: '#fff3a8', icon: '★', duration: 10 },
  infiniteJump: { name: 'Infinite Jump', color: '#c6ffd6', icon: '⇈', duration: 9 },
  invisible: { name: 'Ghost Bloom', color: '#d8c8ff', icon: '◌', duration: 8 },
  megaCoin: { name: 'Mega Coin', color: '#ffd34a', icon: '★', duration: 10 },
};

/* ── bosses (one guards each late realm) ──────────────────────── */

export const BOSSES = {
  candyKing: { name: 'Candy King', color: '#ff6fae', reward: 60, blurb: 'Rules the gumdrop court.' },
  radioactiveTitan: { name: 'Radioactive Titan', color: '#b6f45c', reward: 70, blurb: 'Glows in three colours.' },
  crystalDragon: { name: 'Crystal Dragon', color: '#8ff0ff', reward: 80, blurb: 'Scales of frozen light.' },
  frostQueen: { name: 'Frost Queen', color: '#cfefff', reward: 90, blurb: 'Her breath writes winter.' },
  shadowBeast: { name: 'Shadow Beast', color: '#9d7bff', reward: 100, blurb: 'All teeth, no shadow.' },
  neonPrince: { name: 'Neon Prince', color: '#5fffd0', reward: 110, blurb: 'Never sleeps, never dims.' },
  galaxyWarden: { name: 'Galaxy Warden', color: '#a89aff', reward: 120, blurb: 'Keeps the stars in line.' },
  dreamEater: { name: 'Dream Eater', color: '#e0d0ff', reward: 130, blurb: 'Eats nightmares for breakfast.' },
  spiritKeeper: { name: 'Spirit Guardian', color: '#c6ffd6', reward: 140, blurb: 'Counts every soul that passes.' },
  eternalLord: { name: 'Eternal Hollow Lord', color: '#ffe6a8', reward: 250, blurb: 'The hollow itself, wearing a crown.' },
  skyWarden: { name: 'Sky Warden', color: '#dff6ff', reward: 150, blurb: 'Keeps the islands from drifting apart.' },
  tideQueen: { name: 'Tide Queen', color: '#3fa8e0', reward: 160, blurb: 'Her crown is a reef.' },
  coreTitan: { name: 'Magma Titan', color: '#ff6a3c', reward: 175, blurb: 'A mountain that learned to walk.' },
  templeGuardian: { name: 'Celestial Guardian', color: '#fff0a8', reward: 190, blurb: 'Has never once blinked.' },
  galaxySerpent: { name: 'Galaxy Serpent', color: '#a89aff', reward: 210, blurb: 'Swallows comets whole.' },
  riftKeeper: { name: 'Rift Keeper', color: '#d8c8ff', reward: 230, blurb: 'Guards every wrong turn you could take.' },
  creatorPuffle: { name: 'Creator Puffle', color: '#ffffff', reward: 400, blurb: 'Signed the first star and every one since.' },
  farlandGuardian: { name: 'Farland Guardian', color: '#9a6ae8', reward: 300, blurb: 'Keeper of the alien flora.' },
};

/* bosses fight in phases, with a weakness you can exploit */
const BOSS_ELEMENT = {
  candyKing: 'candy', radioactiveTitan: 'toxic', crystalDragon: 'crystal', frostQueen: 'frost',
  shadowBeast: 'dark', neonPrince: 'electric', galaxyWarden: 'cosmic', dreamEater: 'dream',
  spiritKeeper: 'spirit', eternalLord: 'chaos', skyWarden: 'light', tideQueen: 'water',
  coreTitan: 'lava', templeGuardian: 'celestial', galaxySerpent: 'cosmic', riftKeeper: 'time',
  creatorPuffle: 'chaos',
  farlandGuardian: 'cosmic',
};
const BOSS_PHASES = {
  candyKing: 2, radioactiveTitan: 2, crystalDragon: 3, frostQueen: 3, shadowBeast: 3,
  neonPrince: 3, galaxyWarden: 3, dreamEater: 3, spiritKeeper: 3, eternalLord: 4,
  skyWarden: 3, tideQueen: 3, coreTitan: 3, templeGuardian: 4, galaxySerpent: 4,
  riftKeeper: 4,   creatorPuffle: 5,
  farlandGuardian: 3,
};
for (const [id, b] of Object.entries(BOSSES)) {
  b.id = id;
  b.element = BOSS_ELEMENT[id] || 'chaos';
  b.phases = BOSS_PHASES[id] || 2;
}

/* ── collectibles / currencies ────────────────────────────────── */

export const CURRENCIES = [
  { id: 'coins', name: 'Candy Stars', icon: '★', color: '#ffd34a' },
  { id: 'blossoms', name: 'Gems', icon: '◈', color: '#ff9ecf' },
  { id: 'keys', name: 'Spirit Tokens', icon: '❥', color: '#ffe27a' },
  { id: 'shards', name: 'Hollow Shards', icon: '⟁', color: '#bfa8ff' },
  { id: 'dust', name: 'Rainbow Dust', icon: '✧', color: '#a8fff0' },
  { id: 'crystals', name: 'Cosmic Crystals', icon: '❖', color: '#8ff0ff' },
  { id: 'fragments', name: 'Eternal Fragments', icon: '✷', color: '#ffd6ff' },
];

/* ── special puffles ──────────────────────────────────────────── */

const special = (id, name, typeId, pal, rarity, blurb, extra = {}) => ({
  id: `special.${id}`,
  name,
  rarity,
  special: true,
  type: typeId,
  shiny: '',
  price: 160,
  currency: 'blossoms',
  blurb,
  pal,
  accessory: TYPE_BY_ID[typeId]?.accessory || 'star',
  skill: TYPE_BY_ID[typeId]?.skill || 'Coin Burst',
  ...extra,
});

/** The mascot: the first puffle ever found, and the puffle you start with. */
export const SPRINKLEPUFF = special(
  'sprinklepuff',
  'Sprinklepuff',
  'candy',
  { a: '#fff0fb', b: '#ff9ed8', fluff: '#ffc6ea', belly: '#fffafd', cheek: '#8fd8ff', iris: '#3f9fe0', crystal: '#fff0a8', aura: '#ffd6f6' },
  'mythic',
  'The first Sprite Puffle. Cotton candy fur, a rainbow frosting tuft and sprinkle-covered cheeks.',
  { price: 0, currency: 'coins', rainbow: true, magnetised: true, skill: 'Rainbow Bounce', accessory: 'prime', starter: true }
);

export const SPECIALS = [
  SPRINKLEPUFF,
  special('frogadier', 'Frogadier Puffle', 'nature', { a: '#dfffbf', b: '#3fb03a', fluff: '#8fe06a', belly: '#f4ffe0', cheek: '#ffb03c', iris: '#2f7a2a', crystal: '#c6ff7a', aura: '#8fff9a' }, 'legendary', 'Lily-pad landings only.'),
  special('candyskull', 'Candy Skull Puffle', 'candy', { a: '#fff0f8', b: '#ff8fc2', fluff: '#ffc3dd', belly: '#ffffff', cheek: '#ff4f8f', iris: '#c93f78', crystal: '#ffffff', aura: '#ffb3d9' }, 'epic', 'Sweet to the bone.'),
  special('raddragon', 'Radioactive Dragon Puffle', 'radioactive', { a: '#e6ffb0', b: '#63d21a', fluff: '#b6f45c', belly: '#f6ffe0', cheek: '#ffb03c', iris: '#4f8f1a', crystal: '#c6ff4a', aura: '#b6ff6a' }, 'mythic', 'Breathes neon. Judges you.'),
  special('cottoncandy', 'Cotton Candy Puffle', 'candy', { a: '#ffe6f8', b: '#8fd8ff', fluff: '#ffc6ea', belly: '#ffffff', cheek: '#ff9fd4', iris: '#5b9fd6', crystal: '#ffd6ff', aura: '#c6f0ff' }, 'rare', 'Sticky in the best way.'),
  special('marshmallow', 'Marshmallow Puffle', 'candy', { a: '#ffffff', b: '#ffe6d6', fluff: '#fff2e6', belly: '#ffffff', cheek: '#ffb8c4', iris: '#c98a6a', crystal: '#fff3e0', aura: '#fff2e6' }, 'uncommon', 'Toast the edges. Please.'),
  special('ghost', 'Ghost Puffle', 'spirit', { a: '#f2fff8', b: '#c6e8ff', fluff: '#e0f4ff', belly: '#ffffff', cheek: '#c6d8ff', iris: '#6a8fd6', crystal: '#d8f6ff', aura: '#dff4ff' }, 'epic', 'Boos politely.'),
  special('pumpkin', 'Pumpkin Puffle', 'magma', { a: '#ffd9a8', b: '#ff8a2a', fluff: '#ffb36a', belly: '#fff0d6', cheek: '#ff5f3c', iris: '#8a3a1a', crystal: '#ffd36e', aura: '#ffa34a' }, 'rare', 'Smells of cinnamon and chaos.'),
  special('zombie', 'Zombie Puffle', 'radioactive', { a: '#d8e8b0', b: '#7a9a4a', fluff: '#a8c06a', belly: '#e8f0d0', cheek: '#c68a8a', iris: '#4f6a2a', crystal: '#b6d85c', aura: '#a8c06a' }, 'epic', 'Wants your brains. And a hug.'),
  special('galaxyfox', 'Galaxy Fox Puffle', 'galaxy', { a: '#a89aff', b: '#2a1a5f', fluff: '#8f7ae6', belly: '#3a2470', cheek: '#ff8fd6', iris: '#ffd6ff', crystal: '#ffd6ff', aura: '#a89aff' }, 'legendary', 'Curls around constellations.'),
  special('crystaldeer', 'Crystal Deer Puffle', 'crystal', { a: '#eaf6ff', b: '#8fdcff', fluff: '#c6ecff', belly: '#ffffff', cheek: '#c6b0ff', iris: '#4f8fc4', crystal: '#c6a8ff', aura: '#b6e8ff' }, 'epic', 'Antlers of frozen starlight.'),
  special('starbunny', 'Star Bunny Puffle', 'celestial', { a: '#fffbe0', b: '#ffd15c', fluff: '#ffe9a0', belly: '#ffffff', cheek: '#ff9fd4', iris: '#c98a12', crystal: '#fff3a8', aura: '#ffe066' }, 'legendary', 'Hops between stars.'),
  // New special variants for remaining types
  special('shadowstep', 'Shadow Step Puffle', 'shadow', { a: '#4a3a7a', b: '#1a1030', fluff: '#5a4a8a', belly: '#2a1a4a', cheek: '#ff7fb0', iris: '#ffd6a8', crystal: '#9d7bff', aura: '#6a5ad6' }, 'epic', 'Steps between heartbeats.'),
  special('frostbite', 'Frostbite Puffle', 'frost', { a: '#c0f0ff', b: '#40b0e0', fluff: '#90d8f0', belly: '#ffffff', cheek: '#ffb8e4', iris: '#2f7fc4', crystal: '#a8f0ff', aura: '#c0e8ff' }, 'legendary', 'Leaves snowprints on warm afternoons.'),
  special('magmaborn', 'Magma Born Puffle', 'lava', { a: '#ffe0a0', b: '#ff4a1c', fluff: '#ff8040', belly: '#ffe0c0', cheek: '#ff4f7a', iris: '#a82410', crystal: '#ffd36e', aura: '#ff6a2a' }, 'mythic', 'Lava lamps are its lullabies.'),
  special('thunderclap', 'Thunderclap Puffle', 'lightning', { a: '#fff8c0', b: '#e0c010', fluff: '#ffe040', belly: '#fffdf0', cheek: '#ff7fd0', iris: '#985a08', crystal: '#fff3a8', aura: '#ffe040' }, 'epic', 'Static clings to its fluff.'),
  special('tidewalker', 'Tidewalker Puffle', 'ocean', { a: '#a0e8ff', b: '#1a80c0', fluff: '#60c0e0', belly: '#e0f8ff', cheek: '#ffa8c4', iris: '#105f98', crystal: '#c6f6ff', aura: '#80d8ff' }, 'rare', 'Smells of salt and naps on warm rocks.'),
  special('chronos', 'Chronos Puffle', 'time', { a: '#e0d8f0', b: '#5a4a90', fluff: '#a898d0', belly: '#f0ecff', cheek: '#ffb3d9', iris: '#4a3a7a', crystal: '#e0d6ff', aura: '#b0a0d8' }, 'legendary', 'Always early. Always late.'),
  special('stargazer', 'Stargazer Puffle', 'cosmic', { a: '#9080e0', b: '#1a1a50', fluff: '#7060c0', belly: '#202050', cheek: '#ffb3f0', iris: '#c0b0ff', crystal: '#fff0ff', aura: '#8070d0' }, 'mythic', 'Keeps a tiny galaxy in its belly fluff.'),
  special('slumber', 'Slumber Puffle', 'dream', { a: '#e8d8ff', b: '#9060d0', fluff: '#c8a8f0', belly: '#f8f0ff', cheek: '#ffa8da', iris: '#6a42b9', crystal: '#ffd6ff', aura: '#d0b8ff' }, 'epic', 'Half awake, half made of clouds.'),
  special('neonpulse', 'Neon Pulse Puffle', 'neon', { a: '#c0fff0', b: '#10d0a0', fluff: '#60ffe0', belly: '#e8fffc', cheek: '#ff5fb0', iris: '#108f7c', crystal: '#ff6fd8', aura: '#40ffc0' }, 'rare', 'Buzzes at a frequency only parties understand.'),
  special('circuit', 'Circuit Puffle', 'cyber', { a: '#c0e0ff', b: '#3060b0', fluff: '#80b0e0', belly: '#e8f4ff', cheek: '#ff7fd0', iris: '#204fa0', crystal: '#6ff0ff', aura: '#70a8e0' }, 'epic', 'Runs on bubblegum and bandwidth.'),
  special('runekeeper', 'Runekeeper Puffle', 'ancient', { a: '#ffe0b0', b: '#a06030', fluff: '#d09060', belly: '#fff4e0', cheek: '#ff9a8a', iris: '#6a3a1a', crystal: '#5fe6cf', aura: '#e0b080' }, 'legendary', 'Older than the first gate.'),
  special('monarch', 'Monarch Puffle', 'royal', { a: '#fff0c0', b: '#9040c0', fluff: '#d080e0', belly: '#fff4ff', cheek: '#ff7fbf', iris: '#5a2090', crystal: '#ffd36e', aura: '#c090d8' }, 'mythic', 'Expects a red carpet.'),
  // New Rollos special variants
  special('fintastic', 'Fintastic Puffle', 'shark', { a: '#80c8ff', b: '#1a6fa8', fluff: '#50a0d0', belly: '#d8e8ff', cheek: '#ff8fc4', iris: '#105f98', crystal: '#8ff0ff', aura: '#40a0d8' }, 'epic', 'Small but fierce.'),
  special('skydive', 'Skydive Puffle', 'pigeon', { a: '#b0a8a0', b: '#5a5048', fluff: '#908880', belly: '#d8d4d0', cheek: '#ff9fc4', iris: '#3a3028', crystal: '#c8c0b8', aura: '#a09890' }, 'rare', 'Coos at the moon.'),
  special('goodboy', 'Good Boy Puffle', 'dog', { a: '#c09060', b: '#6a4020', fluff: '#a07040', belly: '#e0d0c0', cheek: '#ff8fc4', iris: '#4a2810', crystal: '#ffd36e', aura: '#b08050' }, 'legendary', 'Loyal to the bone.'),
  special('rainbowdash', 'Glitter Dreaming', 'unicorn', { a: '#ffb0d8', b: '#c060e0', fluff: '#e090f0', belly: '#fff0fa', cheek: '#ff9fd4', iris: '#7a3fc4', crystal: '#ffd6ff', aura: '#d880e8' }, 'mythic', 'Half awake, half made of rainbows.'),
  special('boneday', 'Bone Day Puffle', 'skull', { a: '#f0e0f0', b: '#d060a0', fluff: '#e090c0', belly: '#ffffff', cheek: '#ff4f8f', iris: '#b93f68', crystal: '#ffffff', aura: '#e8a0c8' }, 'epic', 'Sweet to the bone.'),
  special('electricalpigeon', 'Electrical Pigeon', 'pigeon', { a: '#fff8a8', b: '#e0c010', fluff: '#ffe860', belly: '#fffdf0', cheek: '#ff7fd0', iris: '#8a6a08', crystal: '#fff3a8', aura: '#ffe040' }, 'epic', 'Static in every feather.'),
  special('plasma', 'Plasma Variant', 'neon', { a: '#ff9ae8', b: '#a02fd0', fluff: '#e070ff', belly: '#ffe8ff', cheek: '#5fffe0', iris: '#7a1fa8', crystal: '#ffd6ff', aura: '#d060ff' }, 'mythic', 'Crackles with borrowed starlight.'),
  special('snowglobe', 'Snow Globe Melton', 'frost', { a: '#eaffff', b: '#8fd8f0', fluff: '#c6f0ff', belly: '#ffffff', cheek: '#ffb3d9', iris: '#3f8fc4', crystal: '#d8f6ff', aura: '#b0ecff' }, 'legendary', 'Shake gently for snowfall.'),
  special('radioactivechicken', 'Radioactive Chicken', 'pigeon', { a: '#e6ffb0', b: '#63d21a', fluff: '#b6f45c', belly: '#f6ffe0', cheek: '#ffb03c', iris: '#4f8f1a', crystal: '#c6ff4a', aura: '#b6ff6a' }, 'mythic', 'Clucks in three colours.'),
  special('neonskull', 'Neon Sugar Skull', 'skull', { a: '#ffe0f8', b: '#ff3fa0', fluff: '#ff90d0', belly: '#ffffff', cheek: '#5fffe0', iris: '#c01f78', crystal: '#5fffe0', aura: '#ff70c8' }, 'legendary', 'Lights up the whole ofrenda.'),
];

/* ── procedural puffle generation ─────────────────────────────── */

const hashString = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const RARITY_PREFIX = {
  common: '', uncommon: '', rare: '', epic: '', legendary: 'Grand',
  mythic: 'Mythic', ancient: 'Ancient', divine: 'Divine', cosmic: 'Cosmic',
  celestial: 'Celestial', transcendent: 'Transcendent', hollowborn: 'Hollowborn',
  eternal: 'Eternal', creator: 'Prime',
};

/** Every type × rarity × shiny is a distinct puffle. */
export function puffleId(typeId, rarity, shiny = '') {
  return shiny ? `${typeId}.${rarity}.${shiny}` : `${typeId}.${rarity}`;
}

const cache = new Map();

export function getPuffle(id) {
  if (String(id).startsWith('cosmos.')) return cosmosBloodline(Number(String(id).split('.')[1]));
  if (cache.has(id)) return cache.get(id);
  const special = SPECIALS.find((s) => s.id === id);
  if (special) {
    const built = finish(special.pal, {
      id: special.id,
      name: special.name,
      rarity: special.rarity,
      type: special.type,
      shiny: '',
      skill: special.skill,
      accessory: special.accessory,
      blurb: special.blurb,
      price: special.price,
      currency: special.currency,
      rainbow: !!special.rainbow,
      magnetised: !!special.magnetised,
      starter: !!special.starter,
      element: elementOfType(special.type),
    });
    cache.set(id, built);
    return built;
  }

  const [typeId, rarityKeyRaw, shinyRaw] = id.split('.');
  const type = TYPE_BY_ID[typeId] || TYPES[0];
  const rarityKey = RARITIES[rarityKeyRaw] ? rarityKeyRaw : 'common';
  const rarity = RARITIES[rarityKey];
  const shiny = shinyRaw ? SHINY_BY_ID[shinyRaw] : null;
  const seed = hashString(id);

  const pal = { ...type.pal };
  // each rarity nudges the palette so the tiers read at a glance
  const tierShift = rarity.tier * 0.006;
  pal.a = hslHex(pal.a, 0, Math.min(0.2, tierShift * 3), Math.min(0.12, 0));
  pal.b = hslHex(pal.b, 0, Math.min(0.3, tierShift * 5), -Math.min(0.1, tierShift * 2));
  if (shiny?.tint) {
    const t = shiny.tint;
    pal.a = hslHex(pal.a, t.h || 0, t.s * 0.6, t.l * 0.5);
    pal.b = hslHex(pal.b, t.h || 0, t.s, t.l);
    pal.fluff = hslHex(pal.fluff, t.h || 0, t.s, t.l * 0.7);
  }

  const prefix = RARITY_PREFIX[rarityKey];
  const name = `${shiny ? shiny.name.replace(' Shiny', '') + ' ' : ''}${prefix ? prefix + ' ' : ''}${type.name}`;

  const built = finish(pal, {
    id,
    name,
    rarity: rarityKey,
    type: type.id,
    element: elementOfType(type.id),
    shiny: shiny?.id || '',
    skill: type.skill,
    accessory: type.accessory,
    blurb: shiny ? shiny.blurb : type.blurb,
    price: Math.round((30 + rarity.tier * 45) * rarity.mul * (shiny ? shiny.mul : 1)),
    currency: rarity.tier >= 4 ? 'blossoms' : 'coins',
    rainbow: !!shiny?.rainbow || (seed % 977 === 0 && rarity.tier > 9),
  });
  cache.set(id, built);
  return built;
}

function finish(pal, meta) {
  return {
    ...meta,
    body: [vivid(pal.a), vivid(pal.b)],
    fluff: vivid(pal.fluff, { sat: 0.1, dark: 0.05 }),
    belly: pal.belly,
    cheek: pal.cheek,
    iris: pal.iris,
    crystal: pal.crystal,
    aura: pal.aura,
    stats: {
      speed: 1 + RARITIES[meta.rarity].mul * 0.02,
      luck: 1 + RARITIES[meta.rarity].tier * 0.03,
      charm: 1 + RARITIES[meta.rarity].tier * 0.05,
    },
  };
}

/** The full collection: 15 types × 14 rarities, plus the shiny forms and specials. */
export const SPECIES = (() => {
  const list = [];
  for (const t of TYPES) {
    for (const r of RARITY_KEYS) list.push(getPuffle(puffleId(t.id, r)));
  }
  for (const s of SHINIES) list.push(getPuffle(puffleId('celestial', 'creator', s.id)));
  list.push(...SPECIALS.map((s) => getPuffle(s.id)));
  return list;
})();

export const getSpecies = (id) => (id ? getPuffle(id) : SPECIES[0]);

/** Weighted wild roll: realms bias the type, luck biases the rarity. */
export function rollWild(realmIndex = 0, rng = Math.random, luck = 1) {
  const realm = BIOMES[realmIndex % BIOMES.length];
  const native = TYPES.filter((t) => realm?.id && t.id.includes(realm.id.slice(0, 3)));
  const type = native.length && rng() < 0.55 ? native[(rng() * native.length) | 0] : TYPES[(rng() * TYPES.length) | 0];
  const total = RARITY_KEYS.reduce((n, k) => n + RARITIES[k].weight, 0);
  let roll = rng() * total / luck;
  let rarity = 'common';
  for (const k of RARITY_KEYS) {
    if (roll < RARITIES[k].weight) {
      rarity = k;
      break;
    }
    roll -= RARITIES[k].weight;
  }
  const shiny = rng() < 0.02 * luck ? SHINIES[(rng() * SHINIES.length) | 0].id : '';
  return getPuffle(puffleId(type.id, rarity, shiny));
}
