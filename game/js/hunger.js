// hunger.js — hunger drains constantly; at zero, health starts to erode.
// Eating raw berries helps a little, roasted food a lot.
import { HUNGER_DRAIN, STARVE_DPS } from './config.js';

export function updateHunger(G, dt) {
  const p = G.player;
  if (G.dead) return;
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN * dt);
  if (p.hunger <= 0) {
    p.hp = Math.max(0, p.hp - STARVE_DPS * dt);
    if (Math.random() < dt * 0.5) G.fx.popup(G, p.x, p.y - 44, 'KELAPARAN!', '#ff8a7a');
  }
  if (p.hp <= 0 && !G.dead) die(G);
}

export function die(G) {
  G.dead = true;
  G.deathT = 0;
  G.deathStats = {
    day: Math.floor(G.time / 90) + 1,
    time: Math.round(G.time),
    gathered: G.stats.gathered,
    crafted: G.stats.crafted,
    shadowsDriven: G.stats.driven,
    pigsHunted: G.stats.pigs,
  };
  G.audio.death();
}

export function healNearFire(G, dt) {
  // Standing by a campfire at night slowly steadies you.
  const p = G.player;
  for (const b of G.buildings) {
    if (b.kind === 'campfire' || b.kind === 'furnace') {
      const d = Math.hypot(p.x - b.x, p.y - b.y);
      if (d < 120 && p.hunger > 0) p.hp = Math.min(100, p.hp + 1.2 * dt);
    }
  }
}
