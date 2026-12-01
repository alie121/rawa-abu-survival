// shots.js — deterministic staged scenes for the four screenshots.
// ?shot=cover|night|craft|combat&seed=1 sets time of day, inventory,
// buildings, creatures and camera so each shot is dense and readable.
// Real gameplay runs underneath: nothing here is a fake overlay.
// Staging is tight: at zoom 2x the visible window is only ~640x580 world
// pixels around the player, so every staged object sits within ~300px.
import { createPlayer } from './player.js';
import { createWorld } from './world.js';
import { createAnimals } from './animals.js';
import { project } from './projection.js';

export function stageShot(G, name) {
  const p = G.player;
  const cx = 1600, cy = 1200;
  // Common dense setup: a stocked survivor near fire, resources all around.
  p.inv = { wood: 14, stone: 9, berry: 6, fiber: 7, rawMeat: 2, meat: 2 };
  p.spear = 2; p.torch = 1;
  // The staged survivor already lived the First Night arc: the quest
  // panel shows the chain nearly done, with "Survive Night 1" current.
  G.stats.wood = 5; G.stats.stone = 3;
  G.goalsDone.add('campfire');
  p.hp = 82; p.hunger = 74; p.stamina = 68;
  // Extra resources + props clustered near the player so no shot looks empty.
  const kinds = ['tree', 'bush', 'rock', 'grass', 'tree', 'bush', 'rock', 'grass', 'tree', 'bush', 'tree', 'grass', 'rock', 'bush'];
  kinds.forEach((kind, i) => {
    const a = (i / kinds.length) * Math.PI * 2;
    const r = 120 + (i % 4) * 45;
    G.world.resources.push({ kind, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.6, hp: 3, sway: i, berries: 3 });
  });
  G.world.props.push(
    { kind: 'sign', label: 'Sign: "Beware the Night"', x: cx - 260, y: cy + 150, rot: 0 },
    { kind: 'skull', label: 'Animal skull', x: cx + 260, y: cy + 120, rot: 0 },
    { kind: 'menhir', label: 'Mossy menhir', x: cx - 270, y: cy - 110, rot: 0 },
  );
  // The built base: campfire + furnace + beacon + walls + spikes.
  G.buildings = [
    { kind: 'campfire', x: cx + 120, y: cy + 40, hp: 9999, flick: 0 },
    { kind: 'furnace', x: cx - 150, y: cy + 80, hp: 9999, flick: 0 },
    { kind: 'beacon', x: cx + 240, y: cy - 120, hp: 9999, flick: 0 },
    { kind: 'wall', x: cx - 60, y: cy - 60, hp: 40, flick: 0 },
    { kind: 'wall', x: cx + 40, y: cy - 60, hp: 40, flick: 0 },
    { kind: 'wall', x: cx + 140, y: cy - 60, hp: 40, flick: 0 },
    { kind: 'spikes', x: cx + 190, y: cy - 40, hp: 9999, flick: 0 },
  ];
  G.shadows = [];
  G.fear = 20;
  if (name === 'cover') {
    G.time = 50; // golden late afternoon
    p.x = cx; p.y = cy;
    p.swingT = 1.66; // frozen mid-swing at capture (1.5s wait decays it)
    G.pigs = [
      { x: cx + 260, y: cy - 80, hp: 2, dir: 1, wanderT: 2, fleeT: 0, vx: 0, vy: 0, graze: 1 },
      { x: cx - 250, y: cy + 100, hp: 2, dir: -1, wanderT: 2, fleeT: 0, vx: 0, vy: 0, graze: 2 },
    ];
    G.birds = [
      { x: cx - 220, y: cy - 80, vx: 40, vy: 0, flap: 1, scared: 0 },
      { x: cx + 60, y: cy - 110, vx: 40, vy: 0, flap: 3, scared: 0 },
      { x: cx + 260, y: cy - 60, vx: 40, vy: 0, flap: 5, scared: 0 },
    ];
    G.shadows = [
      { x: cx + 280, y: cy - 20, hp: 3, state: 'hunt', repelT: 0, fleeT: 0, wob: 1, speed: 60, size: 1.0 },
      { x: cx + 230, y: cy + 90, hp: 3, state: 'hunt', repelT: 0, fleeT: 0, wob: 2.5, speed: 60, size: 1.15 },
    ];
    // A tree right in Aru's swing path, with wood chips flying.
    G.world.resources.push({ kind: 'tree', x: cx + 70, y: cy - 30, hp: 3 });
    G.fx.burst(G, cx + 70, cy - 40, '#8a6a3a', 10, 10);
    G.fear = 34;
    G.fx.popup(G, cx - 50, cy - 70, '+3 WOOD', '#ffd27a', 10);
    G.sceneTag = 'GOLDEN AFTERNOON — SHADOWS CLOSING IN';
  } else if (name === 'night') {
    G.time = 258; // deep night, night 3
    p.x = cx; p.y = cy;
    p.hp = 64; p.hunger = 52; p.stamina = 40;
    G.shadows = [
      { x: cx + 270, y: cy - 50, hp: 3, state: 'hunt', repelT: 0, fleeT: 0, wob: 1, speed: 66, size: 1.0 },
      { x: cx - 260, y: cy + 30, hp: 3, state: 'hunt', repelT: 0, fleeT: 0, wob: 2, speed: 66, size: 0.9 },
      { x: cx + 150, y: cy + 160, hp: 3, state: 'hunt', repelT: 0, fleeT: 0, wob: 3, speed: 66, size: 1.2 },
    ];
    G.shadowSpawnT = 4; // keep exactly 3 shadows in the frame
    G.fear = 82;
    G.sceneTag = 'NIGHT 3 — SHADOWS HUNT THE CAMPFIRE';
  } else if (name === 'craft') {
    G.time = 30; // bright day, crafting menu open
    p.x = cx; p.y = cy;
    G.crafting.open = true; G.crafting.tab = 'bangunan'; G.crafting.sel = 3; // Wooden Wall selected
    // The crafting panel covers the right 512px: move the base + animals
    // to the left half so the world still shows beside the panel. The
    // quest panel (y 320..494) and the scene-tag plate (y 235..265) frame
    // the free band below: buildings sit in y 500..580, clear of both.
    G.buildings = [
      { kind: 'campfire', x: cx - 140, y: cy + 150, hp: 9999, flick: 0 },
      { kind: 'furnace', x: cx - 260, y: cy + 170, hp: 9999, flick: 0 },
      { kind: 'wall', x: cx - 60, y: cy - 40, hp: 40, flick: 0 },
      { kind: 'wall', x: cx - 160, y: cy - 40, hp: 40, flick: 0 },
      { kind: 'spikes', x: cx - 210, y: cy + 130, hp: 9999, flick: 0 },
    ];
    G.pigs = [
      { x: cx + 40, y: cy - 90, hp: 2, dir: 1, wanderT: 2, fleeT: 0, vx: 0, vy: 0, graze: 1 },
      { x: cx - 250, y: cy + 120, hp: 2, dir: -1, wanderT: 2, fleeT: 0, vx: 0, vy: 0, graze: 2 },
    ];
    G.sceneTag = 'DAYLIGHT — PLANNING DEFENSES BEFORE DUSK';
  } else if (name === 'combat') {
    G.time = 62; // dusk, fight at the fire line
    p.x = cx; p.y = cy;
    p.hp = 71; p.hunger = 63; p.stamina = 55;
    p.dir = -1; // face the shadow on the left
    p.swingT = 1.66; // frozen mid-swing at capture
    G.shadows = [{ x: cx - 110, y: cy + 30, hp: 3, state: 'hunt', repelT: 0, fleeT: 0, wob: 1, speed: 60, size: 1.3, telegraphT: 2.0, lungeT: 0 }];
    G.pigs = [{ x: cx + 220, y: cy + 80, hp: 1, dir: -1, wanderT: 0, fleeT: 1.5, vx: -60, vy: 0, graze: 1 }];
    G.fear = 58;
    G.fx.burst(G, cx - 110, cy + 30, '#8fa3ff', 14, 10);
    G.fx.slash(G, cx - 110, cy + 30, -1, 10);
    G.fx.popup(G, cx - 110, cy - 10, 'Shadow driven off!', '#b9c8ff', 10);
    G.sceneTag = 'DUSK — EMBER SPEAR DRIVES OFF A SHADOW';
  }
  // Camera centred on the player (projected centre), then updateCamera takes over.
  const pp = project(p.x, p.y);
  G.camera.cx = pp.x; G.camera.cy = pp.y;
  G.state = 'play';
  G.shotMode = name;
}

export function readShotParam() {
  const q = new URLSearchParams(window.location.search);
  return { shot: q.get('shot'), seed: Number(q.get('seed') || 1) };
}
