// minimap.js — a small map in the top-right corner: player, campfires and
// the nearest shadow, plus an edge arrow pointing at the nearest goal
// (unopened chest, or the closest berry bush).
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, dist } from './config.js';
import { nearestResource, nearestChest } from './world.js';
import { worldToScreen } from './projection.js';

export function minimapRect() { return { x: VIEW_W - 196, y: 126, w: 186, h: 108 }; }

export function nearestGoal(G) {
  const p = G.player;
  const chest = nearestChest(G.world, p.x, p.y);
  if (chest) return { kind: 'chest', x: chest.x, y: chest.y, label: 'TREASURE CHEST' };
  const bush = nearestResource(G.world, p.x, p.y, 1e9);
  if (bush) return { kind: 'bush', x: bush.x, y: bush.y, label: 'BERRY BUSH' };
  return null;
}

// Edge arrow: where on the screen edge to draw the pointer, or null if on screen.
export function edgeArrow(G, cam) {
  const goal = nearestGoal(G);
  if (!goal) return null;
  const s = worldToScreen(G, goal.x, goal.y);
  const sx = s.x, sy = s.y;
  if (sx > 60 && sx < VIEW_W - 60 && sy > 60 && sy < VIEW_H - 60) return null;
  const cx = VIEW_W / 2, cy = VIEW_H / 2;
  const a = Math.atan2(sy - cy, sx - cx);
  const ex = cx + Math.cos(a) * (VIEW_W / 2 - 46);
  const ey = cy + Math.sin(a) * (VIEW_H / 2 - 46);
  return { x: ex, y: ey, angle: a, label: goal.label, dist: Math.round(dist(G.player.x, G.player.y, goal.x, goal.y)) };
}

export function toMinimap(mx, my, wx, wy) {
  const r = minimapRect();
  return { x: r.x + (wx / WORLD_W) * r.w, y: r.y + (wy / WORLD_H) * r.h };
}
