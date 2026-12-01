// fx.js — particles, ember beetles, hit flashes, floating pickup popups,
// slash arcs and the footprints the world remembers.
export function createFx() {
  return { particles: [], popups: [], embers: [], slashes: [] };
}

export function fxApi(G) {
  return {
    burst(g, x, y, color, n, life) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, s = 30 + Math.random() * 90;
        const l = life || 0.5 + Math.random() * 0.4;
        g.fx.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: l, max: Math.max(0.9, l), color, size: 2 + Math.random() * 3 });
      }
    },
    popup(g, x, y, text, color, life) {
      g.fx.popups.push({ x, y, text, color: color || '#ffe9a8', life: life || 1.6 });
      if (g.fx.popups.length > 8) g.fx.popups.shift();
    },
    ember(g, x, y) {
      g.fx.embers.push({ x, y, vy: -26 - Math.random() * 22, vx: (Math.random() - 0.5) * 14, life: 1.4 + Math.random(), size: 1.5 + Math.random() * 2 });
      if (g.fx.embers.length > 60) g.fx.embers.shift();
    },
    slash(g, x, y, dir, life) {
      g.fx.slashes.push({ x, y, dir, life: life || 0.22 });
    },
  };
}

export function updateFx(G, dt) {
  const f = G.fx;
  for (const p of f.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.life -= dt; }
  f.particles = f.particles.filter((p) => p.life > 0);
  for (const p of f.popups) { p.y -= 26 * dt; p.life -= dt; }
  f.popups = f.popups.filter((p) => p.life > 0);
  for (const e of f.embers) { e.x += e.vx * dt + Math.sin(G.time * 3 + e.y * 0.05) * 10 * dt; e.y += e.vy * dt; e.life -= dt; }
  f.embers = f.embers.filter((e) => e.life > 0);
  for (const s of f.slashes) s.life -= dt;
  f.slashes = f.slashes.filter((s) => s.life > 0);
}
