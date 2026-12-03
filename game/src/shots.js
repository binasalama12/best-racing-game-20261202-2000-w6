// Screenshot staging: freeze deterministic scenes using the game's own state.
import { SEG_LEN, MAX_SPEED } from './config.js';

export function parseShot() {
  const q = new URLSearchParams(location.search);
  return { name: q.get('shot'), seed: q.has('seed') ? Number(q.get('seed')) : null };
}
// Place rivals: ahead list (in segment units ahead) and behind.
function place(g, ahead, behind) {
  const total = g.road.totalLen, p = g.player;
  let i = 0;
  for (const d of ahead) { const r = g.rivals[i++]; r.z = (p.z + d * SEG_LEN + total) % total; r.x = (i % 2 ? 0.42 : -0.38); r.speed = MAX_SPEED * 0.9; r.lap = p.lap; }
  for (const d of behind) { if (i >= g.rivals.length) break; const r = g.rivals[i++]; r.z = (p.z - d * SEG_LEN + total) % total; r.x = (i % 2 ? 0.5 : -0.5); r.speed = MAX_SPEED * 0.9; r.lap = p.lap; }
  while (i < g.rivals.length) { const r = g.rivals[i++]; r.z = (p.z + 90 * SEG_LEN) % total; r.lap = p.lap; r.speed = MAX_SPEED * 0.85; }
}
export function applyShot(g, name) {
  const p = g.player, total = g.road.totalLen;
  g.state = 'play'; g.frozen = true;
  if (name === 'cover') {
    p.z = total - SEG_LEN * 7; p.x = 0; p.speed = MAX_SPEED * 0.52; p.lap = 1;
    g.timeMs = 4200; place(g, [3, 12, 17, 25], [6, 12]);
    g.pos = 3;
  } else if (name === 'action') {
    // mid lap 2 on a tight bend segment (find a strong-curve segment)
    let idx = g.road.segs.findIndex((s, i) => i > 90 && Math.abs(s.curve) >= 5);
    if (idx < 0) idx = 100;
    p.z = idx * SEG_LEN + 60; p.x = -0.32; p.speed = MAX_SPEED * 0.74; p.lap = 2;
    p.drifting = true; p.driftDir = -1; p.skid = 1; p.boost = 0.82; p.boosting = true;
    p.lastLap = 68400; p.bestLap = 68400; g.timeMs = 68400 + 24100;
    place(g, [6, 16], [5, 10, 18]); g.pos = 3; g.banner = 'DRIFT!';
    for (let k = 0; k < 14; k++) g.petals.push({ x: 430 + g.rng() * 300, y: 520 + g.rng() * 120, vx: 0, vy: 0, rot: g.rng() * 6, vr: 0, life: 99, size: 8 + g.rng() * 9 });
  } else if (name === 'escalation') {
    p.z = total * 0.90; p.x = 0.18; p.speed = MAX_SPEED * 1.02; p.lap = 3;
    p.boost = 0.55; p.boosting = true; p.slipstream = true;
    p.lastLap = 65900; p.bestLap = 65900; g.timeMs = 68400 + 65900 + 51200;
    place(g, [5, 11], [4, 8, 14]); g.pos = 2; g.banner = 'FINAL LAP!';
  } else if (name === 'finish') {
    p.z = total * 0.4; p.speed = MAX_SPEED * 0.4; p.lap = 3; p.finished = true;
    p.finalPos = 2; p.bestLap = 65900; p.lastLap = 67200; g.timeMs = 201500;
    g.state = 'finish'; place(g, [8, 20], [7]); g.pos = 2;
  }
  g.lapProgress = (p.z / total);
}
