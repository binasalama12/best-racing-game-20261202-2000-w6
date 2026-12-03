// Seven named AI rivals: racing-line following, overtaking, light rubber-banding.
import { SEG_LEN } from './config.js';
import { mulberry32 } from './random.js';

export const RIVAL_DEFS = [
  { name: 'HANA', color: '#e83e8c', skill: 0.965 },
  { name: 'KENJI', color: '#ff7a1a', skill: 0.945 },
  { name: 'YUKI', color: '#ffffff', skill: 0.93 },
  { name: 'SORA', color: '#22b8f0', skill: 0.915 },
  { name: 'REI', color: '#8b5cf6', skill: 0.90 },
  { name: 'MOMO', color: '#ffc2dd', skill: 0.885 },
  { name: 'TAKU', color: '#35d461', skill: 0.87 },
];
export function createRivals(seed, totalLen) {
  const rng = mulberry32(seed * 7 + 11);
  return RIVAL_DEFS.map((d, i) => ({
    ...d, z: (i + 1) * SEG_LEN * 6 + rng() * 300, x: (rng() * 1.2 - 0.6),
    speed: 0, maxSpeed: 0, lap: 1, wob: rng() * Math.PI * 2,
  }));
}
export function rivalProgress(r, totalLen) { return (r.lap - 1) * totalLen + r.z; }
export function updateRivals(rivals, dt, segs, totalLen, playerProg, baseMax) {
  for (const r of rivals) {
    const seg = segs[Math.floor(r.z / SEG_LEN) % segs.length];
    const target = baseMax * r.skill;
    // rubber-band: far behind speeds up a touch, far ahead eases off
    const gap = rivalProgress(r, totalLen) - playerProg;
    const band = gap > 9000 ? 0.965 : gap < -9000 ? 1.035 : 1;
    r.maxSpeed = target * band;
    r.speed += Math.sign(r.maxSpeed - r.speed) * Math.min(Math.abs(r.maxSpeed - r.speed), baseMax * 0.5 * dt);
    r.wob += dt * 0.7;
    const lineX = Math.max(-0.82, Math.min(0.82, -seg.curve * 0.11 + Math.sin(r.wob) * 0.28));
    r.x += (lineX - r.x) * Math.min(1, dt * 1.6);
    r.z += r.speed * dt;
    if (r.z >= totalLen) { r.z -= totalLen; r.lap++; }
  }
}
export function computePosition(player, rivals, totalLen) {
  const pp = (player.lap - 1) * totalLen + player.z;
  let pos = 1;
  for (const r of rivals) if (rivalProgress(r, totalLen) > pp) pos++;
  return pos;
}
