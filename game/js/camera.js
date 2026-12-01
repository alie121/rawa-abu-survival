// camera.js — follow camera that leans toward the nearest threat, so the
// player sees danger a beat before it arrives.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, clamp, dist } from './config.js';

export function createCamera(x, y) { return { x: x - VIEW_W / 2, y: y - VIEW_H / 2, shake: 0 }; }

export function updateCamera(G, dt) {
  const p = G.player;
  const cam = G.camera;
  let tx = p.x - VIEW_W / 2, ty = p.y - VIEW_H / 2;
  // Lean toward the nearest shadow so danger enters the frame early.
  let best = null, bd = 560;
  for (const s of G.shadows) {
    const d = dist(p.x, p.y, s.x, s.y);
    if (d < bd) { bd = d; best = s; }
  }
  if (best) {
    tx += (best.x - p.x) * 0.22;
    ty += (best.y - p.y) * 0.22;
  }
  tx += p.dir * 26; // slight look-ahead in the facing direction
  const k = 1 - Math.pow(0.001, dt);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  cam.x = clamp(cam.x, 0, WORLD_W - VIEW_W);
  cam.y = clamp(cam.y, 0, WORLD_H - VIEW_H);
  G.shake = Math.max(0, (G.shake || 0) - dt * 22);
}
