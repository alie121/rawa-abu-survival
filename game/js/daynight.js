// daynight.js — the 90-second day cycle: sky colour, light level and the
// phase name the HUD shows. Night is when the marsh belongs to the shadows.
import { DAY_LEN, DAY_END, DUSK_START, NIGHT_START, DAWN_START, lerp, clamp } from './config.js';

export function phaseAt(t) {
  const c = t % DAY_LEN;
  if (c < DUSK_START) return 'day';
  if (c < NIGHT_START) return 'dusk';
  if (c < DAWN_START) return 'night';
  return 'dawn';
}
export function dayNumber(t) { return Math.floor(t / DAY_LEN) + 1; }
export function cycleT(t) { return (t % DAY_LEN) / DAY_LEN; }

// 0 = pitch dark, 1 = full daylight.
export function lightLevel(t) {
  const c = t % DAY_LEN;
  if (c < DUSK_START - 8) return 1;
  if (c < DUSK_START) return lerp(1, 0.55, (c - (DUSK_START - 8)) / 8);
  if (c < NIGHT_START) return lerp(0.55, 0.12, (c - DUSK_START) / (NIGHT_START - DUSK_START));
  if (c < DAWN_START) return 0.12;
  return lerp(0.12, 1, (c - DAWN_START) / (DAY_LEN - DAWN_START));
}
export function isNight(t) { const p = phaseAt(t); return p === 'night' || p === 'dusk'; }

// Sky tint for the phase: [top colour, horizon colour].
export function skyColors(t) {
  const p = phaseAt(t);
  if (p === 'day') return ['#7fa8c9', '#d9c9a0'];
  if (p === 'dusk') return ['#5a3a52', '#ff9a4d'];
  if (p === 'night') return ['#0b0e1e', '#1c2438'];
  return ['#8a7a8a', '#e8b98a'];
}
export function phaseLabel(t) {
  const p = phaseAt(t);
  const d = dayNumber(t);
  if (p === 'day') return `HARI KE-${d} — SIANG`;
  if (p === 'dusk') return `HARI KE-${d} — SENJA: BAYANGAN DATANG`;
  if (p === 'night') return `MALAM KE-${d} — BAYANGAN MENGINCAR`;
  return `HARI KE-${d} — SUBUH BERKABUT`;
}
export function timeBar(t) {
  // Fraction of the current day elapsed, for the thin day-progress bar.
  return clamp((t % DAY_LEN) / DAY_LEN, 0, 1);
}
