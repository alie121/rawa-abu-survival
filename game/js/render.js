// render.js — 2.5D draw order: sky -> ground tiles (projected) -> paths,
// ponds, cracks -> standing objects sorted by world y (painter's) ->
// birds -> fx -> weather -> night lighting -> fog -> HUD.
// The world is drawn inside the zoom transform in projected coordinates
// (see projection.js); the HUD is plain screen space. HUD uses the same
// charcoal + ember palette as the world, big bold text. No floating
// object labels: objects read by silhouette, light and colour instead.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, clamp, dist } from './config.js';
import { biomeAt, BIOME_COLORS } from './world.js';
import { lightLevel, skyColors, phaseLabel, timeBar, dayNumber } from './daynight.js';
import { fearLabel } from './fear.js';
import { minimapRect, toMinimap, edgeArrow } from './minimap.js';
import { recipesFor, TABS } from './crafting.js';
import { DAY_GOALS, TIPS } from './config.js';
import { questState } from './quests.js';
import { ZOOM, TILT, project, worldToScreen, sortDrawables } from './projection.js';
import {
  drawTree, drawRock, drawBush, drawGrass,
  drawWall, drawSpikes, drawCampfire, drawFurnace, drawBeacon,
  drawChest, drawRelic, drawProp, drawPig, drawAru, drawShadowCreature,
} from './sprites.js';

function txt(g, s, x, y, size, color, align, weight) {
  g.font = `${weight || 'bold'} ${size}px Georgia, serif`;
  g.textAlign = align || 'left';
  g.textBaseline = 'middle';
  g.lineWidth = 4;
  g.strokeStyle = 'rgba(10,8,6,0.9)';
  g.strokeText(s, x, y);
  g.fillStyle = color;
  g.fillText(s, x, y);
}
function bar(g, x, y, w, h, frac, fill, label, value) {
  // Solid dark plate, then the fill, then label left + number right —
  // both inside the bar, so the readout survives a 320px shrink.
  g.fillStyle = '#0c0a08';
  g.fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillStyle = '#3a2c1e';
  g.fillRect(x, y, w, h);
  g.fillStyle = fill;
  g.fillRect(x, y, w * clamp(frac, 0, 1), h);
  txt(g, label, x + 10, y + h / 2 + 1, 21, '#fff', 'left');
  txt(g, String(value), x + w - 10, y + h / 2 + 1, 21, '#fff', 'right');
}

export function drawWorld(G) {
  const g = G.ctx, cam = G.camera;
  const [top] = skyColors(G.time);
  g.fillStyle = top; g.fillRect(0, 0, VIEW_W, VIEW_H);
  // Zoom transform: projected world coords -> screen. Everything standing
  // is drawn inside this transform; the HUD is drawn after it is reset.
  g.save();
  g.setTransform(ZOOM, 0, 0, ZOOM, VIEW_W / 2 - cam.cx * ZOOM, VIEW_H / 2 - cam.cy * ZOOM);
  drawGround(G);
  drawStanding(G);
  drawBirds(G);
  drawFx(G);
  g.restore();
  drawWeather(G);
  drawLighting(G);
  drawFog(G);
}

function drawGround(G) {
  const g = G.ctx, cam = G.camera;
  const hw = VIEW_W / ZOOM / 2 + 64, hh = VIEW_H / ZOOM / 2 + 64;
  const sx = Math.max(0, Math.floor((cam.cx - hw) / 64));
  const ex = Math.min(49, Math.ceil((cam.cx + hw) / 64));
  const sy = Math.max(0, Math.floor((cam.cy - hh) / TILT / 64));
  const ey = Math.min(37, Math.ceil((cam.cy + hh) / TILT / 64));
  for (let ty = sy; ty <= ey; ty++) {
    for (let tx = sx; tx <= ex; tx++) {
      const wx = tx * 64, wy = ty * 64;
      const cols = BIOME_COLORS[biomeAt(wx + 32, wy + 32)];
      // Hash-picked shade so the ground reads as mottled earth, not a grid.
      const h = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
      g.fillStyle = cols[h % 3];
      // 0.5px overlap kills the hairline grid seams between tiles.
      g.fillRect(wx - 0.5, wy * TILT - 0.5, 65, 64 * TILT + 1);
      // Ash speckles + grass tufts break the tile edge.
      g.fillStyle = 'rgba(0,0,0,0.16)';
      const n = (tx * 31 + ty * 17) % 5;
      for (let i = 0; i < n; i++) g.fillRect(wx + ((tx * 13 + i * 29) % 56), wy * TILT + ((ty * 19 + i * 23) % 36), 3, 2);
      g.strokeStyle = 'rgba(0,0,0,0.10)'; g.lineWidth = 1;
      const gx = wx + ((tx * 7 + ty * 11) % 48) + 8;
      g.beginPath(); g.moveTo(gx, wy * TILT + 8); g.lineTo(gx + 2, wy * TILT + 18); g.stroke();
      // Hash-picked decals: extra reeds, tiny stones, mushrooms, bones,
      // small puddles — they fill the empty lower third of the screen.
      const dh = (h >>> 7) % 60;
      const dx = wx + 10 + (h % 40), dy = wy * TILT + 10 + ((h >>> 3) % 22);
      if (dh < 18) { // reeds: two extra blades
        g.strokeStyle = 'rgba(40,60,30,0.5)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(dx, dy); g.lineTo(dx - 2, dy - 10); g.stroke();
        g.beginPath(); g.moveTo(dx + 4, dy); g.lineTo(dx + 7, dy - 8); g.stroke();
      } else if (dh < 26) { // tiny stones
        g.fillStyle = 'rgba(120,115,100,0.5)';
        g.beginPath(); g.arc(dx, dy, 2.5, 0, 6.29); g.fill();
        g.beginPath(); g.arc(dx + 7, dy + 3, 2, 0, 6.29); g.fill();
      } else if (dh < 29) { // mushroom: red cap + pale stem
        g.fillStyle = '#e8dcc0'; g.fillRect(dx - 1, dy - 4, 2, 5);
        g.fillStyle = '#d93a3a'; g.beginPath(); g.arc(dx, dy - 4, 4.5, Math.PI, 0); g.fill();
      } else if (dh < 31) { // bone: small white arc
        g.strokeStyle = 'rgba(235,225,205,0.7)'; g.lineWidth = 2;
        g.beginPath(); g.arc(dx, dy, 4, 0.3, 2.6); g.stroke();
      } else if (dh < 36) { // small puddle
        g.fillStyle = 'rgba(30,60,55,0.35)';
        g.beginPath(); g.ellipse(dx, dy, 9, 4, 0, 0, 6.29); g.fill();
      }
    }
  }
  // Footpaths.
  g.strokeStyle = '#7d6a44'; g.lineWidth = 12; g.lineCap = 'round';
  for (const path of G.world.paths) {
    g.beginPath();
    path.forEach((pt, i) => {
      const pp = project(pt.x, pt.y);
      if (i === 0) g.moveTo(pp.x, pp.y); else g.lineTo(pp.x, pp.y);
    });
    g.stroke();
  }
  // Ponds: dark, irregular, muted — a marsh pool, not a blue oval.
  for (const p of G.world.ponds) {
    const pp = project(p.x, p.y);
    g.fillStyle = '#2e6a5f'; // teal marsh water
    g.beginPath(); g.ellipse(pp.x, pp.y, p.r, p.r * 0.55 * TILT, 0.3, 0, 6.29); g.fill();
    g.beginPath(); g.ellipse(pp.x + p.r * 0.4, pp.y + 5, p.r * 0.5, p.r * 0.35 * TILT, -0.4, 0, 6.29); g.fill();
    g.fillStyle = 'rgba(190,215,200,0.10)';
    g.beginPath(); g.ellipse(pp.x - 10, pp.y - 4, p.r * 0.4, p.r * 0.18 * TILT, 0, 0, 6.29); g.fill();
  }
  // Ember cracks glow at night.
  const night = 1 - lightLevel(G.time);
  for (const c of G.world.cracks) {
    const pp = project(c.x, c.y);
    g.save();
    g.translate(pp.x, pp.y); g.rotate(c.rot);
    g.strokeStyle = `rgba(255,${Math.floor(90 + 90 * night)},30,${0.35 + 0.6 * night})`;
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(-c.len / 2, 0); g.lineTo(c.len / 2, 0); g.stroke();
    g.restore();
  }
  // Footprints / pig tracks.
  g.fillStyle = 'rgba(20,14,8,0.35)';
  for (const f of G.player.footprints) {
    const pp = project(f.x, f.y);
    g.fillRect(pp.x - 2, pp.y - 1, 5, 2);
  }
}

// Painter's algorithm: every standing thing in one list, sorted by world y.
function drawStanding(G) {
  const g = G.ctx, cam = G.camera;
  const hw = VIEW_W / ZOOM / 2 + 90, hh = VIEW_H / ZOOM / 2 + 90;
  const list = [];
  const onScreen = (x, y) => {
    const pp = project(x, y);
    return pp.x > cam.cx - hw && pp.x < cam.cx + hw && pp.y > cam.cy - hh && pp.y < cam.cy + hh;
  };
  for (const p of G.world.props) {
    if (!onScreen(p.x, p.y)) continue;
    list.push({ x: p.x, y: p.y, draw: () => drawProp(g, p, G.time) });
  }
  for (const c of G.world.chests) {
    if (!onScreen(c.x, c.y)) continue;
    list.push({ x: c.x, y: c.y, draw: () => { const pp = project(c.x, c.y); drawChest(g, pp.x, pp.y, c.opened, G.time); } });
  }
  const r = G.world.relic;
  if (!r.taken && onScreen(r.x, r.y)) {
    list.push({ x: r.x, y: r.y, draw: () => { const pp = project(r.x, r.y); drawRelic(g, pp.x, pp.y, G.time); } });
  }
  for (const res of G.world.resources) {
    if (res.hp <= 0 || !onScreen(res.x, res.y)) continue;
    list.push({
      x: res.x, y: res.y,
      draw: () => {
        const pp = project(res.x, res.y);
        if (res.kind === 'tree') drawTree(g, pp.x, pp.y, res.sway, G.time);
        else if (res.kind === 'rock') drawRock(g, pp.x, pp.y, G.time);
        else if (res.kind === 'bush') drawBush(g, pp.x, pp.y, G.time);
        else drawGrass(g, pp.x, pp.y, G.time);
      },
    });
  }
  for (const b of G.buildings) {
    if (!onScreen(b.x, b.y)) continue;
    list.push({
      x: b.x, y: b.y,
      draw: () => {
        const pp = project(b.x, b.y);
        if (b.kind === 'wall') drawWall(g, pp.x, pp.y, b.hp, G.time);
        else if (b.kind === 'spikes') drawSpikes(g, pp.x, pp.y, G.time);
        else if (b.kind === 'campfire') drawCampfire(g, pp.x, pp.y, b.flick, G.time);
        else if (b.kind === 'furnace') drawFurnace(g, pp.x, pp.y, b.flick, G.time);
        else drawBeacon(g, pp.x, pp.y, b.flick, G.time);
      },
    });
  }
  for (const pig of G.pigs) {
    if (pig.hp <= 0 || !onScreen(pig.x, pig.y)) continue;
    list.push({ x: pig.x, y: pig.y, draw: () => { const pp = project(pig.x, pig.y); drawPig(g, { ...pig, x: pp.x, y: pp.y }, G.time); } });
  }
  const p = G.player;
  list.push({ x: p.x, y: p.y, draw: () => { const pp = project(p.x, p.y); drawAru(g, G, { ...p, x: pp.x, y: pp.y }, G.time); } });
  for (const s of G.shadows) {
    if (!onScreen(s.x, s.y)) continue;
    list.push({ x: s.x, y: s.y, draw: () => { const pp = project(s.x, s.y); drawShadowCreature(g, { ...s, x: pp.x, y: pp.y }, G.time); } });
  }
  sortDrawables(list);
  for (const d of list) d.draw();
  // Placement ghost (screen space would be simpler, but the world coords
  // are already in hand here: draw it at the mouse's world position).
  if (G.placing) {
    const pp = project(G.mouse.wx, G.mouse.wy);
    g.strokeStyle = '#ffd27a'; g.lineWidth = 1.5; g.setLineDash([6, 4]);
    g.beginPath(); g.arc(pp.x, pp.y, 22, 0, 6.29); g.stroke(); g.setLineDash([]);
  }
}

function drawBirds(G) {
  const g = G.ctx, cam = G.camera;
  const hw = VIEW_W / ZOOM / 2 + 40, hh = VIEW_H / ZOOM / 2 + 40;
  for (const b of G.birds) {
    const pp = project(b.x, b.y);
    if (pp.x < cam.cx - hw || pp.x > cam.cx + hw || pp.y < cam.cy - hh || pp.y > cam.cy + hh) continue;
    // Small ground shadow below the bird, so it reads as flying.
    g.fillStyle = 'rgba(10,8,4,0.15)';
    g.beginPath(); g.ellipse(pp.x, pp.y + 42, 8, 3, 0, 0, 6.29); g.fill();
    // Two flap frames: wings up, then wings down.
    const f = Math.sin(b.flap) * 5;
    g.strokeStyle = '#e8dcc0'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(pp.x - 12, pp.y - f); g.quadraticCurveTo(pp.x - 4, pp.y + 2, pp.x, pp.y); g.stroke();
    g.beginPath(); g.moveTo(pp.x + 12, pp.y - f); g.quadraticCurveTo(pp.x + 4, pp.y + 2, pp.x, pp.y); g.stroke();
    g.fillStyle = '#3a3230';
    g.beginPath(); g.ellipse(pp.x, pp.y, 5, 2.5, 0, 0, 6.29); g.fill();
    g.beginPath(); g.arc(pp.x + 6, pp.y - 1, 2, 0, 6.29); g.fill();
  }
}

function drawFx(G) {
  const g = G.ctx;
  for (const e of G.fx.embers) {
    const pp = project(e.x, e.y);
    g.fillStyle = `rgba(255,${140 + Math.floor(Math.random() * 60)},40,${clamp(e.life, 0, 1)})`;
    g.beginPath(); g.arc(pp.x, pp.y, e.size, 0, 6.29); g.fill();
  }
  for (const p of G.fx.particles) {
    const pp = project(p.x, p.y);
    g.fillStyle = p.color; g.globalAlpha = clamp(p.life / p.max, 0, 1);
    g.fillRect(pp.x - p.size / 2, pp.y - p.size / 2, p.size, p.size);
  }
  g.globalAlpha = 1;
  for (const s of G.fx.slashes) {
    const pp = project(s.x, s.y);
    g.strokeStyle = `rgba(255,240,200,${s.life / 0.22})`; g.lineWidth = 3;
    g.beginPath(); g.arc(pp.x, pp.y, 30, s.dir > 0 ? -1 : Math.PI - 1, s.dir > 0 ? 1 : Math.PI + 1); g.stroke();
  }
  // Popups are text: draw them at 9px inside the zoom so they land at 18px.
  for (const p of G.fx.popups) {
    const pp = project(p.x, p.y);
    txt(g, p.text, pp.x, pp.y, 9, p.color, 'center');
  }
}

function drawWeather(G) {
  const g = G.ctx;
  g.fillStyle = 'rgba(200,190,170,0.55)';
  for (const a of G.weather.ash) { g.fillRect(a.x, a.y, a.s, a.s); }
}

let lightCanvas = null;
function drawLighting(G) {
  const g = G.ctx;
  const dark = (1 - lightLevel(G.time)) * 0.86;
  if (dark <= 0.02) return;
  // Darkness lives on its own offscreen canvas: punching light holes in it
  // must never erase the world underneath (that was the old bug).
  if (!lightCanvas) lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW_W; lightCanvas.height = VIEW_H;
  const lg = lightCanvas.getContext('2d');
  lg.clearRect(0, 0, VIEW_W, VIEW_H);
  lg.fillStyle = `rgba(6,10,30,${dark * 0.94})`; // dark blue night, not brown-black
  lg.fillRect(0, 0, VIEW_W, VIEW_H);
  lg.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r) => {
    const gr = lg.createRadialGradient(x, y, 10, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,0.98)');
    gr.addColorStop(0.6, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    lg.fillStyle = gr;
    lg.beginPath(); lg.arc(x, y, r, 0, 6.29); lg.fill();
  };
  const p = G.player;
  const ps = worldToScreen(G, p.x, p.y);
  hole(ps.x, ps.y, p.torch > 0 ? 120 : 80);
  for (const b of G.buildings) {
    const bs = worldToScreen(G, b.x, b.y);
    if (b.kind === 'campfire') hole(bs.x, bs.y, 190);
    if (b.kind === 'furnace') hole(bs.x, bs.y, 240);
    if (b.kind === 'beacon') hole(bs.x, bs.y, 380);
  }
  lg.globalCompositeOperation = 'source-over';
  g.drawImage(lightCanvas, 0, 0);
  // Warm tint around fires + ember beetles drifting in the light.
  g.globalCompositeOperation = 'lighter';
  for (const b of G.buildings) {
    if (b.kind === 'campfire' || b.kind === 'furnace' || b.kind === 'beacon') {
      const bs = worldToScreen(G, b.x, b.y);
      const r = b.kind === 'beacon' ? 340 : b.kind === 'furnace' ? 220 : 170;
      const gr = g.createRadialGradient(bs.x, bs.y, 10, bs.x, bs.y, r);
      gr.addColorStop(0, 'rgba(255,140,40,0.20)'); gr.addColorStop(1, 'rgba(255,140,40,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(bs.x, bs.y, r, 0, 6.29); g.fill();
      // Ember beetles: tiny fireflies orbiting the fire at night.
      if (dark > 0.3) {
        for (let i = 0; i < 5; i++) {
          const a = G.time * 0.7 + i * 1.256;
          const bx = bs.x + Math.cos(a) * (r * 0.45), by = bs.y + Math.sin(a * 1.3) * (r * 0.28);
          g.fillStyle = `rgba(255,${140 + Math.floor(60 * Math.sin(a * 3))},40,0.8)`;
          g.beginPath(); g.arc(bx, by, 2.2, 0, 6.29); g.fill();
        }
      }
    }
  }
  g.globalCompositeOperation = 'source-over';
}

function drawFog(G) {
  const g = G.ctx;
  const f = G.weather.fogT;
  if (f <= 0.02) return;
  g.fillStyle = `rgba(200,200,205,${0.28 * f})`;
  for (let i = 0; i < 5; i++) {
    const y = 40 + i * 140 + Math.sin(G.time * 0.3 + i) * 12;
    g.fillRect(0, y, VIEW_W, 34);
  }
}

export function drawHud(G) {
  const g = G.ctx, p = G.player;
  const day = dayNumber(G.time);
  // Top bar: phase + day progress.
  g.fillStyle = 'rgba(12,10,8,0.82)';
  g.fillRect(10, 10, 460, 36);
  g.strokeStyle = '#8a6a3a'; g.lineWidth = 2; g.strokeRect(10, 10, 460, 36);
  txt(g, phaseLabel(G.time), 22, 28, 20, '#ffd27a', 'left');
  g.fillStyle = '#3a2c1e'; g.fillRect(10, 46, 460, 6);
  g.fillStyle = '#ffb14d'; g.fillRect(10, 46, 460 * timeBar(G.time), 6);
  // Bars: HP / hunger / stamina, 30-32px tall, label 21px bold.
  bar(g, 10, 58, 360, 32, p.hp / 100, '#c93a2a', 'HP', Math.ceil(p.hp));
  bar(g, 10, 96, 360, 32, p.hunger / 100, '#e8a13a', 'HUNGER', Math.ceil(p.hunger));
  bar(g, 10, 134, 360, 30, p.stamina / 100, '#7ab86a', 'STAMINA', Math.ceil(p.stamina));
  // Fear arc, top centre.
  const fx0 = VIEW_W / 2, fy0 = 32;
  g.fillStyle = 'rgba(12,10,8,0.82)';
  g.beginPath(); g.arc(fx0, fy0, 32, 0, 6.29); g.fill();
  g.strokeStyle = '#3a2c1e'; g.lineWidth = 7;
  g.beginPath(); g.arc(fx0, fy0, 26, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
  g.strokeStyle = G.fear > 55 ? '#ff3a2a' : '#c96a3a'; g.lineWidth = 7;
  g.beginPath(); g.arc(fx0, fy0, 26, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * (G.fear / 100))); g.stroke();
  txt(g, 'FEAR', fx0, fy0 - 2, 14, '#ff9a7a', 'center');
  txt(g, fearLabel(G.fear), fx0, fy0 + 15, 12, '#ffb0a0', 'center');
  // First Night quest panel, mid-left: clear of the bars above and of
  // the crafting-open scene tag at y=250. Once the chain is done the
  // nightly GOAL line takes over (nights 2-5).
  const qs = questState(G);
  if (!qs.allDone) {
    const ph = 30 + qs.list.length * 24;
    g.fillStyle = 'rgba(12,10,8,0.72)';
    g.fillRect(10, 320, 400, ph);
    g.strokeStyle = '#8a6a3a'; g.lineWidth = 1; g.strokeRect(10, 320, 400, ph);
    txt(g, 'FIRST NIGHT', 22, 338, 18, '#ffb14d', 'left');
    qs.list.forEach((q, i) => {
      const label = q.done ? `✓ ${q.text}` : q.isCurrent ? `› ${q.text}  (${q.cur}/${q.target})` : `· ${q.text}`;
      txt(g, label, 22, 362 + i * 24, 20, q.done ? '#a8e6a1' : q.isCurrent ? '#ffe9a8' : '#8a8078', 'left');
    });
  } else {
    const goal = DAY_GOALS[Math.min(day - 1, DAY_GOALS.length - 1)];
    const done = (day === 1 && G.goalsDone.has('campfire')) || (day === 2 && G.goalsDone.has('wall'));
    txt(g, `GOAL: ${goal}${done ? '  ✓ DONE' : ''}`, 12, 178, 20, done ? '#a8e6a1' : '#ffe9a8', 'left');
  }
  // Minimap.
  const r = minimapRect();
  g.fillStyle = 'rgba(12,10,8,0.85)'; g.fillRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
  g.strokeStyle = '#8a6a3a'; g.lineWidth = 2; g.strokeRect(r.x - 2, r.y - 2, r.w + 4, r.h + 4);
  g.fillStyle = '#2b3326'; g.fillRect(r.x, r.y, r.w, r.h * 0.33);
  g.fillStyle = '#4a3f28'; g.fillRect(r.x, r.y + r.h * 0.33, r.w, r.h * 0.33);
  g.fillStyle = '#33291d'; g.fillRect(r.x, r.y + r.h * 0.66, r.w, r.h * 0.34);
  txt(g, 'MARSH MAP', r.x + 6, r.y + 10, 11, '#d8c8a0', 'left');
  for (const b of G.buildings) {
    if (b.kind === 'campfire' || b.kind === 'furnace' || b.kind === 'beacon') {
      const m = toMinimap(r.x, r.y, b.x, b.y);
      g.fillStyle = '#ffb14d'; g.beginPath(); g.arc(m.x, m.y, 4, 0, 6.29); g.fill();
    }
  }
  for (const s of G.shadows) {
    const m = toMinimap(r.x, r.y, s.x, s.y);
    g.fillStyle = '#b9c8ff'; g.beginPath(); g.arc(m.x, m.y, 3.5, 0, 6.29); g.fill();
  }
  const pm = toMinimap(r.x, r.y, p.x, p.y);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(pm.x, pm.y, 4, 0, 6.29); g.fill();
  g.strokeStyle = '#c93a2a'; g.lineWidth = 2; g.beginPath(); g.arc(pm.x, pm.y, 6, 0, 6.29); g.stroke();
  // Edge arrow to nearest goal, label beside it (never stacked on the HUD).
  const arrow = edgeArrow(G, G.camera);
  if (arrow) {
    g.save();
    g.translate(arrow.x, arrow.y); g.rotate(arrow.angle);
    g.fillStyle = '#ffd27a';
    g.beginPath(); g.moveTo(18, 0); g.lineTo(-8, -11); g.lineTo(-8, 11); g.closePath(); g.fill();
    g.restore();
    // Bottom-edge arrows put the label above the arrow, shifted to the
    // side so it never crosses the arrow itself, the trunk behind it,
    // or the EMBER SPEAR line — 30px up so it clears the hotbar, on a
    // dark plate so it stays readable over any ground behind it.
    if (arrow.y > VIEW_H - 100) {
      const label = `${arrow.label} ${arrow.dist}m`;
      g.font = 'bold 20px Georgia, serif';
      const lw = g.measureText(label).width;
      const lx = arrow.x < 220 ? arrow.x + 26 : arrow.x - 26 - lw;
      g.fillStyle = 'rgba(10,8,6,0.85)';
      g.fillRect(lx - 6, arrow.y - 30 - 14, lw + 12, 28);
      if (arrow.x < 220) txt(g, label, arrow.x + 26, arrow.y - 30, 20, '#ffd27a', 'left');
      else txt(g, label, arrow.x - 26, arrow.y - 30, 20, '#ffd27a', 'right');
    }
    else if (arrow.x > VIEW_W / 2) txt(g, `${arrow.label} ${arrow.dist}m`, arrow.x - 26, arrow.y, 20, '#ffd27a', 'right');
    else txt(g, `${arrow.label} ${arrow.dist}m`, arrow.x + 26, arrow.y, 20, '#ffd27a', 'left');
  }
  // Hotbar / inventory, bottom left.
  const items = [
    { k: 'wood', n: p.inv.wood, c: '#a8763e', s: 'WOOD', key: '' },
    { k: 'stone', n: p.inv.stone, c: '#9a9484', s: 'STONE', key: '' },
    { k: 'berry', n: p.inv.berry, c: '#d93a5a', s: 'BERRIES', key: '1' },
    { k: 'fiber', n: p.inv.fiber, c: '#8a7a3a', s: 'FIBER', key: '' },
    { k: 'rawMeat', n: p.inv.rawMeat, c: '#d88a7a', s: 'RAW MEAT', key: '' },
    { k: 'meat', n: p.inv.meat, c: '#e8a13a', s: 'ROAST MEAT', key: '3' },
  ];
  items.forEach((it, i) => {
    const x = 12 + i * 68, y = VIEW_H - 78;
    g.fillStyle = 'rgba(12,10,8,0.88)'; g.fillRect(x, y, 62, 64);
    g.strokeStyle = '#8a6a3a'; g.lineWidth = 2; g.strokeRect(x, y, 62, 64);
    g.fillStyle = it.c; g.fillRect(x + 19, y + 9, 24, 24);
    txt(g, String(it.n), x + 31, y + 21, 22, '#fff', 'center');
    txt(g, it.s, x + 31, y + 50, 11, '#e8dcc0', 'center');
    // Eat key hint inside the slot's top-right corner — never above it,
    // where it would collide with the edge-arrow label's plate.
    if (it.key) txt(g, `[${it.key}]`, x + 58, y + 9, 11, '#b8a888', 'right');
  });
  // Spear + torch status next to hotbar.
  txt(g, p.spear === 2 ? 'EMBER SPEAR' : p.spear === 1 ? 'STONE SPEAR' : 'NO SPEAR — press Q', 700, VIEW_H - 52, 20, p.spear ? '#ffe9a8' : '#ff9a7a', 'left');
  txt(g, p.torch ? 'TORCH LIT' : 'NO TORCH', 700, VIEW_H - 28, 20, p.torch ? '#ffd27a' : '#b8a888', 'left');
  if (p.hasRelic) txt(g, '♦ HEART OF THE MARSH — Shadows slowed', 920, VIEW_H - 52, 17, '#ff9a9a', 'left');
  // Rotating tip, bottom right.
  const tip = TIPS[Math.floor(G.time / 6) % TIPS.length];
  txt(g, `TIP: ${tip}`, VIEW_W - 12, VIEW_H - 16, 15, '#c9b896', 'right');
  // Nearby object label — above the hotbar, clear of the edge-arrow label.
  const near = nearestLabel(G);
  if (near) txt(g, near, VIEW_W / 2, VIEW_H - 128, 20, '#ffe9a8', 'center');
  // Crafting menu overlay.
  if (G.crafting.open) drawCrafting(G);
  // Death screen.
  if (G.dead) drawDeath(G);
  // Title / start screen.
  if (G.state === 'title') drawTitle(G);
}

function nearestLabel(G) {
  const p = G.player;
  for (const s of G.shadows) if (dist(p.x, p.y, s.x, s.y) < 120) return '⚠ SHADOW NEAR — RUN TO THE FIRE!';
  for (const b of G.buildings) {
    if (dist(p.x, p.y, b.x, b.y) < 90) return b.kind === 'campfire' ? 'CAMPFIRE — safe, roast food here' : b.kind === 'wall' ? 'WOODEN WALL' : b.kind === 'furnace' ? 'FURNACE — cooks 2x faster' : 'BEACON TOWER';
  }
  for (const c of G.world.chests) if (!c.opened && dist(p.x, p.y, c.x, c.y) < 90) return 'TREASURE CHEST — press E to open';
  if (!G.world.relic.taken && dist(p.x, p.y, G.world.relic.x, G.world.relic.y) < 90) return 'HEART OF THE MARSH — press E to take';
  return null;
}

// Crafting panel: right side, 40% of the screen wide, world still visible left.
export const CRAFT_RECT = { x: VIEW_W - 512 - 16, y: 90, w: 512, h: 380 };
function drawCrafting(G) {
  const g = G.ctx, c = G.crafting;
  const { x, y, w, h } = CRAFT_RECT;
  g.fillStyle = 'rgba(8,6,4,0.35)'; g.fillRect(0, 0, VIEW_W, VIEW_H); // dim the world only 35%
  g.fillStyle = '#1c1712'; g.fillRect(x, y, w, h);
  g.strokeStyle = '#ffb14d'; g.lineWidth = 3; g.strokeRect(x, y, w, h);
  txt(g, 'CRAFTING — RAWA ABU', x + 24, y + 28, 22, '#ffd27a', 'left');
  txt(g, 'Q close · W/S select · Enter craft', x + 24, y + 54, 14, '#b8a888', 'left');
  TABS.forEach((t, i) => {
    const tx = x + 24 + i * 150, ty = y + 80;
    g.fillStyle = c.tab === t.id ? '#ffb14d' : '#3a2c1e';
    g.fillRect(tx, ty, 136, 30);
    // Plain fill (no dark outline) so dark text on the bright tab stays clean.
    g.font = 'bold 16px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = c.tab === t.id ? '#1c1712' : '#e8dcc0';
    g.fillText(t.name, tx + 68, ty + 15);
  });
  const list = recipesFor(c.tab);
  list.forEach((r, i) => {
    const ry = y + 128 + i * 40;
    const afford = (() => { for (const [k, v] of Object.entries(r.cost)) if ((G.player.inv[k] ?? 0) < v) return false; return true; })();
    if (i === c.sel) { g.fillStyle = 'rgba(255,177,77,0.22)'; g.fillRect(x + 16, ry - 16, w - 32, 38); }
    const cost = Object.entries(r.cost).map(([k, v]) => `${v} ${k === 'wood' ? 'wood' : k === 'stone' ? 'stone' : k === 'berry' ? 'berries' : k === 'fiber' ? 'fiber' : 'meat'}`).join(' + ');
    txt(g, r.name, x + 28, ry, 18, afford ? '#ffe9a8' : '#8a7a6a', 'left');
    txt(g, cost, x + 300, ry, 16, afford ? '#ffd27a' : '#ff8a7a', 'left');
    txt(g, r.desc, x + 28, ry + 18, 12, '#b8a888', 'left');
  });
  if (c.msgT > 0) txt(g, c.msg, x + w / 2, y + h - 24, 17, '#ff9a7a', 'center');
  else if (list[c.sel]) txt(g, list[c.sel].desc, x + w / 2, y + h - 24, 14, '#c9b896', 'center');
}

function drawDeath(G) {
  const g = G.ctx;
  g.fillStyle = 'rgba(8,4,4,0.85)'; g.fillRect(0, 0, VIEW_W, VIEW_H);
  txt(g, 'ARU FALLS IN RAWA ABU', VIEW_W / 2, 180, 38, '#ff6a5a', 'center');
  const s = G.deathStats || { day: 1, time: 0, gathered: 0, crafted: 0, shadowsDriven: 0, pigsHunted: 0 };
  txt(g, `Survived to Day ${s.day}  ·  ${s.time} seconds in the marsh`, VIEW_W / 2, 240, 21, '#ffe9a8', 'center');
  txt(g, `Gathered: ${s.gathered}  ·  Crafted: ${s.crafted}  ·  Shadows driven off: ${s.shadowsDriven}  ·  Boars hunted: ${s.pigsHunted}`, VIEW_W / 2, 280, 18, '#d8c8b8', 'center');
  txt(g, 'The marsh never sleeps. Try again — press R', VIEW_W / 2, 330, 18, '#b8a888', 'center');
  txt(g, '[ R ]  TRY AGAIN', VIEW_W / 2, 390, 26, '#ffd27a', 'center');
}

function drawTitle(G) {
  const g = G.ctx;
  g.fillStyle = 'rgba(8,6,4,0.78)'; g.fillRect(0, 0, VIEW_W, VIEW_H);
  txt(g, 'RAWA ABU', VIEW_W / 2, 150, 60, '#ffb14d', 'center');
  txt(g, 'The last survivor in the foggy marsh after the eruption', VIEW_W / 2, 200, 21, '#e8dcc0', 'center');
  txt(g, 'Gather wood, stone, berries & fiber. Craft a torch & campfire before dusk.', VIEW_W / 2, 248, 18, '#d8c8b8', 'center');
  txt(g, 'Follow the FIRST NIGHT quests (top left) — each one teaches a skill.', VIEW_W / 2, 274, 18, '#ffd27a', 'center');
  txt(g, 'The night belongs to the Shadows — they fear fire, but cannot be killed.', VIEW_W / 2, 306, 18, '#d8c8b8', 'center');
  txt(g, 'WASD move · Shift sprint · E gather · Space/click attack · Q craft · F build', VIEW_W / 2, 330, 17, '#b8a888', 'center');
  txt(g, 'CLICK / PRESS ANY KEY TO START', VIEW_W / 2, 396, 24, '#ffd27a', 'center');
}
