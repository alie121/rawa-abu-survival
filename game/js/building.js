// building.js — placing campfires, furnaces, beacons, walls and spikes in
// the world. Fire pushes shadows away and is the night's anchor of light.
import { dist } from './config.js';

export function createBuildings() { return []; }

const BUILD_HP = { campfire: 9999, furnace: 9999, beacon: 9999, wall: 40, spikes: 9999 };

export function placeBuilding(G, kind, x, y) {
  const p = G.player;
  // Keep buildings a little apart and off the player.
  for (const b of G.buildings) if (dist(b.x, b.y, x, y) < 46) return false;
  if (dist(p.x, p.y, x, y) < 50) return false;
  G.buildings.push({ kind, x, y, hp: BUILD_HP[kind] ?? 40, flick: Math.random() * 6 });
  G.audio.build();
  G.fx.burst(G, x, y - 10, '#ffb14d', 18);
  G.fx.popup(G, x, y - 40, kind === 'campfire' ? 'API UNGGUN menyala!' : kind === 'furnace' ? 'TUNGKU menyala!' : kind === 'beacon' ? 'MENARA SUAR menyala!' : kind === 'wall' ? 'Dinding terpasang' : 'Pagar runcing terpasang', '#ffe9a8');
  if (kind === 'campfire') G.goalsDone.add('campfire');
  if (kind === 'wall') G.goalsDone.add('wall');
  return true;
}

export function updateBuildings(G, dt) {
  for (const b of G.buildings) {
    b.flick += dt * 7;
    // Embers drift up from every fire.
    if ((b.kind === 'campfire' || b.kind === 'furnace' || b.kind === 'beacon') && Math.random() < dt * 6) {
      G.fx.ember(G, b.x + (Math.random() - 0.5) * 26, b.y - 8);
    }
  }
}

// Cancel placement with right-click / Esc.
export function cancelPlacement(G) { G.placing = null; }
