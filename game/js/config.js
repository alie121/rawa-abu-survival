// config.js — every tuning number for Rawa Abu in one place, plus the seeded RNG.
// Day length, hunger rate, costs and recipes are balanced so the first two
// minutes already teach gather -> craft torch -> dusk -> shadows.
export const WORLD_W = 3200;
export const WORLD_H = 2400;
export const VIEW_W = 1280;
export const VIEW_H = 480;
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
export const HUNGER_DRAIN = 100 / 240; // empty in ~4 minutes without food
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
  { id: 'torch', tab: 'alat', name: 'Obor', cost: { wood: 2, fiber: 1 }, desc: 'Cahaya kecil ikut kemana-mana. Bayangan menjaga jarak.' },
  { id: 'spear', tab: 'alat', name: 'Tombak Batu', cost: { wood: 3, stone: 2 }, desc: 'Pukul Bayangan & buru Babi Abu. Jangkauan sedang.' },
  { id: 'spear2', tab: 'alat', name: 'Tombak Barut', cost: { wood: 4, stone: 4, fiber: 2 }, desc: 'Tombak batu yang ditempa bara. Pukulan lebih jauh & keras.' },
  { id: 'campfire', tab: 'bangunan', name: 'Api Unggun', cost: { wood: 6, stone: 3 }, desc: 'Oasis cahaya. Bayangan menjauh. Panggang di sini.' },
  { id: 'furnace', tab: 'bangunan', name: 'Tungku', cost: { stone: 8, wood: 4 }, desc: 'Memasak 2x cepat. Cahaya lebih besar dari api unggun.' },
  { id: 'beacon', tab: 'bangunan', name: 'Menara Suar', cost: { wood: 10, stone: 8 }, desc: 'Radius cahaya 2x. Mercusuar malam di rawa.' },
  { id: 'wall', tab: 'bangunan', name: 'Dinding Kayu', cost: { wood: 5 }, desc: 'Halangi Bayangan & Babi Abu. Bisa dipukul hancur.' },
  { id: 'spikes', tab: 'bangunan', name: 'Pagar Runcing', cost: { wood: 4, stone: 2 }, desc: 'Melukai yang menabraknya. Pasang di jalur Bayangan.' },
  { id: 'roastberry', tab: 'makanan', name: 'Beri Panggang', cost: { berry: 2 }, desc: 'Butuh api di dekatmu. Kenyang 2x lipat dari beri mentah.' },
  { id: 'roastmeat', tab: 'makanan', name: 'Daging Panggang', cost: { rawMeat: 1 }, desc: 'Butuh api di dekatmu. Makanan terbaik di rawa.' },
  { id: 'eatberry', tab: 'makanan', name: 'Makan Beri Mentah', cost: { berry: 1 }, desc: 'Sedikit kenyang, langsung dimakan di tempat.' },
  { id: 'eatmeat', tab: 'makanan', name: 'Makan Daging Panggang', cost: { meat: 1 }, desc: 'Kenyang besar. Simpan untuk malam yang panjang.' },
];
export const TABS = [
  { id: 'alat', name: 'ALAT' },
  { id: 'bangunan', name: 'BANGUNAN' },
  { id: 'makanan', name: 'MAKANAN' },
];
export const TIPS = [
  'Beri panggang mengenyangkan 2x lipat',
  'Bayangan takut api — tetap dekat cahaya',
  'Tombak barut memukul lebih jauh',
  'Babi Abu = daging. Panggang di api unggun',
  'Jantung Rawa memperlambat Bayangan 5 detik',
  'Pagar runcing melukai Bayangan yang menabrak',
  'Stamina habis = tidak bisa lari. Istirahat sejenak',
  'Peti kayu di rawa berisi beri & batu bonus',
];
export const DAY_GOALS = [
  'Malam 1: buat API UNGGUN sebelum senja',
  'Malam 2: buat DINDING KAYU di sekeliling api',
  'Malam 3: pertahankan HP di atas 50',
  'Malam 4: rebut JANTUNG RAWA di ujung utara',
  'Malam 5: bangun MENARA SUAR — kuasai malam',
];
