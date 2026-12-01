// shots.js — deterministic staged scenes for the four screenshots.
// ?shot=cover|night|craft|combat&seed=1 sets time of day, inventory,
// buildings, creatures and camera so each shot is dense and readable.
// Real gameplay runs underneath: nothing here is a fake overlay.
import { createPlayer } from './player.js';
import { createWorld } from './world.js';
import { createAnimals } from './animals.js';

export function stageShot(G, name) {
  const p = G.player;
  const cx = 1600, cy = 1200;
  // Common dense setup: a stocked survivor near fire, resources all around.
  p.inv = { wood: 14, stone: 9, berry: 6, fiber: 7, rawMeat: 2, meat: 2 };
  p.spear = 2; p.torch = 1;
  p.hp = 82; p.hunger = 74; p.stamina = 68;
  // Extra resources + props clustered near the player so no shot looks empty.
  const kinds = ['tree', 'bush', 'rock', 'grass', 'tree', 'bush', 'rock', 'grass', 'tree', 'bush', 'tree', 'grass', 'rock', 'bush'];
  kinds.forEach((kind, i) => {
    const a = (i / kinds.length) * Math.PI * 2;
    const r = 180 + (i % 4) * 70;
    G.world.resources.push({ kind, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.6, hp: 3, sway: i, berries: 3 });
  });
  G.world.props.push(
    { kind: 'sign', label: 'Papan: "Awas Malam"', x: cx - 260, y: cy + 150, rot: 0 },
    { kind: 'skull', label: 'Tengkorak hewan', x: cx + 330, y: cy + 150, rot: 0 },
    { kind: 'menhir', label: 'Menhir berlumut', x: cx - 380, y: cy - 120, rot: 0 },
  );
  G.buildings = [
    { kind: 'campfire', x: cx + 120, y: cy + 40, hp: 9999, flick: 0 },
    { kind: 'wall', x: cx - 60, y: cy - 60, hp: 40, flick: 0 },
    { kind: 'wall', x: cx + 40, y: cy - 60, hp: 40, flick: 0 },
    { kind: 'spikes', x: cx + 190, y: cy - 40, hp: 9999, flick: 0 },
  ];
  G.shadows = [];
  G.fear = 20;
  if (name === 'cover') {
    G.time = 50; // golden late afternoon
    p.x = cx; p.y = cy;
    G.pigs = [
      { x: cx + 300, y: cy - 90, hp: 2, dir: 1, wanderT: 2, fleeT: 0, vx: 0, vy: 0, graze: 1 },
      { x: cx - 320, y: cy + 120, hp: 2, dir: -1, wanderT: 2, fleeT: 0, vx: 0, vy: 0, graze: 2 },
    ];
    G.birds = [
      { x: cx - 200, y: cy - 90, vx: 40, vy: 0, flap: 1, scared: 0 },
      { x: cx + 100, y: cy - 120, vx: 40, vy: 0, flap: 3, scared: 0 },
      { x: cx + 320, y: cy - 70, vx: 40, vy: 0, flap: 5, scared: 0 },
    ];
    G.shadows = [{ x: cx + 430, y: cy - 30, hp: 3, state: 'hunt', repelT: 0, fleeT: 0, wob: 1, speed: 60 }];
    G.fear = 34;
    G.sceneTag = 'SENJA KEEMASAN — API UNGGUN MENYALA, BAYANGAN MENDEKAT';
  } else if (name === 'night') {
    G.time = 78; // deep night
    p.x = cx; p.y = cy;
    p.hp = 64; p.hunger = 52; p.stamina = 40;
    G.shadows = [
      { x: cx + 380, y: cy - 60, hp: 3, state: 'hunt', repelT: 0, fleeT: 0, wob: 1, speed: 66 },
      { x: cx - 360, y: cy + 40, hp: 3, state: 'hunt', repelT: 0, fleeT: 0, wob: 2, speed: 66 },
      { x: cx + 180, y: cy + 190, hp: 3, state: 'hunt', repelT: 0, fleeT: 0, wob: 3, speed: 66 },
    ];
    G.fear = 82;
    G.sceneTag = 'MALAM KE-3 — BAYANGAN MENGINCAR API UNGGUN';
  } else if (name === 'craft') {
    G.time = 30; // bright day, crafting menu open
    p.x = cx; p.y = cy;
    G.crafting.open = true; G.crafting.tab = 'bangunan'; G.crafting.sel = 0;
    G.pigs = [
      { x: cx + 280, y: cy - 100, hp: 2, dir: 1, wanderT: 2, fleeT: 0, vx: 0, vy: 0, graze: 1 },
      { x: cx - 280, y: cy + 140, hp: 2, dir: -1, wanderT: 2, fleeT: 0, vx: 0, vy: 0, graze: 2 },
    ];
    G.sceneTag = 'SIANG — MERANCANG PERTAHANAN SEBELUM SENJA';
  } else if (name === 'combat') {
    G.time = 62; // dusk, fight at the fire line
    p.x = cx; p.y = cy;
    p.hp = 71; p.hunger = 63; p.stamina = 55;
    p.swingT = 0.2;
    G.shadows = [{ x: cx + 110, y: cy - 10, hp: 3, state: 'hunt', repelT: 0.4, fleeT: 0.4, wob: 1, speed: 60 }];
    G.pigs = [{ x: cx + 240, y: cy + 90, hp: 1, dir: -1, wanderT: 0, fleeT: 1.5, vx: -60, vy: 0, graze: 1 }];
    G.fear = 58;
    G.fx.burst(G, cx + 110, cy - 10, '#8fa3ff', 14);
    G.fx.popup(G, cx + 110, cy - 40, 'Bayangan diusir!', '#b9c8ff');
    G.sceneTag = 'SENJA — TOMBAK BARUT MENGUSIR BAYANGAN';
  }
  // Camera centred on the player, then the loop's updateCamera takes over.
  G.camera.x = p.x - 640;
  G.camera.y = p.y - 240;
  G.state = 'play';
  G.shotMode = name;
}

export function readShotParam() {
  const q = new URLSearchParams(window.location.search);
  return { shot: q.get('shot'), seed: Number(q.get('seed') || 1) };
}
