// player.js — Aru: movement, sprint stamina, gathering, spear attacks,
// eating, and the inventory every other system reads.
import { PLAYER_SPEED, SPRINT_MULT, STAMINA_MAX, STAMINA_DRAIN, STAMINA_REGEN, HP_MAX, HUNGER_MAX, clamp, dist } from './config.js';
import { nearestResource, resourceLabel, clampToWorld } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y, dir: 1, moving: false, sprinting: false,
    hp: HP_MAX, hunger: 82, stamina: STAMINA_MAX,
    inv: { wood: 2, stone: 1, berry: 0, fiber: 0, rawMeat: 0, meat: 0 },
    spear: 0, torch: 0, hasRelic: false, relicSlowT: 0,
    swingT: 0, swingCd: 0, gatherCd: 0, hurtT: 0, eatT: 0, stepT: 0, footprints: [],
  };
}

export function updatePlayer(G, dt) {
  const p = G.player, k = G.keys;
  let mx = (k.right ? 1 : 0) - (k.left ? 1 : 0);
  let my = (k.down ? 1 : 0) - (k.up ? 1 : 0);
  const len = Math.hypot(mx, my) || 1;
  mx /= len; my /= len;
  p.moving = mx !== 0 || my !== 0;
  p.sprinting = p.moving && k.sprint && p.stamina > 1;
  const sp = PLAYER_SPEED * (p.sprinting ? SPRINT_MULT : 1);
  const nx = p.x + mx * sp * dt, ny = p.y + my * sp * dt;
  if (p.moving) {
    p.dir = mx !== 0 ? Math.sign(mx) : p.dir;
    const c = clampToWorld(nx, ny);
    p.x = c.x; p.y = c.y;
    p.stepT -= dt;
    if (p.stepT <= 0) {
      p.stepT = 0.34; G.audio.step(p.sprinting); leaveFootprint(G);
      // Step dust: a small grey puff at the feet.
      G.fx.particles.push({ x: p.x + (Math.random() - 0.5) * 8, y: p.y + 10, vx: (Math.random() - 0.5) * 12, vy: -10 - Math.random() * 8, life: 0.5, max: 0.5, color: 'rgba(200,190,170,0.45)', size: 3 + Math.random() * 2 });
    }
    if (p.sprinting) p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN * dt);
  }
  if (!p.sprinting) p.stamina = Math.min(STAMINA_MAX, p.stamina + STAMINA_REGEN * dt);
  p.swingT = Math.max(0, p.swingT - dt);
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.gatherCd = Math.max(0, p.gatherCd - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  p.eatT = Math.max(0, p.eatT - dt);
  p.relicSlowT = Math.max(0, p.relicSlowT - dt);
  // Mouse aim: spear swings toward the cursor.
  if (G.mouse.active) p.dir = G.mouse.wx >= p.x ? 1 : -1;
  // Footprints fade.
  for (const f of p.footprints) f.life -= dt;
  p.footprints = p.footprints.filter((f) => f.life > 0);
}

function leaveFootprint(G) {
  const p = G.player;
  p.footprints.push({ x: p.x + (Math.random() - 0.5) * 10, y: p.y + 14, life: 6 });
  if (p.footprints.length > 40) p.footprints.shift();
}

// E: gather the nearest resource, open a chest, or take the relic.
export function gatherAction(G) {
  const p = G.player;
  if (p.gatherCd > 0) return;
  // Relic first.
  if (!G.world.relic.taken && dist(p.x, p.y, G.world.relic.x, G.world.relic.y) < 70) {
    G.world.relic.taken = true; p.hasRelic = true; p.relicSlowT = 5;
    G.fx.popup(G, G.world.relic.x, G.world.relic.y - 30, 'HEART OF THE MARSH!', '#ffcf5e');
    G.audio.pickup(); return;
  }
  for (const c of G.world.chests) {
    if (!c.opened && dist(p.x, p.y, c.x, c.y) < 70) {
      c.opened = true;
      p.inv.berry += 4; p.inv.stone += 3;
      G.fx.popup(G, c.x, c.y - 30, '+4 berries  +3 stone', '#ffd27a');
      G.fx.burst(G, c.x, c.y, '#ffd27a', 14); G.audio.pickup(); return;
    }
  }
  const r = nearestResource(G.world, p.x, p.y, 78);
  if (!r) return;
  p.gatherCd = 0.32;
  p.swingT = 0.28; // visible chop swing (hatchet, or spear if equipped)
  r.hp -= 1;
  G.audio.chop();
  G.fx.burst(G, r.x, r.y - 10, '#c9a86a', 8);
  if (r.hp > 0) { G.fx.popup(G, r.x, r.y - 34, resourceLabel(r).split(' — ')[0], '#e8dcc0'); return; }
  const gain = { tree: ['wood', 3], rock: ['stone', 3], bush: ['berry', 3], grass: ['fiber', 2] }[r.kind];
  p.inv[gain[0]] += gain[1];
  // Cumulative counters feed the First Night quests (quests.js); the
  // starting stash does not count, only what the player actually gathers.
  if (gain[0] === 'wood') G.stats.wood += gain[1];
  if (gain[0] === 'stone') G.stats.stone += gain[1];
  G.fx.popup(G, r.x, r.y - 34, `+${gain[1]} ${gain[0] === 'wood' ? 'wood' : gain[0] === 'stone' ? 'stone' : gain[0] === 'berry' ? 'berries' : 'fiber'}`, '#ffe9a8');
  G.fx.burst(G, r.x, r.y - 10, '#ffe9a8', 12);
  G.audio.pickup();
}

// Space / click: spear swing. Hits shadows and pigs in an arc in front.
export function attackAction(G) {
  const p = G.player;
  if (p.swingCd > 0 || p.spear === 0) {
    if (p.spear === 0) G.fx.popup(G, p.x, p.y - 40, 'Need a spear! (Q → Tools)', '#ff9a7a');
    return;
  }
  p.swingT = 0.28; p.swingCd = 0.45;
  const reach = p.spear === 2 ? 95 : 72;
  const ax = p.x + p.dir * reach * 0.6, ay = p.y;
  G.audio.swing();
  G.fx.slash(G, ax, ay, p.dir);
  let hitAny = false;
  for (const s of G.shadows) {
    if (dist(ax, ay, s.x, s.y) < reach) {
      s.repelT = 1.6; s.fleeT = 2.2;
      s.x += p.dir * 46; s.y += (Math.random() - 0.5) * 30;
      G.fx.popup(G, s.x, s.y - 30, 'Shadow driven off!', '#b9c8ff');
      G.fx.burst(G, s.x, s.y, '#8fa3ff', 16);
      G.audio.hit(); hitAny = true;
    }
  }
  for (const pig of G.pigs) {
    if (pig.hp > 0 && dist(ax, ay, pig.x, pig.y) < reach + 10) {
      pig.hp -= p.spear === 2 ? 2 : 1;
      pig.fleeT = 2.5; pig.x += p.dir * 30;
      G.fx.burst(G, pig.x, pig.y, '#ff8a6a', 12);
      G.audio.hit(); hitAny = true;
      if (pig.hp <= 0) {
        p.inv.rawMeat += 2;
        G.fx.popup(G, pig.x, pig.y - 30, '+2 raw meat', '#ffb08a');
        G.fx.burst(G, pig.x, pig.y, '#ffb08a', 18);
      }
    }
  }
  if (hitAny) G.shake = 5;
}

// Eat: 1 berry raw, 2 roasted berry, 3 cooked meat, 4 raw berry is not food.
export function eatFood(G, kind) {
  const p = G.player;
  const table = {
    berry: { need: 'berry', n: 1, gain: 12, label: 'Raw berries +12' },
    roastberry: { need: 'berry', n: 2, gain: 28, label: 'Roast berries +28' },
    meat: { need: 'meat', n: 1, gain: 45, label: 'Roast meat +45' },
  };
  const t = table[kind];
  if (!t || p.inv[t.need] < t.n) return;
  if (kind === 'roastberry' && !nearFire(G)) { G.fx.popup(G, p.x, p.y - 40, 'Need a campfire nearby', '#ff9a7a'); return; }
  p.inv[t.need] -= t.n;
  p.hunger = clamp(p.hunger + t.gain, 0, HUNGER_MAX);
  p.eatT = 0.5; // hand-to-mouth eat animation
  G.fx.popup(G, p.x, p.y - 40, t.label, '#a8e6a1');
  G.audio.eat();
}

export function nearFire(G) {
  const p = G.player;
  return G.buildings.some((b) => (b.kind === 'campfire' || b.kind === 'furnace' || b.kind === 'beacon') && dist(p.x, p.y, b.x, b.y) < 190);
}
export function lightRadiusAt(G, x, y) {
  let r = G.player.torch > 0 ? 110 : 55;
  for (const b of G.buildings) {
    if (b.kind === 'campfire' && dist(x, y, b.x, b.y) < 170) r = Math.max(r, 170);
    if (b.kind === 'furnace' && dist(x, y, b.x, b.y) < 220) r = Math.max(r, 220);
    if (b.kind === 'beacon' && dist(x, y, b.x, b.y) < 340) r = Math.max(r, 340);
  }
  return r;
}
