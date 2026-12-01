// fear.js — the night fear meter: it climbs when shadows are near and it
// is dark, and falls back near firelight. High fear reddens the vignette.
import { clamp, dist } from './config.js';
import { lightLevel } from './daynight.js';

export function updateFear(G, dt) {
  const p = G.player;
  const dark = 1 - lightLevel(G.time);
  let near = 0;
  for (const s of G.shadows) {
    const d = dist(p.x, p.y, s.x, s.y);
    if (d < 320) near = Math.max(near, 1 - d / 320);
  }
  if (dark > 0.4 && near > 0) {
    G.fear = clamp(G.fear + (30 + 70 * near) * dark * dt, 0, 100);
  } else if (nearFireLight(G)) {
    G.fear = clamp(G.fear - 26 * dt, 0, 100);
  } else {
    G.fear = clamp(G.fear - 8 * dt, 0, 100);
  }
  if (G.fear > 75 && Math.random() < dt * 0.4) G.audio.heartbeat();
}

function nearFireLight(G) {
  const p = G.player;
  for (const b of G.buildings) {
    if ((b.kind === 'campfire' || b.kind === 'furnace' || b.kind === 'beacon') && dist(p.x, p.y, b.x, b.y) < 200) return true;
  }
  return p.torch > 0;
}

export function fearLabel(f) {
  if (f < 25) return 'Tenang';
  if (f < 55) return 'Waspada';
  if (f < 80) return 'TAKUT';
  return 'PANIK!';
}
