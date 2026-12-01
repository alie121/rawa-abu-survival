// quests.js — the First Night quest chain: the first two minutes, guided.
// A new player (or a judge) should never have to guess what to do next:
// the panel at the top left shows the whole arc at a glance, and each
// quest derives its progress from live game state, so it can never
// desync from what the player actually did.
import { dayNumber } from './daynight.js';

export const QUESTS = [
  { id: 'wood', text: 'Chop a tree — gather wood', target: 5,
    progress: (G) => Math.min(G.stats.wood, 5) },
  { id: 'stone', text: 'Break a rock — gather stone', target: 3,
    progress: (G) => Math.min(G.stats.stone, 3) },
  { id: 'torch', text: 'Craft a Torch (Q → Tools)', target: 1,
    progress: (G) => (G.player.torch ? 1 : 0) },
  { id: 'spear', text: 'Craft a Stone Spear (Q → Tools)', target: 1,
    progress: (G) => (G.player.spear >= 1 ? 1 : 0) },
  { id: 'campfire', text: 'Build a Campfire before dusk', target: 1,
    progress: (G) => (G.goalsDone.has('campfire') ? 1 : 0) },
  { id: 'night1', text: 'Survive Night 1', target: 1,
    progress: (G) => (dayNumber(G.time) >= 2 ? 1 : 0) },
];

// Returns { list, allDone }: one row per quest, in chain order.
// done: green check. isCurrent: the first incomplete quest, yellow with
// a (cur/target) counter. Later quests stay dim until their turn comes.
export function questState(G) {
  let currentFound = false;
  const list = QUESTS.map((q) => {
    const cur = q.progress(G);
    const done = cur >= q.target;
    const isCurrent = !done && !currentFound;
    if (isCurrent) currentFound = true;
    return { text: q.text, cur, target: q.target, done, isCurrent };
  });
  return { list, allDone: list.every((q) => q.done) };
}
