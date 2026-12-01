// sprites.js — extruded sprites for the 2.5D render. Every sprite is drawn
// in projected space (the zoom lives on the canvas transform) as a vertical
// body: a dark front face plus a lighter top, standing on its own sun
// shadow. All art is original, drawn from shapes; no images, no libraries.
import { sunShadow } from './projection.js';

function sun(g, x, y, w, time) {
  const s = sunShadow(time);
  g.fillStyle = `rgba(10,8,4,${s.alpha})`;
  g.beginPath();
  g.ellipse(x + s.dx, y + s.dy, (w * s.len) / 2 + 4, w * 0.28, 0, 0, 6.29);
  g.fill();
}

// --- Resources ------------------------------------------------------------

export function drawTree(g, x, y, sway, time) {
  sun(g, x, y, 26, time);
  const sw = Math.sin(time * 1.2 + sway) * 3;
  // Trunk: tall, dark front.
  g.fillStyle = '#2a1a0c';
  g.fillRect(x - 3, y - 30, 6, 30);
  // Canopy: three stacked ellipses, top lightest — a burnt pine.
  g.fillStyle = '#2c2410';
  g.beginPath(); g.ellipse(x + sw, y - 34, 20, 12, 0, 0, 6.29); g.fill();
  g.fillStyle = '#3d2c14';
  g.beginPath(); g.ellipse(x + sw, y - 48, 16, 11, 0, 0, 6.29); g.fill();
  g.fillStyle = '#55401e';
  g.beginPath(); g.ellipse(x + sw, y - 60, 11, 9, 0, 0, 6.29); g.fill();
  // Ember flecks in the canopy catch the light.
  g.fillStyle = 'rgba(255,150,60,0.5)';
  g.beginPath(); g.arc(x + sw - 6, y - 52, 1.6, 0, 6.29); g.fill();
  g.beginPath(); g.arc(x + sw + 7, y - 40, 1.6, 0, 6.29); g.fill();
}

export function drawRock(g, x, y, time) {
  sun(g, x, y, 22, time);
  g.fillStyle = '#6a655a';
  g.beginPath(); g.ellipse(x, y - 5, 16, 10, 0, 0, 6.29); g.fill();
  g.fillStyle = '#9a9484';
  g.beginPath(); g.ellipse(x - 4, y - 10, 9, 6, 0, 0, 6.29); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.14)';
  g.beginPath(); g.ellipse(x - 6, y - 12, 4, 2.5, -0.4, 0, 6.29); g.fill();
}

export function drawBush(g, x, y, time) {
  sun(g, x, y, 20, time);
  g.fillStyle = '#243d1c';
  g.beginPath(); g.ellipse(x, y - 6, 17, 10, 0, 0, 6.29); g.fill();
  g.fillStyle = '#2c4a22';
  g.beginPath(); g.ellipse(x - 5, y - 10, 11, 8, 0, 0, 6.29); g.fill();
  g.fillStyle = '#d93a5a';
  for (let i = 0; i < 3; i++) {
    g.beginPath(); g.arc(x - 9 + i * 9, y - 14 + (i % 2) * 6, 3.5, 0, 6.29); g.fill();
  }
}

export function drawGrass(g, x, y, time) {
  sun(g, x, y, 8, time);
  g.strokeStyle = '#8a7a3a'; g.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    g.beginPath(); g.moveTo(x + i * 6, y); g.lineTo(x + i * 6 + 3, y - 16); g.stroke();
  }
}

// --- Buildings ------------------------------------------------------------

export function drawWall(g, x, y, hp, time) {
  sun(g, x, y, 40, time);
  // Front face dark, top face lighter: a real wooden palisade, 26 tall.
  g.fillStyle = '#4a3018';
  g.fillRect(x - 22, y - 22, 44, 24);
  g.fillStyle = '#6b4a26';
  g.fillRect(x - 22, y - 26, 44, 6);
  g.strokeStyle = '#2c1c0c'; g.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    g.beginPath(); g.moveTo(x + i * 14, y - 26); g.lineTo(x + i * 14, y + 2); g.stroke();
  }
  // Log ends on top.
  g.fillStyle = '#8a6a3a';
  for (let i = -1; i <= 1; i++) { g.beginPath(); g.arc(x + i * 14, y - 26, 3, 0, 6.29); g.fill(); }
  if (hp < 40) { g.fillStyle = '#ff6a4a'; g.fillRect(x - 22, y - 32, 44 * (hp / 40), 4); }
}

export function drawSpikes(g, x, y, time) {
  sun(g, x, y, 40, time);
  g.fillStyle = '#6b4a26';
  for (let i = -2; i <= 2; i++) {
    g.beginPath(); g.moveTo(x + i * 9 - 4, y + 4); g.lineTo(x + i * 9, y - 18); g.lineTo(x + i * 9 + 4, y + 4); g.fill();
  }
  g.fillStyle = '#a8845a';
  for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(x + i * 9, y - 18, 1.6, 0, 6.29); g.fill(); }
}

function fireRing(g, x, y) {
  g.fillStyle = '#6a655c';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.29;
    g.beginPath(); g.arc(x + Math.cos(a) * 18, y + Math.sin(a) * 11, 5, 0, 6.29); g.fill();
  }
}

function flame(g, x, y, h, flick) {
  const fl = 1 + Math.sin(flick) * 0.18;
  g.fillStyle = '#ff7a1e';
  g.beginPath();
  g.moveTo(x - 9 * fl, y); g.quadraticCurveTo(x - 4, y - h * fl, x, y - h * 1.3 * fl);
  g.quadraticCurveTo(x + 4, y - h * fl, x + 9 * fl, y); g.fill();
  g.fillStyle = '#ffd23d';
  g.beginPath();
  g.moveTo(x - 5 * fl, y); g.quadraticCurveTo(x - 2, y - h * 0.7 * fl, x, y - h * 0.9 * fl);
  g.quadraticCurveTo(x + 2, y - h * 0.7 * fl, x + 5 * fl, y); g.fill();
}

export function drawCampfire(g, x, y, flick, time) {
  sun(g, x, y, 36, time);
  fireRing(g, x, y);
  flame(g, x, y, 20, flick);
}

export function drawFurnace(g, x, y, flick, time) {
  sun(g, x, y, 44, time);
  // Stone box: dark front, light top, ember mouth.
  g.fillStyle = '#5a554e';
  g.fillRect(x - 24, y - 26, 48, 28);
  g.fillStyle = '#8a8478';
  g.fillRect(x - 24, y - 30, 48, 6);
  g.fillStyle = '#3a352e';
  g.fillRect(x - 10, y - 12, 20, 12);
  flame(g, x, y - 8, 14, flick);
  g.fillStyle = '#ff7a1e';
  g.beginPath(); g.arc(x, y - 8, 4, 0, 6.29); g.fill();
}

export function drawBeacon(g, x, y, flick, time) {
  sun(g, x, y, 30, time);
  // Timber tower, 70 tall: dark legs, cross-braces, lit brazier on top.
  g.strokeStyle = '#3a2412'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(x - 12, y); g.lineTo(x - 6, y - 62); g.stroke();
  g.beginPath(); g.moveTo(x + 12, y); g.lineTo(x + 6, y - 62); g.stroke();
  g.strokeStyle = '#5a3a1e'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(x - 10, y - 20); g.lineTo(x + 10, y - 42); g.stroke();
  g.beginPath(); g.moveTo(x + 10, y - 20); g.lineTo(x - 10, y - 42); g.stroke();
  g.fillStyle = '#6a655c';
  g.fillRect(x - 14, y - 68, 28, 8);
  flame(g, x, y - 66, 22, flick);
}

// --- Props ----------------------------------------------------------------

export function drawChest(g, x, y, opened, time) {
  sun(g, x, y, 30, time);
  g.fillStyle = opened ? '#4a3820' : '#8a6a34';
  g.fillRect(x - 16, y - 18, 32, 20);
  g.fillStyle = '#6b4f22';
  g.fillRect(x - 16, y - 22, 32, 5);
  g.fillStyle = '#5a4218'; g.fillRect(x - 16, y - 8, 32, 4);
  if (!opened) { g.fillStyle = '#ffd27a'; g.fillRect(x - 3, y - 14, 6, 8); }
}

export function drawRelic(g, x, y, time) {
  sun(g, x, y, 20, time);
  const pulse = 1 + Math.sin(time * 3) * 0.15;
  g.fillStyle = 'rgba(255,80,80,0.25)';
  g.beginPath(); g.arc(x, y - 6, 26 * pulse, 0, 6.29); g.fill();
  g.fillStyle = '#ff5a5a';
  g.beginPath(); g.arc(x, y - 10, 11 * pulse, 0, 6.29); g.fill();
  g.fillStyle = '#ffd2d2';
  g.beginPath(); g.arc(x - 3, y - 13, 4, 0, 6.29); g.fill();
}

export function drawProp(g, p, time) {
  const x = p.x, y = p.y;
  sun(g, x, y, 18, time);
  g.save(); g.translate(x, y); g.rotate(p.rot * 0.1);
  if (p.kind === 'skull' || p.kind === 'bones') {
    g.fillStyle = '#ddd6c0';
    g.beginPath(); g.arc(0, -4, 10, 0, 6.29); g.fill();
    g.fillStyle = '#1a1712'; g.fillRect(-6, -7, 4, 4); g.fillRect(2, -7, 4, 4);
    if (p.kind === 'bones') {
      g.strokeStyle = '#ddd6c0'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(-14, 6); g.lineTo(14, -8); g.moveTo(-12, -10); g.lineTo(12, 8); g.stroke();
    }
  } else if (p.kind === 'menhir') {
    g.fillStyle = '#4a4a42'; g.fillRect(-9, -30, 18, 32);
    g.fillStyle = '#5a5a52'; g.fillRect(-9, -30, 18, 6);
    g.fillStyle = '#6a8a4a'; g.fillRect(-9, -30, 18, 8);
    g.fillStyle = '#6a6a60'; g.fillRect(-9, -12, 18, 3);
  } else if (p.kind === 'raft') {
    g.fillStyle = '#6b4a26'; g.fillRect(-26, -8, 52, 12);
    g.fillStyle = '#8a6a3a'; g.fillRect(-26, -10, 52, 3);
    g.strokeStyle = '#4a3018'; g.lineWidth = 2;
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 16, -10); g.lineTo(i * 16, 4); g.stroke(); }
  } else if (p.kind === 'cart') {
    g.strokeStyle = '#7a5a34'; g.lineWidth = 4;
    g.beginPath(); g.arc(-8, 0, 11, 0, 6.29); g.stroke();
    g.beginPath(); g.moveTo(-8, 0); g.lineTo(16, -12); g.stroke();
    g.fillStyle = '#5a3a1e'; g.fillRect(4, -14, 18, 5);
  } else if (p.kind === 'sign') {
    g.fillStyle = '#5a3a1e'; g.fillRect(-2, -16, 4, 28);
    g.fillStyle = '#8a6a3a'; g.fillRect(-22, -30, 44, 16);
    g.fillStyle = '#2a1a08'; g.font = 'bold 9px Georgia'; g.textAlign = 'center'; g.fillText('BEWARE', 0, -25); g.fillText('THE NIGHT', 0, -17);
  } else if (p.kind === 'stump') {
    g.fillStyle = '#3a2412'; g.beginPath(); g.ellipse(0, 0, 11, 5, 0, 0, 6.29); g.fill();
    g.fillStyle = '#5a3a1e'; g.beginPath(); g.ellipse(0, -2, 8, 4, 0, 0, 6.29); g.fill();
  } else if (p.kind === 'shrine') {
    g.fillStyle = '#4a3a2a'; g.fillRect(-12, -6, 24, 8);
    g.fillStyle = '#ff9a3d'; g.beginPath(); g.arc(0, -12, 4, 0, 6.29); g.fill();
  }
  g.restore();
}

// --- Creatures ------------------------------------------------------------

export function drawPig(g, pig, time) {
  const x = pig.x, y = pig.y;
  sun(g, x, y, 30, time);
  const bob = Math.sin(pig.graze * 4) * 1.5;
  const legPh = Math.sin(pig.graze * 6);
  // Four legs: far pair darker, near pair lighter, swinging with the gait.
  g.strokeStyle = '#4a3a34'; g.lineWidth = 3;
  for (const lx of [-8, 8]) {
    g.beginPath(); g.moveTo(x + lx, y - 2 + bob); g.lineTo(x + lx + legPh * 2, y + 6); g.stroke();
  }
  g.strokeStyle = '#6a5a52'; g.lineWidth = 3.5;
  for (const lx of [-11, 11]) {
    g.beginPath(); g.moveTo(x + lx, y - 2 + bob); g.lineTo(x + lx - legPh * 3, y + 6); g.stroke();
  }
  // Body, bristled back, head, snout.
  g.fillStyle = '#6a5a52';
  g.beginPath(); g.ellipse(x, y - 8 + bob, 18, 11, 0, 0, 6.29); g.fill();
  g.fillStyle = '#8a7a72';
  g.beginPath(); g.ellipse(x, y - 12 + bob, 17, 9, 0, 0, 6.29); g.fill();
  g.beginPath(); g.arc(x + pig.dir * 18, y - 14 + bob, 8, 0, 6.29); g.fill();
  g.fillStyle = '#c9a89a'; g.beginPath(); g.arc(x + pig.dir * 24, y - 13 + bob, 4, 0, 6.29); g.fill();
  g.fillStyle = '#1a1712'; g.beginPath(); g.arc(x + pig.dir * 20, y - 17 + bob, 1.8, 0, 6.29); g.fill();
  // Tusks: two white points at the snout.
  g.fillStyle = '#e8e0cc';
  g.beginPath(); g.moveTo(x + pig.dir * 22, y - 10 + bob); g.lineTo(x + pig.dir * 28, y - 16 + bob); g.lineTo(x + pig.dir * 26, y - 9 + bob); g.fill();
  g.beginPath(); g.moveTo(x + pig.dir * 20, y - 8 + bob); g.lineTo(x + pig.dir * 26, y - 13 + bob); g.lineTo(x + pig.dir * 24, y - 7 + bob); g.fill();
  // Bristles along the back.
  g.strokeStyle = '#4a3a34'; g.lineWidth = 2;
  for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * 8, y - 16 + bob); g.lineTo(x + i * 8, y - 22 + bob); g.stroke(); }
  // Breath puffs from the snout while grazing.
  if (pig.graze > 0) {
    const ba = 0.22 + 0.15 * Math.sin(time * 2 + pig.x * 0.01);
    g.fillStyle = `rgba(230,230,230,${Math.max(0.05, ba)})`;
    g.beginPath(); g.arc(x + pig.dir * 30, y - 16 + bob, 3, 0, 6.29); g.fill();
    g.beginPath(); g.arc(x + pig.dir * 34, y - 18 + bob, 2, 0, 6.29); g.fill();
  }
}

// Aru, the survivor — a flat-shaded layered vector figure, 56px tall in
// projected space (~112px on screen at zoom 2x): head 1/5, body 2/5, legs
// 2/5. Idle breathing, blinking, head turning to the nearest Shadow;
// 6-frame walk; 5-frame tool swing with anticipation; eat and hurt poses;
// rim light on the side facing the nearest fire.
export function drawAru(g, G, p, time) {
  const x = p.x, y = p.y;
  sun(g, x, y, 22, time);
  const moving = p.moving;
  const bob = moving ? -Math.abs(Math.sin(time * 10)) * 2 : 0;
  const breath = Math.sin(time * 2) * 1.2;
  const walkPh = Math.sin(time * 10);
  // Head turns to the nearest Shadow (world coords from G).
  let look = 0;
  let bd = 420;
  for (const s of G.shadows) {
    const d = Math.hypot(s.x - G.player.x, s.y - G.player.y);
    if (d < bd) { bd = d; look = Math.sign(s.x - G.player.x) || p.dir; }
  }
  const faceDx = look !== 0 ? look * 2.5 : p.dir * 1.5;
  // Rim light: orange edge on the side facing the nearest fire.
  let rim = 0;
  let fd = 320;
  for (const b of G.buildings) {
    if (b.kind === 'campfire' || b.kind === 'furnace' || b.kind === 'beacon') {
      const d = Math.hypot(b.x - G.player.x, b.y - G.player.y);
      if (d < fd) { fd = d; rim = Math.sign(b.x - G.player.x) || 1; }
    }
  }
  const blink = (time % 4) < 0.12;
  const hurtFlash = p.hurtT > 0 && Math.floor(time * 12) % 2 === 0;
  // --- Legs (2/5): two trouser legs + shoes, alternating when walking.
  const legSwing = moving ? walkPh * 4 : 0;
  const liftL = moving ? -Math.abs(Math.cos(time * 10)) * 2 : 0;
  const liftR = moving ? -Math.abs(Math.sin(time * 10)) * 2 : 0;
  g.fillStyle = '#2e2118';
  g.fillRect(x - 7 + legSwing * 0.4, y - 22 + liftL + bob, 6, 22 - liftL);
  g.fillRect(x + 1 - legSwing * 0.4, y - 22 + liftR + bob, 6, 22 - liftR);
  g.fillStyle = '#5a3a1e';
  g.fillRect(x - 8 + legSwing * 0.4, y - 4 + liftL + bob, 8, 4);
  g.fillRect(x + 1 - legSwing * 0.4, y - 4 + liftR + bob, 8, 4);
  // --- Back arm (swings opposite the legs).
  const armSwing = moving ? -walkPh * 5 : Math.sin(time * 2) * 1;
  g.strokeStyle = '#5a3418'; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - p.dir * 4, y - 40 + breath + bob);
  g.lineTo(x - p.dir * 10, y - 28 + armSwing + bob); g.stroke();
  // --- Body (2/5): jacket, two tones + belt + scarf.
  g.fillStyle = '#5a3418';
  g.beginPath(); g.moveTo(x - 12, y - 22 + bob); g.lineTo(x - 9, y - 44 + breath + bob); g.lineTo(x + 9, y - 44 + breath + bob); g.lineTo(x + 12, y - 22 + bob); g.closePath(); g.fill();
  g.fillStyle = '#7a4a2a';
  g.beginPath(); g.moveTo(x - 8, y - 22 + bob); g.lineTo(x - 6, y - 44 + breath + bob); g.lineTo(x + 6, y - 44 + breath + bob); g.lineTo(x + 8, y - 22 + bob); g.closePath(); g.fill();
  g.fillStyle = '#a86a3a'; g.fillRect(x - 6, y - 38 + breath + bob, 12, 6);
  g.fillStyle = '#3a2412'; g.fillRect(x - 10, y - 26 + bob, 20, 3);
  // Scarf: red band + tail swaying behind.
  g.fillStyle = '#c94a3a';
  g.fillRect(x - 9, y - 46 + breath + bob, 18, 4);
  const sway = Math.sin(time * 3) * 3 + (moving ? -walkPh * 3 : 0);
  g.beginPath(); g.moveTo(x - p.dir * 7, y - 44 + breath + bob);
  g.lineTo(x - p.dir * 16, y - 38 + sway + bob); g.lineTo(x - p.dir * 13, y - 32 + sway + bob);
  g.lineTo(x - p.dir * 5, y - 42 + breath + bob); g.closePath(); g.fill();
  // --- Front arm + tool (5-frame swing with anticipation, or eating).
  const eating = p.eatT > 0;
  let handX = x + p.dir * 12, handY = y - 30 + bob;
  let toolAngle = -0.5;
  if (eating) {
    handX = x + faceDx; handY = y - 50 + breath + bob;
  } else if (p.swingT > 0) {
    const el = 0.28 - p.swingT; // 0 -> 0.28
    if (el < 0.08) toolAngle = -1.9; // anticipation: raised back
    else if (el < 0.16) toolAngle = -1.9 + (el - 0.08) / 0.08 * 2.6; // strike
    else toolAngle = 0.7 - (el - 0.16) / 0.12 * 0.5; // follow-through
    handX = x + p.dir * 14; handY = y - 34 + bob;
  }
  g.strokeStyle = '#7a4a2a'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(x + p.dir * 4, y - 40 + breath + bob);
  g.lineTo(handX, handY); g.stroke();
  // Tool in hand: ember spear if equipped, hatchet for chopping otherwise.
  if (p.spear > 0) {
    const tx = handX + Math.cos(toolAngle) * 26 * p.dir, ty = handY + Math.sin(toolAngle) * 26;
    g.strokeStyle = p.spear === 2 ? '#c9b18a' : '#8a6a3a'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(handX - p.dir * 6, handY + 8); g.lineTo(tx, ty); g.stroke();
    g.fillStyle = '#d8d8d8';
    g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + p.dir * 6, ty + 6); g.lineTo(tx, ty + 12); g.fill();
  } else if (p.swingT > 0) {
    // Hatchet: short handle + steel head, for chopping wood.
    const tx = handX + Math.cos(toolAngle) * 16 * p.dir, ty = handY + Math.sin(toolAngle) * 16;
    g.strokeStyle = '#6b4a26'; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(handX, handY); g.lineTo(tx, ty); g.stroke();
    g.fillStyle = '#c9c9c9';
    g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + p.dir * 8, ty - 3); g.lineTo(tx + p.dir * 8, ty + 4); g.lineTo(tx, ty + 5); g.fill();
  }
  // Torch flame in the off hand.
  if (p.torch > 0) {
    const tx = x - p.dir * 14, ty = y - 20 - Math.sin(time * 6) * 2 + bob;
    g.fillStyle = '#ff9a1e';
    g.beginPath(); g.arc(tx, ty, 5, 0, 6.29); g.fill();
    g.fillStyle = '#ffd23d'; g.beginPath(); g.arc(tx, ty, 2.5, 0, 6.29); g.fill();
  }
  // --- Head (1/5): hood, two-tone face, eyes + brows, blinking.
  const hy = y - 50 + breath + bob;
  g.fillStyle = '#4a2c18';
  g.beginPath(); g.arc(x + faceDx * 0.4, hy, 9.5, 0, 6.29); g.fill();
  g.fillStyle = '#5a3a22';
  g.beginPath(); g.arc(x + faceDx * 0.4, hy - 1, 8, Math.PI * 0.9, Math.PI * 2.1); g.fill();
  g.fillStyle = '#f0d0a0';
  g.beginPath(); g.arc(x + faceDx, hy + 1, 6, 0, 6.29); g.fill();
  g.fillStyle = '#d8b088';
  g.beginPath(); g.arc(x + faceDx - 2, hy + 2, 4, 0, 6.29); g.fill();
  if (blink) {
    g.strokeStyle = '#2a1a0c'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x + faceDx - 4, hy); g.lineTo(x + faceDx - 1, hy); g.stroke();
    g.beginPath(); g.moveTo(x + faceDx + 2, hy); g.lineTo(x + faceDx + 5, hy); g.stroke();
  } else {
    g.fillStyle = '#1a1210';
    g.beginPath(); g.arc(x + faceDx - 2.5, hy, 1.4, 0, 6.29); g.fill();
    g.beginPath(); g.arc(x + faceDx + 2.5, hy, 1.4, 0, 6.29); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(x + faceDx - 2, hy - 0.5, 0.5, 0, 6.29); g.fill();
    g.beginPath(); g.arc(x + faceDx + 3, hy - 0.5, 0.5, 0, 6.29); g.fill();
    g.strokeStyle = '#2a1a0c'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x + faceDx - 4, hy - 3); g.lineTo(x + faceDx - 1, hy - 3); g.stroke();
    g.beginPath(); g.moveTo(x + faceDx + 2, hy - 3); g.lineTo(x + faceDx + 5, hy - 3); g.stroke();
  }
  // Rim light: orange edge on the fire-facing side.
  if (rim !== 0) {
    g.strokeStyle = 'rgba(255,150,50,0.85)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x + rim * 12, y - 22 + bob); g.lineTo(x + rim * 9, y - 44 + breath + bob); g.stroke();
    g.beginPath(); g.arc(x + faceDx * 0.4, hy, 9.5, rim > 0 ? -0.9 : Math.PI - 0.9, rim > 0 ? 0.9 : Math.PI + 0.9); g.stroke();
  }
  // Hurt flash: white silhouette for 80ms.
  if (hurtFlash) {
    g.globalAlpha = 0.65; g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(x - 12, y - 22 + bob); g.lineTo(x - 9, y - 44 + breath + bob); g.lineTo(x + 9, y - 44 + breath + bob); g.lineTo(x + 12, y - 22 + bob); g.closePath(); g.fill();
    g.beginPath(); g.arc(x + faceDx * 0.4, hy, 9.5, 0, 6.29); g.fill();
    g.globalAlpha = 1;
  }
}

export function drawShadowCreature(g, s, time) {
  const x = s.x, y = s.y;
  const sz = s.size || 1;
  sun(g, x, y, 30 * sz, time);
  // Fleeing shadows dissolve: fade out.
  if (s.state === 'flee') g.globalAlpha = 0.55;
  const cx = x, cy = y - 18 * sz;
  const rx = 20 * sz, ry = 26 * sz;
  g.save();
  if (s.telegraphT > 0) {
    // Telegraph: body stretches 1.3x vertically before the lunge.
    g.translate(cx, y); g.scale(1, 1.3); g.translate(-cx, -y);
  }
  // Wobbling blob: edge displaced by a 2Hz sine, so it never sits still.
  g.fillStyle = 'rgba(6,6,16,0.92)';
  g.beginPath();
  const N = 14;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const wob = 1 + 0.07 * Math.sin(time * 4 * Math.PI + a * 2 + s.wob);
    const px = cx + Math.cos(a) * rx * wob;
    const py = cy + Math.sin(a) * ry * wob;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath(); g.fill();
  // Dripping tendrils to the ground.
  g.fillStyle = 'rgba(6,6,16,0.85)';
  for (let i = -1; i <= 1; i++) {
    const len = 6 + 4 * Math.sin(time * 4 + i * 2 + s.wob);
    g.beginPath(); g.ellipse(cx + i * 9 * sz, y + len / 2, 2.5 * sz, len / 2 + 3, 0, 0, 6.29); g.fill();
  }
  // Thin smoke curling around the body.
  g.fillStyle = 'rgba(130,130,150,0.10)';
  for (let i = 0; i < 2; i++) {
    const sx = cx + (i === 0 ? -16 : 16) * sz + Math.sin(time * 0.7 + i * 2 + s.wob) * 4;
    const sy = cy - 6 + Math.cos(time * 0.5 + i * 3) * 4;
    g.beginPath(); g.arc(sx, sy, 9 * sz, 0, 6.29); g.fill();
  }
  // Glowing slit eyes: narrow when stalking, wide when lunging.
  // Big shadows burn orange, small ones pale white.
  const eyeColor = sz > 1.05 ? '#ff9a3d' : '#dfe8ff';
  let eyeH = 3;
  if (s.state === 'stalk') eyeH = 1.4;
  else if (s.telegraphT > 0 || s.lungeT > 0) eyeH = 5.5;
  else if (s.state === 'flee') eyeH = 2;
  g.save();
  g.shadowColor = eyeColor; g.shadowBlur = 8;
  g.fillStyle = eyeColor;
  g.beginPath(); g.ellipse(cx - 6 * sz, cy - 6 * sz, 2.8 * sz, eyeH, 0, 0, 6.29); g.fill();
  g.beginPath(); g.ellipse(cx + 6 * sz, cy - 6 * sz, 2.8 * sz, eyeH, 0, 0, 6.29); g.fill();
  g.restore();
  g.restore(); // telegraph scale
  g.globalAlpha = 1;
}
