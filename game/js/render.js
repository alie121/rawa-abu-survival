// render.js — draw order: sky -> tiles -> props -> resources -> buildings
// -> animals -> player -> shadows -> fx -> weather -> night lighting -> HUD.
// HUD uses the same charcoal + ember palette as the world, big bold text.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, clamp, dist } from './config.js';
import { biomeAt, BIOME_COLORS, resourceLabel } from './world.js';
import { lightLevel, skyColors, phaseLabel, timeBar, dayNumber } from './daynight.js';
import { fearLabel } from './fear.js';
import { minimapRect, toMinimap, edgeArrow } from './minimap.js';
import { recipesFor, TABS } from './crafting.js';
import { DAY_GOALS, TIPS } from './config.js';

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
function bar(g, x, y, w, h, frac, fill, label) {
  g.fillStyle = 'rgba(12,10,8,0.85)';
  g.fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillStyle = '#3a2c1e';
  g.fillRect(x, y, w, h);
  g.fillStyle = fill;
  g.fillRect(x, y, w * clamp(frac, 0, 1), h);
  txt(g, label, x + 8, y + h / 2 + 1, 15, '#fff', 'left');
}

export function drawWorld(G) {
  const g = G.ctx, cam = G.camera;
  const [top, hor] = skyColors(G.time);
  g.fillStyle = top; g.fillRect(0, 0, VIEW_W, VIEW_H);
  const sx = Math.max(0, Math.floor(cam.x / 64) - 1), ex = Math.min(49, Math.ceil((cam.x + VIEW_W) / 64) + 1);
  const sy = Math.max(0, Math.floor(cam.y / 64) - 1), ey = Math.min(37, Math.ceil((cam.y + VIEW_H) / 64) + 1);
  for (let ty = sy; ty <= ey; ty++) {
    for (let tx = sx; tx <= ex; tx++) {
      const wx = tx * 64, wy = ty * 64;
      const cols = BIOME_COLORS[biomeAt(wx + 32, wy + 32)];
      // Hash-picked shade so the ground reads as mottled earth, not a grid.
      const h = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
      g.fillStyle = cols[h % 3];
      g.fillRect(wx - cam.x, wy - cam.y, 64, 64);
      // Ash speckles.
      g.fillStyle = 'rgba(0,0,0,0.16)';
      const n = (tx * 31 + ty * 17) % 5;
      for (let i = 0; i < n; i++) g.fillRect(wx - cam.x + ((tx * 13 + i * 29) % 56), wy - cam.y + ((ty * 19 + i * 23) % 56), 3, 3);
    }
  }
  // Footpaths.
  g.strokeStyle = '#6b5a3a'; g.lineWidth = 14; g.lineCap = 'round';
  for (const path of G.world.paths) {
    g.beginPath();
    path.forEach((pt, i) => i === 0 ? g.moveTo(pt.x - cam.x, pt.y - cam.y) : g.lineTo(pt.x - cam.x, pt.y - cam.y));
    g.stroke();
  }
  // Ponds: dark, irregular, muted — a marsh pool, not a blue oval.
  for (const p of G.world.ponds) {
    g.fillStyle = '#2e443f';
    g.beginPath(); g.ellipse(p.x - cam.x, p.y - cam.y, p.r, p.r * 0.55, 0.3, 0, 6.29); g.fill();
    g.beginPath(); g.ellipse(p.x - cam.x + p.r * 0.4, p.y - cam.y + 8, p.r * 0.5, p.r * 0.35, -0.4, 0, 6.29); g.fill();
    g.fillStyle = 'rgba(190,215,200,0.10)';
    g.beginPath(); g.ellipse(p.x - cam.x - 10, p.y - cam.y - 6, p.r * 0.4, p.r * 0.18, 0, 0, 6.29); g.fill();
  }
  // Ember cracks glow at night.
  const night = 1 - lightLevel(G.time);
  for (const c of G.world.cracks) {
    g.save();
    g.translate(c.x - cam.x, c.y - cam.y); g.rotate(c.rot);
    g.strokeStyle = `rgba(255,${Math.floor(90 + 90 * night)},30,${0.35 + 0.6 * night})`;
    g.lineWidth = 5;
    g.beginPath(); g.moveTo(-c.len / 2, 0); g.lineTo(c.len / 2, 0); g.stroke();
    g.restore();
  }
  // Footprints / pig tracks.
  g.fillStyle = 'rgba(20,14,8,0.35)';
  for (const f of G.player.footprints) g.fillRect(f.x - cam.x - 2, f.y - cam.y - 2, 5, 3);
  drawProps(G);
  drawResources(G);
  drawBuildings(G);
  drawPigs(G);
  drawPlayer(G);
  drawShadows(G);
  drawFx(G);
  drawBirds(G);
  drawWeather(G);
  drawLighting(G);
  drawFog(G);
}

function drawProps(G) {
  const g = G.ctx, cam = G.camera;
  for (const p of G.world.props) {
    const x = p.x - cam.x, y = p.y - cam.y;
    if (x < -60 || x > VIEW_W + 60 || y < -60 || y > VIEW_H + 60) continue;
    g.save(); g.translate(x, y); g.rotate(p.rot * 0.1);
    if (p.kind === 'skull' || p.kind === 'bones') {
      g.fillStyle = '#ddd6c0';
      g.beginPath(); g.arc(0, 0, 10, 0, 6.29); g.fill();
      g.fillStyle = '#1a1712'; g.fillRect(-6, -3, 4, 4); g.fillRect(2, -3, 4, 4);
      if (p.kind === 'bones') { g.strokeStyle = '#ddd6c0'; g.lineWidth = 3; g.beginPath(); g.moveTo(-14, 8); g.lineTo(14, -6); g.moveTo(-12, -8); g.lineTo(12, 10); g.stroke(); }
    } else if (p.kind === 'menhir') {
      g.fillStyle = '#5a5a52'; g.fillRect(-9, -26, 18, 34);
      g.fillStyle = '#6a8a4a'; g.fillRect(-9, -26, 18, 8);
    } else if (p.kind === 'raft') {
      g.fillStyle = '#6b4a26'; g.fillRect(-26, -8, 52, 16);
      g.strokeStyle = '#4a3018'; g.lineWidth = 2;
      for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 16, -8); g.lineTo(i * 16, 8); g.stroke(); }
    } else if (p.kind === 'cart') {
      g.strokeStyle = '#7a5a34'; g.lineWidth = 4;
      g.beginPath(); g.arc(-8, 4, 11, 0, 6.29); g.stroke();
      g.beginPath(); g.moveTo(-8, 4); g.lineTo(16, -8); g.stroke();
    } else if (p.kind === 'sign') {
      g.fillStyle = '#5a3a1e'; g.fillRect(-2, -14, 4, 26);
      g.fillStyle = '#8a6a3a'; g.fillRect(-22, -26, 44, 16);
      g.fillStyle = '#2a1a08'; g.font = 'bold 9px Georgia'; g.textAlign = 'center'; g.fillText('BEWARE', 0, -21); g.fillText('THE NIGHT', 0, -13);
    } else if (p.kind === 'stump') {
      g.fillStyle = '#3a2412'; g.beginPath(); g.arc(0, 0, 11, 0, 6.29); g.fill();
      g.fillStyle = '#5a3a1e'; g.beginPath(); g.arc(0, 0, 7, 0, 6.29); g.fill();
    } else if (p.kind === 'shrine') {
      g.fillStyle = '#4a3a2a'; g.fillRect(-12, -4, 24, 8);
      g.fillStyle = '#ff9a3d'; g.beginPath(); g.arc(0, -10, 4, 0, 6.29); g.fill();
    }
    g.restore();
  }
  // Chests.
  for (const c of G.world.chests) {
    const x = c.x - cam.x, y = c.y - cam.y;
    g.fillStyle = c.opened ? '#4a3820' : '#8a6a34';
    g.fillRect(x - 16, y - 10, 32, 20);
    g.fillStyle = '#5a4218'; g.fillRect(x - 16, y - 2, 32, 4);
    if (!c.opened) { g.fillStyle = '#ffd27a'; g.fillRect(x - 3, y - 6, 6, 8); }
    if (!c.opened) txt(g, 'TREASURE CHEST', x, y - 26, 13, '#ffd27a', 'center');
  }
  // Relic.
  const r = G.world.relic;
  if (!r.taken) {
    const x = r.x - cam.x, y = r.y - cam.y;
    const pulse = 1 + Math.sin(G.time * 3) * 0.15;
    g.fillStyle = 'rgba(255,80,80,0.25)';
    g.beginPath(); g.arc(x, y, 26 * pulse, 0, 6.29); g.fill();
    g.fillStyle = '#ff5a5a';
    g.beginPath(); g.arc(x, y, 11 * pulse, 0, 6.29); g.fill();
    g.fillStyle = '#ffd2d2'; g.beginPath(); g.arc(x - 3, y - 3, 4, 0, 6.29); g.fill();
    txt(g, 'HEART OF THE MARSH', x, y - 36, 14, '#ff9a9a', 'center');
  }
}

function drawResources(G) {
  const g = G.ctx, cam = G.camera;
  for (const r of G.world.resources) {
    if (r.hp <= 0) continue;
    const x = r.x - cam.x, y = r.y - cam.y;
    if (x < -60 || x > VIEW_W + 60 || y < -60 || y > VIEW_H + 60) continue;
    if (r.kind === 'tree') {
      const sway = Math.sin(G.time * 1.2 + r.sway) * 3;
      g.strokeStyle = '#2a1a0c'; g.lineWidth = 7;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + sway, y - 34); g.stroke();
      g.fillStyle = '#3d2c14';
      g.beginPath(); g.moveTo(x + sway - 16, y - 30); g.lineTo(x + sway, y - 62); g.lineTo(x + sway + 16, y - 30); g.fill();
      g.fillStyle = '#55401e';
      g.beginPath(); g.moveTo(x + sway - 11, y - 46); g.lineTo(x + sway, y - 68); g.lineTo(x + sway + 11, y - 46); g.fill();
    } else if (r.kind === 'rock') {
      g.fillStyle = '#7a7568'; g.beginPath(); g.arc(x, y - 6, 14, 0, 6.29); g.fill();
      g.fillStyle = '#9a9484'; g.beginPath(); g.arc(x - 4, y - 10, 7, 0, 6.29); g.fill();
    } else if (r.kind === 'bush') {
      g.fillStyle = '#2c4a22'; g.beginPath(); g.arc(x, y - 6, 15, 0, 6.29); g.fill();
      g.fillStyle = '#c94a6a';
      for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x - 8 + i * 8, y - 12 + (i % 2) * 6, 3.5, 0, 6.29); g.fill(); }
    } else {
      g.strokeStyle = '#8a7a3a'; g.lineWidth = 2;
      for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * 6, y); g.lineTo(x + i * 6 + 3, y - 16); g.stroke(); }
    }
  }
}

function drawBuildings(G) {
  const g = G.ctx, cam = G.camera;
  for (const b of G.buildings) {
    const x = b.x - cam.x, y = b.y - cam.y;
    if (b.kind === 'wall') {
      g.fillStyle = '#6b4a26'; g.fillRect(x - 22, y - 18, 44, 26);
      g.strokeStyle = '#3a2412'; g.lineWidth = 2;
      for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * 14, y - 18); g.lineTo(x + i * 14, y + 8); g.stroke(); }
      if (b.hp < 40) { g.fillStyle = '#ff6a4a'; g.fillRect(x - 22, y - 24, 44 * (b.hp / 40), 4); }
      continue;
    }
    if (b.kind === 'spikes') {
      g.fillStyle = '#8a6a3a';
      for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * 9 - 4, y + 6); g.lineTo(x + i * 9, y - 16); g.lineTo(x + i * 9 + 4, y + 6); g.fill(); }
      continue;
    }
    // Fire structures: stone ring + flame.
    g.fillStyle = '#6a655c';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.29;
      g.beginPath(); g.arc(x + Math.cos(a) * 18, y + Math.sin(a) * 12, 5, 0, 6.29); g.fill();
    }
    const fl = 1 + Math.sin(b.flick) * 0.18;
    const fh = b.kind === 'beacon' ? 34 : b.kind === 'furnace' ? 26 : 20;
    g.fillStyle = '#ff7a1e';
    g.beginPath(); g.moveTo(x - 9 * fl, y); g.quadraticCurveTo(x - 4, y - fh * fl, x, y - fh * 1.3 * fl); g.quadraticCurveTo(x + 4, y - fh * fl, x + 9 * fl, y); g.fill();
    g.fillStyle = '#ffd23d';
    g.beginPath(); g.moveTo(x - 5 * fl, y); g.quadraticCurveTo(x - 2, y - fh * 0.7 * fl, x, y - fh * 0.9 * fl); g.quadraticCurveTo(x + 2, y - fh * 0.7 * fl, x + 5 * fl, y); g.fill();
    if (b.kind === 'beacon') { g.fillStyle = '#5a3a1e'; g.fillRect(x - 4, y + 2, 8, 16); }
    if (b.kind === 'furnace') { g.fillStyle = '#7a7568'; g.fillRect(x - 22, y - 4, 8, 12); g.fillRect(x + 14, y - 4, 8, 12); }
    const label = b.kind === 'campfire' ? 'CAMPFIRE' : b.kind === 'furnace' ? 'FURNACE' : 'BEACON TOWER';
    txt(g, label, x, y - fh - 22, 13, '#ffb14d', 'center');
  }
}

function drawPigs(G) {
  const g = G.ctx, cam = G.camera;
  for (const pig of G.pigs) {
    if (pig.hp <= 0) continue;
    const x = pig.x - cam.x, y = pig.y - cam.y;
    const bob = Math.sin(pig.graze * 4) * 1.5;
    g.fillStyle = '#8a7a72';
    g.beginPath(); g.ellipse(x, y + bob, 18, 11, 0, 0, 6.29); g.fill();
    g.beginPath(); g.arc(x + pig.dir * 18, y - 2 + bob, 8, 0, 6.29); g.fill();
    g.fillStyle = '#c9a89a'; g.beginPath(); g.arc(x + pig.dir * 24, y - 2 + bob, 4, 0, 6.29); g.fill();
    g.fillStyle = '#1a1712'; g.beginPath(); g.arc(x + pig.dir * 20, y - 5 + bob, 1.8, 0, 6.29); g.fill();
    g.strokeStyle = '#6a5a52'; g.lineWidth = 3;
    for (const lx of [-10, 10]) { g.beginPath(); g.moveTo(x + lx, y + 8 + bob); g.lineTo(x + lx, y + 14); g.stroke(); }
    txt(g, 'ASH BOAR', x, y - 26, 12, '#d8c8b8', 'center');
  }
}

function drawPlayer(G) {
  const g = G.ctx, cam = G.camera, p = G.player;
  const x = p.x - cam.x, y = p.y - cam.y;
  const walk = p.moving ? Math.sin(G.time * 10) * 3 : 0;
  if (p.hurtT > 0 && Math.floor(G.time * 12) % 2 === 0) g.globalAlpha = 0.5;
  // Cloak.
  g.fillStyle = '#7a4a2a';
  g.beginPath(); g.moveTo(x - 12, y + 14); g.lineTo(x, y - 16 + walk * 0.3); g.lineTo(x + 12, y + 14); g.closePath(); g.fill();
  g.fillStyle = '#a86a3a'; g.fillRect(x - 8, y - 2, 16, 10);
  // Hooded head.
  g.fillStyle = '#5a3a22'; g.beginPath(); g.arc(x, y - 18, 9, 0, 6.29); g.fill();
  g.fillStyle = '#f0d0a0'; g.beginPath(); g.arc(x + p.dir * 3, y - 18, 5, 0, 6.29); g.fill();
  // Spear.
  if (p.spear > 0) {
    const sw = p.swingT > 0 ? Math.sin((0.28 - p.swingT) / 0.28 * Math.PI) * 1.2 : 0;
    g.strokeStyle = p.spear === 2 ? '#c9b18a' : '#8a6a3a'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(x + p.dir * 6, y + 6);
    g.lineTo(x + p.dir * 26, y - 26 - sw * 18); g.stroke();
    g.fillStyle = '#d8d8d8';
    g.beginPath(); g.moveTo(x + p.dir * 26, y - 26 - sw * 18); g.lineTo(x + p.dir * 32, y - 20 - sw * 18); g.lineTo(x + p.dir * 26, y - 14 - sw * 18); g.fill();
  }
  // Torch flame.
  if (p.torch > 0) {
    g.fillStyle = '#ff9a1e';
    g.beginPath(); g.arc(x - p.dir * 16, y - 8 - Math.sin(G.time * 6) * 2, 5, 0, 6.29); g.fill();
    g.fillStyle = '#ffd23d'; g.beginPath(); g.arc(x - p.dir * 16, y - 8, 2.5, 0, 6.29); g.fill();
  }
  g.globalAlpha = 1;
  txt(g, 'ARU', x, y - 34, 14, '#ffe9c8', 'center');
  // Placement ghost.
  if (G.placing) {
    const mx = G.input.mouse.x, my = G.input.mouse.y;
    g.strokeStyle = '#ffd27a'; g.lineWidth = 2; g.setLineDash([6, 4]);
    g.beginPath(); g.arc(mx, my, 22, 0, 6.29); g.stroke(); g.setLineDash([]);
    txt(g, `Click to place — ${G.placing} (Esc to cancel)`, mx, my - 32, 14, '#ffd27a', 'center');
  }
}

function drawShadows(G) {
  const g = G.ctx, cam = G.camera;
  for (const s of G.shadows) {
    const x = s.x - cam.x, y = s.y - cam.y;
    const wob = Math.sin(s.wob) * 4;
    g.fillStyle = 'rgba(8,8,18,0.92)';
    g.beginPath();
    g.ellipse(x, y, 20 + wob, 26 - wob * 0.5, 0, 0, 6.29); g.fill();
    g.beginPath(); g.arc(x - 8, y + 18, 7, 0, 6.29); g.fill();
    g.beginPath(); g.arc(x + 9, y + 18, 7, 0, 6.29); g.fill();
    // Pale eyes.
    g.fillStyle = '#cfe0ff';
    g.beginPath(); g.arc(x - 6, y - 6, 3, 0, 6.29); g.fill();
    g.beginPath(); g.arc(x + 6, y - 6, 3, 0, 6.29); g.fill();
    g.fillStyle = '#1a1a2a';
    g.beginPath(); g.arc(x - 6, y - 6, 1.4, 0, 6.29); g.fill();
    g.beginPath(); g.arc(x + 6, y - 6, 1.4, 0, 6.29); g.fill();
    txt(g, s.state === 'flee' ? 'SHADOW FLEES' : s.state === 'stalk' ? 'SHADOW STALKS' : 'SHADOW', x, y - 36, 13, '#b9c8ff', 'center');
  }
}

function drawBirds(G) {
  const g = G.ctx, cam = G.camera;
  g.strokeStyle = '#e8dcc0'; g.lineWidth = 2.5;
  for (const b of G.birds) {
    const x = b.x - cam.x, y = b.y - cam.y;
    if (x < -20 || x > VIEW_W + 20) continue;
    const f = Math.sin(b.flap) * 6;
    g.beginPath(); g.moveTo(x - 11, y - f); g.quadraticCurveTo(x, y + 3, x + 11, y - f); g.stroke();
  }
  const near = G.birds.find((b) => Math.abs(b.x - cam.x - 400) < 400);
  if (near) txt(g, 'ASH CRANE', near.x - cam.x, near.y - cam.y - 20, 12, '#e8dcc0', 'center');
}

function drawFx(G) {
  const g = G.ctx, cam = G.camera;
  for (const e of G.fx.embers) {
    g.fillStyle = `rgba(255,${140 + Math.floor(Math.random() * 60)},40,${clamp(e.life, 0, 1)})`;
    g.beginPath(); g.arc(e.x - cam.x, e.y - cam.y, e.size, 0, 6.29); g.fill();
  }
  for (const p of G.fx.particles) {
    g.fillStyle = p.color; g.globalAlpha = clamp(p.life / p.max, 0, 1);
    g.fillRect(p.x - cam.x - p.size / 2, p.y - cam.y - p.size / 2, p.size, p.size);
  }
  g.globalAlpha = 1;
  for (const s of G.fx.slashes) {
    g.strokeStyle = `rgba(255,240,200,${s.life / 0.22})`; g.lineWidth = 5;
    g.beginPath(); g.arc(s.x - cam.x, s.y - cam.y, 34, s.dir > 0 ? -1 : Math.PI - 1, s.dir > 0 ? 1 : Math.PI + 1); g.stroke();
  }
  for (const p of G.fx.popups) txt(g, p.text, p.x - cam.x, p.y - cam.y, 16, p.color, 'center');
}

function drawWeather(G) {
  const g = G.ctx;
  g.fillStyle = 'rgba(200,190,170,0.55)';
  for (const a of G.weather.ash) { g.fillRect(a.x, a.y, a.s, a.s); }
}

let lightCanvas = null;
function drawLighting(G) {
  const g = G.ctx, cam = G.camera;
  const dark = (1 - lightLevel(G.time)) * 0.86;
  if (dark <= 0.02) return;
  // Darkness lives on its own offscreen canvas: punching light holes in it
  // must never erase the world underneath (that was the old bug).
  if (!lightCanvas) lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW_W; lightCanvas.height = VIEW_H;
  const lg = lightCanvas.getContext('2d');
  lg.clearRect(0, 0, VIEW_W, VIEW_H);
  lg.fillStyle = `rgba(4,6,18,${dark})`;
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
  hole(p.x - cam.x, p.y - cam.y, p.torch > 0 ? 120 : 70);
  for (const b of G.buildings) {
    if (b.kind === 'campfire') hole(b.x - cam.x, b.y - cam.y, 180);
    if (b.kind === 'furnace') hole(b.x - cam.x, b.y - cam.y, 230);
    if (b.kind === 'beacon') hole(b.x - cam.x, b.y - cam.y, 350);
  }
  lg.globalCompositeOperation = 'source-over';
  g.drawImage(lightCanvas, 0, 0);
  // Warm tint around fires.
  g.globalCompositeOperation = 'lighter';
  for (const b of G.buildings) {
    if (b.kind === 'campfire' || b.kind === 'furnace' || b.kind === 'beacon') {
      const r = b.kind === 'beacon' ? 300 : b.kind === 'furnace' ? 200 : 150;
      const gr = g.createRadialGradient(b.x - cam.x, b.y - cam.y, 10, b.x - cam.x, b.y - cam.y, r);
      gr.addColorStop(0, 'rgba(255,140,40,0.20)'); gr.addColorStop(1, 'rgba(255,140,40,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(b.x - cam.x, b.y - cam.y, r, 0, 6.29); g.fill();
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
    const y = 40 + i * 90 + Math.sin(G.time * 0.3 + i) * 12;
    g.fillRect(0, y, VIEW_W, 34);
  }
}

export function drawHud(G) {
  const g = G.ctx, p = G.player;
  const day = dayNumber(G.time);
  // Top bar: phase + day progress.
  g.fillStyle = 'rgba(12,10,8,0.82)';
  g.fillRect(10, 10, 420, 34);
  g.strokeStyle = '#8a6a3a'; g.lineWidth = 2; g.strokeRect(10, 10, 420, 34);
  txt(g, phaseLabel(G.time), 22, 27, 19, '#ffd27a', 'left');
  g.fillStyle = '#3a2c1e'; g.fillRect(10, 44, 420, 5);
  g.fillStyle = '#ffb14d'; g.fillRect(10, 44, 420 * timeBar(G.time), 5);
  // Bars: HP / hunger / stamina, big and bold.
  bar(g, 10, 58, 300, 22, p.hp / 100, '#c93a2a', `HP ${Math.ceil(p.hp)}`);
  bar(g, 10, 86, 300, 20, p.hunger / 100, '#e8a13a', `HUNGER ${Math.ceil(p.hunger)}`);
  bar(g, 10, 112, 300, 16, p.stamina / 100, '#7ab86a', `STAMINA ${Math.ceil(p.stamina)}`);
  // Fear arc, top centre.
  const fx0 = VIEW_W / 2, fy0 = 30;
  g.fillStyle = 'rgba(12,10,8,0.82)';
  g.beginPath(); g.arc(fx0, fy0, 30, 0, 6.29); g.fill();
  g.strokeStyle = '#3a2c1e'; g.lineWidth = 7;
  g.beginPath(); g.arc(fx0, fy0, 24, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
  g.strokeStyle = G.fear > 55 ? '#ff3a2a' : '#c96a3a'; g.lineWidth = 7;
  g.beginPath(); g.arc(fx0, fy0, 24, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * (G.fear / 100))); g.stroke();
  txt(g, 'FEAR', fx0, fy0 - 2, 13, '#ff9a7a', 'center');
  txt(g, fearLabel(G.fear), fx0, fy0 + 14, 11, '#ffb0a0', 'center');
  // Goal line under the bars.
  const goal = DAY_GOALS[Math.min(day - 1, DAY_GOALS.length - 1)];
  const done = (day === 1 && G.goalsDone.has('campfire')) || (day === 2 && G.goalsDone.has('wall'));
  txt(g, `GOAL: ${goal}${done ? '  ✓ DONE' : ''}`, 12, 152, 16, done ? '#a8e6a1' : '#ffe9a8', 'left');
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
    if (arrow.x > VIEW_W / 2) txt(g, `${arrow.label} ${arrow.dist}m`, arrow.x - 26, arrow.y, 14, '#ffd27a', 'right');
    else txt(g, `${arrow.label} ${arrow.dist}m`, arrow.x + 26, arrow.y, 14, '#ffd27a', 'left');
  }
  // Hotbar / inventory, bottom left.
  const items = [
    { k: 'wood', n: p.inv.wood, c: '#a8763e', s: 'WOOD', key: '' },
    { k: 'stone', n: p.inv.stone, c: '#9a9484', s: 'STONE', key: '' },
    { k: 'berry', n: p.inv.berry, c: '#c94a6a', s: 'BERRIES', key: '1' },
    { k: 'fiber', n: p.inv.fiber, c: '#8a7a3a', s: 'FIBER', key: '' },
    { k: 'rawMeat', n: p.inv.rawMeat, c: '#d88a7a', s: 'RAW MEAT', key: '' },
    { k: 'meat', n: p.inv.meat, c: '#e8a13a', s: 'ROAST MEAT', key: '3' },
  ];
  items.forEach((it, i) => {
    const x = 12 + i * 62, y = VIEW_H - 66;
    g.fillStyle = 'rgba(12,10,8,0.88)'; g.fillRect(x, y, 56, 56);
    g.strokeStyle = '#8a6a3a'; g.lineWidth = 2; g.strokeRect(x, y, 56, 56);
    g.fillStyle = it.c; g.fillRect(x + 16, y + 8, 24, 24);
    txt(g, String(it.n), x + 28, y + 20, 20, '#fff', 'center');
    txt(g, it.s, x + 28, y + 44, 9, '#e8dcc0', 'center');
    if (it.key) txt(g, `[${it.key}]`, x + 28, y - 8, 11, '#b8a888', 'center');
  });
  // Spear + torch status next to hotbar, clear of the goal-arrow label.
  txt(g, p.spear === 2 ? 'EMBER SPEAR' : p.spear === 1 ? 'STONE SPEAR' : 'NO SPEAR — press Q', 700, VIEW_H - 44, 16, p.spear ? '#ffe9a8' : '#ff9a7a', 'left');
  txt(g, p.torch ? 'TORCH LIT' : 'NO TORCH', 700, VIEW_H - 22, 16, p.torch ? '#ffd27a' : '#b8a888', 'left');
  if (p.hasRelic) txt(g, '♦ HEART OF THE MARSH — Shadows slowed', 920, VIEW_H - 44, 16, '#ff9a9a', 'left');
  // Rotating tip, bottom right.
  const tip = TIPS[Math.floor(G.time / 6) % TIPS.length];
  txt(g, `TIP: ${tip}`, VIEW_W - 12, VIEW_H - 14, 14, '#c9b896', 'right');
  // Nearby object label.
  const near = nearestLabel(G);
  if (near) txt(g, near, VIEW_W / 2, VIEW_H - 84, 17, '#ffe9a8', 'center');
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

function drawCrafting(G) {
  const g = G.ctx, c = G.crafting;
  g.fillStyle = 'rgba(8,6,4,0.72)'; g.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 300, y = 60, w = 680, h = 340;
  g.fillStyle = '#1c1712'; g.fillRect(x, y, w, h);
  g.strokeStyle = '#ffb14d'; g.lineWidth = 3; g.strokeRect(x, y, w, h);
  txt(g, 'CRAFTING — RAWA ABU', x + 24, y + 28, 22, '#ffd27a', 'left');
  txt(g, 'Q close · W/S select · Enter craft', x + w - 24, y + 28, 14, '#b8a888', 'right');
  TABS.forEach((t, i) => {
    const tx = x + 24 + i * 150, ty = y + 58;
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
    const ry = y + 108 + i * 40;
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
  txt(g, 'ARU FALLS IN RAWA ABU', VIEW_W / 2, 140, 36, '#ff6a5a', 'center');
  const s = G.deathStats || { day: 1, time: 0, gathered: 0, crafted: 0, shadowsDriven: 0, pigsHunted: 0 };
  txt(g, `Survived to Day ${s.day}  ·  ${s.time} seconds in the marsh`, VIEW_W / 2, 190, 20, '#ffe9a8', 'center');
  txt(g, `Gathered: ${s.gathered}  ·  Crafted: ${s.crafted}  ·  Shadows driven off: ${s.shadowsDriven}  ·  Boars hunted: ${s.pigsHunted}`, VIEW_W / 2, 224, 18, '#d8c8b8', 'center');
  txt(g, 'The marsh never sleeps. Try again — press R', VIEW_W / 2, 268, 18, '#b8a888', 'center');
  txt(g, '[ R ]  TRY AGAIN', VIEW_W / 2, 316, 24, '#ffd27a', 'center');
}

function drawTitle(G) {
  const g = G.ctx;
  g.fillStyle = 'rgba(8,6,4,0.78)'; g.fillRect(0, 0, VIEW_W, VIEW_H);
  txt(g, 'RAWA ABU', VIEW_W / 2, 110, 58, '#ffb14d', 'center');
  txt(g, 'The last survivor in the foggy marsh after the eruption', VIEW_W / 2, 156, 20, '#e8dcc0', 'center');
  txt(g, 'Gather wood, stone, berries & fiber. Craft a torch & campfire before dusk.', VIEW_W / 2, 196, 17, '#d8c8b8', 'center');
  txt(g, 'The night belongs to the Shadows — they fear fire, but cannot be killed.', VIEW_W / 2, 222, 17, '#d8c8b8', 'center');
  txt(g, 'WASD move · Shift sprint · E gather · Space/click attack · Q craft · F build', VIEW_W / 2, 262, 16, '#b8a888', 'center');
  txt(g, 'CLICK / PRESS ANY KEY TO START', VIEW_W / 2, 316, 22, '#ffd27a', 'center');
}
