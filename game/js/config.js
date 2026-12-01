// config.js — every tuning number for Rawa Abu in one place, plus the seeded RNG.
// Day length, hunger rate, costs and recipes are balanced so the first two
// minutes already teach gather -> craft torch -> dusk -> shadows.
export const WORLD_W = 3200;
export const WORLD_H = 2400;
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const DAY_LEN = 90;            // seconds per full day/night cycle
export const DAY_END = 55;            // 0..55 day, 55..70 dusk, 70..88 night, 88..90 dawn
export const DUSK_START = 55;
export const NIGHT_START = 70;
export const DAWN_START = 88;
export const PLAYER_SPEED = 165;
export const SPRINT_MULT = 1.55;
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 26;      // per second while sprinting
export const STAMINA_REGEN = 16;
export const HUNGER_MAX = 100;
export const HUNGER_DRAIN = 100 / 300; // empty in ~5 minutes without food
export const HP_MAX = 100;
export const STARVE_DPS = 2.5;
export const SHADOW_TOUCH_DPS = 9;
export const CAMPFIRE_RADIUS = 170;
export const BEACON_RADIUS = 340;
export const TORCH_RADIUS = 110;

// mulberry32 — small deterministic RNG so staged screenshots repeat exactly.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
export function lerp(a, b, t) { return a + (b - a) * t; }

// Crafting recipes: id, tab, name, cost, what it does. Costs are really spent.
export const RECIPES = [
  { id: 'torch', tab: 'alat', name: 'Torch', cost: { wood: 2, fiber: 1 }, desc: 'A small light that follows you. Shadows keep their distance.' },
  { id: 'spear', tab: 'alat', name: 'Stone Spear', cost: { wood: 2, stone: 1 }, desc: 'Strike Shadows & hunt Ash Boars. Medium reach.' },
  { id: 'spear2', tab: 'alat', name: 'Ember Spear', cost: { wood: 4, stone: 4, fiber: 2 }, desc: 'Stone spear tempered in embers. Longer, harder hits.' },
  { id: 'campfire', tab: 'bangunan', name: 'Campfire', cost: { wood: 5, stone: 2 }, desc: 'An oasis of light. Shadows stay away. Roast food here.' },
  { id: 'furnace', tab: 'bangunan', name: 'Furnace', cost: { stone: 8, wood: 4 }, desc: 'Cooks 2x faster. Bigger light than a campfire.' },
  { id: 'beacon', tab: 'bangunan', name: 'Beacon Tower', cost: { wood: 10, stone: 8 }, desc: '2x light radius. A night lighthouse in the marsh.' },
  { id: 'wall', tab: 'bangunan', name: 'Wooden Wall', cost: { wood: 5 }, desc: 'Blocks Shadows & Ash Boars. Can be smashed down.' },
  { id: 'spikes', tab: 'bangunan', name: 'Spike Fence', cost: { wood: 4, stone: 2 }, desc: 'Hurts whatever runs into it. Place it on a Shadow path.' },
  { id: 'roastberry', tab: 'makanan', name: 'Roast Berries', cost: { berry: 2 }, desc: 'Needs fire nearby. Twice as filling as raw berries.' },
  { id: 'roastmeat', tab: 'makanan', name: 'Roast Meat', cost: { rawMeat: 1 }, desc: 'Needs fire nearby. The best food in the marsh.' },
  { id: 'eatberry', tab: 'makanan', name: 'Eat Raw Berries', cost: { berry: 1 }, desc: 'A little filling, eaten on the spot.' },
  { id: 'eatmeat', tab: 'makanan', name: 'Eat Roast Meat', cost: { meat: 1 }, desc: 'Very filling. Save it for a long night.' },
];
export const TABS = [
  { id: 'alat', name: 'TOOLS' },
  { id: 'bangunan', name: 'BUILDINGS' },
  { id: 'makanan', name: 'FOOD' },
];
export const TIPS = [
  'Roast berries are twice as filling',
  'Shadows fear fire — stay near the light',
  'The ember spear hits farther',
  'Ash Boar = meat. Roast it at the campfire',
  'The Heart of the Marsh slows Shadows for 5 seconds',
  'Spike fences hurt Shadows that run into them',
  'Empty stamina = no sprinting. Rest a moment',
  'Wooden chests in the marsh hold bonus berries & stone',
];
export const DAY_GOALS = [
  'Night 1: build a CAMPFIRE before dusk',
  'Night 2: build a WOODEN WALL around the fire',
  'Night 3: keep your HP above 50',
  'Night 4: claim the HEART OF THE MARSH at the far north',
  'Night 5: build a BEACON TOWER — own the night',
];
