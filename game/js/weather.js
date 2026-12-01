// weather.js — drifting ash rain all day, and a thick fog layer at dawn.
// Both are particle layers drawn over the world, never over the HUD.
import { VIEW_W, VIEW_H, makeRng } from './config.js';

export function createWeather(seed) {
  const rng = makeRng(seed + 4242);
  const ash = [];
  for (let i = 0; i < 90; i++) ash.push({ x: rng() * VIEW_W, y: rng() * VIEW_H, s: 1 + rng() * 2.2, v: 24 + rng() * 40, drift: (rng() - 0.5) * 18 });
  return { ash, fogT: 0 };
}

export function updateWeather(G, dt) {
  const w = G.weather;
  const phase = (G.time % 90);
  // Fog thickens at dawn (88..90 and 0..4).
  const inDawn = phase >= 88 || phase < 5;
  w.fogT += ((inDawn ? 1 : 0) - w.fogT) * dt * 0.8;
  for (const a of w.ash) {
    a.y += a.v * dt;
    a.x += a.drift * dt + Math.sin(G.time * 0.7 + a.s) * 6 * dt;
    if (a.y > VIEW_H + 4) { a.y = -4; a.x = Math.random() * VIEW_W; }
    if (a.x < -4) a.x = VIEW_W + 4;
    if (a.x > VIEW_W + 4) a.x = -4;
  }
}
