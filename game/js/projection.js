// projection.js — the 2.5D layer: oblique projection from grid coords to
// screen, the zoomed camera transform, painter's ordering, and sun shadows.
// Gameplay never sees this file: every system still works in plain 2D grid
// coordinates (world pixels); only render.js calls these helpers.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H } from './config.js';
import { phaseAt } from './daynight.js';

// Camera zoom: at 2x, Aru stands ~96px tall on a 1280x720 screen and the
// visible window is 640x360 projected pixels of the marsh.
export const ZOOM = 2.0;
// Oblique squash: the world tilts back, tiles read as low diamonds and
// anything with height stands up out of the ground plane.
export const TILT = 0.62;

// Grid (world) -> projected plane. Verticals stay vertical on screen;
// depth is the squash.
export function project(x, y) { return { x, y: y * TILT }; }
export function unproject(px, py) { return { x: px, y: py / TILT }; }

// Projected size of the whole world (for camera clamping).
export const WORLD_PW = WORLD_W;
export const WORLD_PH = WORLD_H * TILT;

// World point -> screen point, through the camera (projected centre + zoom).
export function worldToScreen(G, x, y) {
  const p = project(x, y);
  const cam = G.camera;
  return {
    x: (p.x - cam.cx) * ZOOM + VIEW_W / 2,
    y: (p.y - cam.cy) * ZOOM + VIEW_H / 2,
  };
}

// Screen point (mouse) -> world point, the inverse (placement + aim).
export function screenToWorld(G, sx, sy) {
  const cam = G.camera;
  const px = (sx - VIEW_W / 2) / ZOOM + cam.cx;
  const py = (sy - VIEW_H / 2) / ZOOM + cam.cy;
  return unproject(px, py);
}

// Painter's algorithm: draw the ground first, then every standing thing
// sorted by world y — south covers north, which is what reads as depth.
// A drawable is { y, draw } where y is its world y (feet on the ground).
export function sortDrawables(list) {
  list.sort((a, b) => (a.y - b.y) || (a.x - b.x));
  return list;
}

// Sun shadow for a standing object: direction and length from the time of
// day. Short and tight at noon, long toward the east at dusk, a small faint
// circle at night. Returned in projected pixels, before zoom.
export function sunShadow(time) {
  const p = phaseAt(time);
  const cyc = time % 90;
  if (p === 'night') return { dx: 0, dy: 2, len: 0.35, alpha: 0.18 };
  if (p === 'dusk') {
    // Dusk deepens toward 70: shadow stretches east and grows.
    const k = (cyc - 55) / 15;
    return { dx: 14 + 16 * k, dy: 4 + 3 * k, len: 1.5 + 0.9 * k, alpha: 0.32 };
  }
  if (p === 'dawn') return { dx: -10, dy: 3, len: 1.1, alpha: 0.25 };
  // Day: sun high, shadow short, slightly east of noon.
  const k = cyc / 55;
  return { dx: -6 + 14 * k, dy: 3, len: 0.55 + 0.35 * k, alpha: 0.28 };
}
