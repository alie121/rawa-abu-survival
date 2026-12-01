// camera.js — follow camera that leans toward the nearest threat, so the
// player sees danger a beat before it arrives. The camera lives in
// projected space (see projection.js): its centre is a projected point and
// the render transform zooms around it.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, clamp, dist } from './config.js';
import { project, ZOOM, WORLD_PW, WORLD_PH } from './projection.js';

export function createCamera(x, y) {
  const p = project(x, y);
  return { cx: p.x, cy: p.y, shake: 0 };
}

export function updateCamera(G, dt) {
  const p = G.player;
  const cam = G.camera;
  const pp = project(p.x, p.y);
  let tx = pp.x, ty = pp.y;
  // Lean toward the nearest shadow so danger enters the frame early.
  let best = null, bd = 560;
  for (const s of G.shadows) {
    const d = dist(p.x, p.y, s.x, s.y);
    if (d < bd) { bd = d; best = s; }
  }
  if (best) {
    const bp = project(best.x, best.y);
    tx += (bp.x - pp.x) * 0.22;
    ty += (bp.y - pp.y) * 0.22;
  }
  tx += p.dir * 26; // slight look-ahead in the facing direction
  const k = 1 - Math.pow(0.001, dt);
  cam.cx += (tx - cam.cx) * k;
  cam.cy += (ty - cam.cy) * k;
  // Keep the view inside the projected world.
  const hx = VIEW_W / ZOOM / 2, hy = VIEW_H / ZOOM / 2;
  cam.cx = clamp(cam.cx, Math.min(hx, WORLD_PW / 2), Math.max(WORLD_PW - hx, WORLD_PW / 2));
  cam.cy = clamp(cam.cy, Math.min(hy, WORLD_PH / 2), Math.max(WORLD_PH - hy, WORLD_PH / 2));
  G.shake = Math.max(0, (G.shake || 0) - dt * 22);
}
