// shadow-creatures.js — the Bayangan: liquid dark that only moves in the
// dark, hunts the player at night, fears fire, and can be driven off with
// a spear but never killed outright. A shadow that reaches the firelight
// does not run away and vanish: it stalks the edge of the light, circling
// the fire all night, so a besieged campfire stays tense until dawn.
import { clamp, dist, makeRng } from './config.js';
import { NIGHT_START, DUSK_START } from './config.js';

export function createShadows() { return []; }

function fireDistance(G, x, y) {
  let d = 1e9;
  for (const b of G.buildings) {
    if (b.kind === 'campfire' || b.kind === 'furnace' || b.kind === 'beacon') {
      d = Math.min(d, dist(x, y, b.x, b.y));
    }
  }
  if (G.player.torch > 0) d = Math.min(d, dist(x, y, G.player.x, G.player.y));
  return d;
}

function nearestFire(G, x, y) {
  let best = null, bd = 1e9;
  for (const b of G.buildings) {
    if (b.kind === 'campfire' || b.kind === 'furnace' || b.kind === 'beacon') {
      const d = dist(x, y, b.x, b.y);
      if (d < bd) { bd = d; best = { x: b.x, y: b.y, d }; }
    }
  }
  if (G.player.torch > 0) {
    const d = dist(x, y, G.player.x, G.player.y);
    if (d < bd) { bd = d; best = { x: G.player.x, y: G.player.y, d }; }
  }
  return best;
}

export function spawnShadows(G) {
  // Spawn at dusk, more each night, at the edge of the dark away from fire.
  const t = G.time % 90;
  const want = Math.min(2 + Math.floor(G.time / 90), 6);
  if (t < DUSK_START || G.shadows.length >= want) return;
  if (G.shadowSpawnT > 0) return;
  G.shadowSpawnT = 4;
  const rng = makeRng(G.seed + G.shadows.length * 77 + Math.floor(G.time));
  const a = rng() * Math.PI * 2;
  const r = 420 + rng() * 260;
  const x = G.player.x + Math.cos(a) * r;
  const y = G.player.y + Math.sin(a) * r * 0.6;
  if (x < 80 || x > 3120 || y < 80 || y > 2320) return;
  if (fireDistance(G, x, y) < 200) return;
  G.shadows.push({ x, y, hp: 3, state: 'hunt', repelT: 0, fleeT: 0, wob: rng() * 6.28, speed: 62 + Math.min(28, G.time / 90 * 4), size: 0.85 + rng() * 0.4, telegraphT: 0, lungeT: 0, smoked: false });
  G.audio.shadowNear();
}

export function updateShadows(G, dt) {
  const p = G.player;
  G.shadowSpawnT = Math.max(0, (G.shadowSpawnT || 0) - dt);
  spawnShadows(G);
  const slow = p.relicSlowT > 0 ? 0.45 : 1;
  for (const s of G.shadows) {
    s.repelT = Math.max(0, s.repelT - dt);
    s.fleeT = Math.max(0, s.fleeT - dt);
    s.telegraphT = Math.max(0, (s.telegraphT || 0) - dt);
    s.lungeT = Math.max(0, (s.lungeT || 0) - dt);
    s.wob += dt * 3;
    // Driven off: dissolve into smoke, once per repel.
    if (s.repelT > 0 && !s.smoked) { s.smoked = true; G.fx.burst(G, s.x, s.y, '#5a5a6a', 12); }
    if (s.repelT <= 0) s.smoked = false;
    const dFire = fireDistance(G, s.x, s.y);
    const dPlayer = dist(s.x, s.y, p.x, p.y);
    let vx = 0, vy = 0;
    if (s.repelT > 0 || s.fleeT > 0) {
      // Driven off by spear or spikes: flee away from the player, fast.
      const a = Math.atan2(s.y - p.y, s.x - p.x);
      vx = Math.cos(a); vy = Math.sin(a);
      s.state = 'flee';
    } else if (dFire < 130) {
      // Stalk the edge of the light: orbit the nearest fire at ~150px,
      // visible and menacing all night, but unable to cross the light.
      const fire = nearestFire(G, s.x, s.y);
      const dx = s.x - fire.x, dy = s.y - fire.y;
      const d = Math.hypot(dx, dy) || 1;
      const tx = -dy / d, ty = dx / d;
      const corr = (150 - d) / 150;
      vx = tx * 0.9 + (dx / d) * corr;
      vy = ty * 0.9 + (dy / d) * corr;
      s.state = 'stalk';
    } else if (dPlayer < 700) {
      const a = Math.atan2(p.y - s.y, p.x - s.x);
      if (s.telegraphT > 0) {
        // Telegraph: crouch, body stretches 1.3x for 300ms, then lunge.
        vx = 0; vy = 0;
      } else if (s.lungeT > 0) {
        vx = Math.cos(a); vy = Math.sin(a);
      } else {
        vx = Math.cos(a); vy = Math.sin(a);
        if (dPlayer < 120) s.telegraphT = 0.3;
      }
      s.state = 'hunt';
      // Touch damage + fear spike.
      if (dPlayer < 34) {
        p.hp = Math.max(0, p.hp - 9 * dt);
        p.hurtT = 0.3;
        G.fear = clamp(G.fear + 40 * dt, 0, 100);
        if (Math.random() < dt * 2) G.audio.shadowNear();
      }
    } else {
      s.state = 'drift';
      vx = Math.cos(s.wob * 0.4); vy = Math.sin(s.wob * 0.3);
    }
    const sp = s.speed * slow * (s.state === 'flee' ? 1.5 : s.state === 'stalk' ? 0.85 : s.telegraphT > 0 ? 0 : s.lungeT > 0 ? 1.9 : 1);
    s.x = clamp(s.x + vx * sp * dt + Math.sin(s.wob) * 12 * dt, 40, 3160);
    s.y = clamp(s.y + vy * sp * dt + Math.cos(s.wob * 0.7) * 12 * dt, 40, 2360);
    // Dawn burns them away; a repelled shadow that flees far also dissolves.
    const cyc = G.time % 90;
    if (cyc > 88 || cyc < 2) s.gone = true;
    if (dPlayer > 1100 && s.state === 'flee') s.gone = true;
  }
  G.shadows = G.shadows.filter((s) => !s.gone);
  // Spikes hurt shadows that blunder into them.
  for (const s of G.shadows) {
    for (const b of G.buildings) {
      if (b.kind === 'spikes' && dist(s.x, s.y, b.x, b.y) < 30) {
        s.fleeT = 1.5; s.x += (s.x - b.x) * 0.4;
        G.fx.burst(G, s.x, s.y, '#ff9a6a', 6);
      }
      if (b.kind === 'wall' && dist(s.x, s.y, b.x, b.y) < 26) {
        b.hp -= 6 * dt;
        s.x += (s.x - b.x) * 0.2; s.y += (s.y - b.y) * 0.2;
      }
    }
  }
  G.buildings = G.buildings.filter((b) => b.kind !== 'wall' || b.hp > 0);
}
