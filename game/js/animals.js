// animals.js — neutral wildlife: Babi Abu (huntable for raw meat) and
// Ash Crane birds (fly off when approached, alive in the dusk sky).
import { WORLD_W, WORLD_H, clamp, dist, makeRng } from './config.js';

export function createAnimals(seed) {
  const rng = makeRng(seed + 999);
  const pigs = [];
  for (let i = 0; i < 7; i++) {
    pigs.push({ x: 300 + rng() * (WORLD_W - 600), y: 300 + rng() * (WORLD_H - 600), hp: 2, dir: rng() > 0.5 ? 1 : -1, wanderT: rng() * 3, fleeT: 0, vx: 0, vy: 0, graze: rng() * 6 });
  }
  const birds = [];
  for (let i = 0; i < 6; i++) {
    birds.push({ x: 200 + rng() * (WORLD_W - 400), y: 120 + rng() * 500, vx: 30 + rng() * 40, vy: 0, flap: rng() * 6.28, scared: 0 });
  }
  return { pigs, birds };
}

export function updateAnimals(G, dt) {
  const p = G.player;
  for (const pig of G.pigs) {
    if (pig.hp <= 0) continue;
    pig.fleeT = Math.max(0, pig.fleeT - dt);
    pig.wanderT -= dt;
    const d = dist(pig.x, pig.y, p.x, p.y);
    if (pig.fleeT > 0 || d < 90) {
      // Flee from the player.
      const a = Math.atan2(pig.y - p.y, pig.x - p.x);
      pig.vx = Math.cos(a) * 120; pig.vy = Math.sin(a) * 120;
      pig.dir = pig.vx >= 0 ? 1 : -1;
    } else if (pig.wanderT <= 0) {
      pig.wanderT = 2 + Math.random() * 3;
      const a = Math.random() * Math.PI * 2;
      pig.vx = Math.cos(a) * 26; pig.vy = Math.sin(a) * 26;
      pig.dir = pig.vx >= 0 ? 1 : -1;
    } else {
      pig.vx *= 0.98; pig.vy *= 0.98;
    }
    pig.x = clamp(pig.x + pig.vx * dt, 50, WORLD_W - 50);
    pig.y = clamp(pig.y + pig.vy * dt, 50, WORLD_H - 50);
    pig.graze += dt;
  }
  // Dead pigs respawn elsewhere after a while so the marsh never empties.
  const alive = G.pigs.filter((pg) => pg.hp > 0).length;
  if (alive < 4 && Math.random() < dt * 0.05) {
    const dead = G.pigs.find((pg) => pg.hp <= 0);
    if (dead) { dead.hp = 2; dead.x = p.x + (Math.random() > 0.5 ? 500 : -500); dead.y = p.y + (Math.random() - 0.5) * 600; dead.x = clamp(dead.x, 60, WORLD_W - 60); dead.y = clamp(dead.y, 60, WORLD_H - 60); }
  }
  for (const b of G.birds) {
    b.flap += dt * 9;
    b.scared = Math.max(0, b.scared - dt);
    const d = dist(b.x, b.y, p.x, p.y);
    if (d < 160 && b.scared <= 0) { b.scared = 1.2; b.vy = -70; b.vx = (b.x < p.x ? -1 : 1) * 140; }
    b.x += b.vx * dt;
    b.y += (b.vy + Math.sin(b.flap * 0.5) * 8) * dt;
    b.vy *= 0.98;
    if (b.x < -60) { b.x = WORLD_W + 40; b.y = 100 + Math.random() * 400; }
    if (b.x > WORLD_W + 60) { b.x = -40; b.y = 100 + Math.random() * 400; }
    if (b.y < 40) b.y = 40;
    if (b.y > 700) b.y = 700;
  }
}
