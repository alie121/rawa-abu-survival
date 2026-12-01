// crafting.js — tiered crafting with three tabs (Alat / Bangunan / Makanan).
// Every recipe spends real resources; food recipes need a fire nearby.
import { RECIPES, TABS } from './config.js';
import { nearFire } from './player.js';

export function createCrafting() {
  return { open: false, tab: 'alat', sel: 0, msg: '', msgT: 0 };
}

export function recipesFor(tab) { return RECIPES.filter((r) => r.tab === tab); }

export function canAfford(G, recipe) {
  const inv = G.player.inv;
  for (const [k, v] of Object.entries(recipe.cost)) {
    if ((inv[k] ?? 0) < v) return false;
  }
  return true;
}
function costText(recipe) {
  return Object.entries(recipe.cost).map(([k, v]) => `${v} ${k === 'wood' ? 'wood' : k === 'stone' ? 'stone' : k === 'berry' ? 'berries' : k === 'fiber' ? 'fiber' : 'meat'}`).join(' + ');
}

export function craftSelected(G) {
  const c = G.crafting;
  const list = recipesFor(c.tab);
  const r = list[c.sel];
  if (!r) return;
  const p = G.player;
  if (!canAfford(G, r)) { c.msg = 'Not enough resources!'; c.msgT = 1.6; G.audio.deny(); return; }
  if ((r.id === 'roastberry' || r.id === 'roastmeat') && !nearFire(G)) {
    c.msg = 'Need a campfire / furnace nearby!'; c.msgT = 2; G.audio.deny(); return;
  }
  for (const [k, v] of Object.entries(r.cost)) p.inv[k] -= v;
  if (r.id === 'torch') { p.torch = 1; }
  else if (r.id === 'spear') { p.spear = 1; }
  else if (r.id === 'spear2') { p.spear = 2; }
  else if (r.id === 'roastberry') { p.hunger = Math.min(100, p.hunger + 28); }
  else if (r.id === 'roastmeat') { p.inv.meat += 1; }
  else if (r.id === 'eatberry') { p.hunger = Math.min(100, p.hunger + 12); }
  else if (r.id === 'eatmeat') { p.hunger = Math.min(100, p.hunger + 45); }
  else {
    // Building recipes enter placement mode instead of applying instantly.
    G.placing = r.id;
    c.open = false;
    c.msg = ''; G.audio.craft();
    G.fx.popup(G, p.x, p.y - 44, `Pasang ${r.name}: klik di tanah`, '#ffe9a8');
    return;
  }
  c.msg = `${r.name} jadi!`; c.msgT = 1.6;
  G.audio.craft();
  G.fx.burst(G, p.x, p.y - 20, '#ffd27a', 14);
}

export function craftingHint(G) {
  const c = G.crafting;
  const list = recipesFor(c.tab);
  const r = list[c.sel];
  if (!r) return '';
  return `${r.name} — ${costText(r)} — ${r.desc}`;
}
export { TABS };
