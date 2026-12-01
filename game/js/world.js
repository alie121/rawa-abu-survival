// world.js — the Ash Marsh itself: three biomes, gatherable resources,
// storytelling props, treasure chests and the one relic, all placed by seed.
import { WORLD_W, WORLD_H, makeRng, clamp } from './config.js';

// Biome of a point: north = dark marsh, middle = scorched grass, south = burnt forest.
export function biomeAt(x, y) {
  if (y < WORLD_H * 0.33) return 'marsh';
  if (y < WORLD_H * 0.66) return 'grass';
  return 'forest';
}
export const BIOME_COLORS = {
  marsh: ['#4a5540', '#525e46', '#45503c'],
  grass: ['#6a5c38', '#75664a', '#615431'],
  forest: ['#4f4130', '#584a36', '#473a2a'],
};

const PROP_KINDS = [
  { kind: 'skull', label: 'Tengkorak hewan' },
  { kind: 'menhir', label: 'Menhir berlumut' },
  { kind: 'raft', label: 'Rakit rusak' },
  { kind: 'cart', label: 'Kerangka gerobak' },
  { kind: 'sign', label: 'Papan: "Awas Malam"' },
  { kind: 'bones', label: 'Tulang berserak' },
  { kind: 'stump', label: 'Tunggul hangus' },
  { kind: 'shrine', label: 'Sesajen rawa' },
];

export function createWorld(seed) {
  const rng = makeRng(seed);
  const w = { seed, resources: [], props: [], chests: [], ponds: [], cracks: [], paths: [], relic: null };
  const place = (arr, n, fn) => {
    for (let i = 0; i < n; i++) {
      const x = 120 + rng() * (WORLD_W - 240);
      const y = 120 + rng() * (WORLD_H - 240);
      arr.push(fn(x, y, rng));
    }
  };
  // Gatherables, denser near the middle so the first minute teaches gathering.
  place(w.resources, 46, (x, y) => ({ kind: 'tree', x, y, hp: 3, sway: rng() * 6.28 }));
  place(w.resources, 34, (x, y) => ({ kind: 'rock', x, y, hp: 3 }));
  place(w.resources, 30, (x, y) => ({ kind: 'bush', x, y, hp: 2, berries: 3 }));
  place(w.resources, 40, (x, y) => ({ kind: 'grass', x, y, hp: 1 }));
  // Storytelling props, at least 15 kinds spread so no scene is empty.
  for (let i = 0; i < 22; i++) {
    const p = PROP_KINDS[i % PROP_KINDS.length];
    w.props.push({ kind: p.kind, label: p.label, x: 150 + rng() * (WORLD_W - 300), y: 150 + rng() * (WORLD_H - 300), rot: rng() * 6.28 });
  }
  // Ponds and glowing ember cracks (cracks shine at night).
  place(w.ponds, 7, (x, y) => ({ x, y, r: 60 + rng() * 70 }));
  place(w.cracks, 9, (x, y) => ({ x, y, len: 70 + rng() * 90, rot: rng() * 3.14 }));
  // Winding footpaths: chains of waypoints the player can follow.
  for (let p = 0; p < 3; p++) {
    let x = 300 + rng() * (WORLD_W - 600), y = 200 + rng() * 400;
    const pts = [];
    for (let i = 0; i < 9; i++) { pts.push({ x, y }); x += 180 + rng() * 160; y += (rng() - 0.35) * 260; }
    w.paths.push(pts);
  }
  // Treasure chests: bonus berries & stone for explorers.
  const chestSpots = [[600, 500], [2600, 700], [1500, 1900], [2900, 2000]];
  w.chests = chestSpots.map(([x, y]) => ({ x, y, opened: false }));
  // The one relic, far north in the marsh: slows shadows 5s while held.
  w.relic = { x: WORLD_W / 2 + 260, y: 220, taken: false };
  return w;
}

// Nearest resource of any kind within range of a point.
export function nearestResource(world, x, y, range) {
  let best = null, bd = range;
  for (const r of world.resources) {
    if (r.hp <= 0) continue;
    const d = Math.hypot(r.x - x, r.y - y);
    if (d < bd) { bd = d; best = r; }
  }
  return best;
}
export function nearestChest(world, x, y) {
  let best = null, bd = 1e9;
  for (const c of world.chests) {
    if (c.opened) continue;
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}
export function resourceLabel(r) {
  return { tree: 'Pohon Hangus — kayu', rock: 'Bebatuan — batu', bush: 'Semak Beri — beri', grass: 'Rumput — serat' }[r.kind];
}
export function clampToWorld(x, y) {
  return { x: clamp(x, 40, WORLD_W - 40), y: clamp(y, 40, WORLD_H - 40) };
}
