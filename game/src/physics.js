// Arcade physics: throttle, strong centrifugal pull on tight bends, drift->boost,
// slipstream, off-road, rival bumps, lap timing. Petals burst out while drifting.
import { SEG_LEN, MAX_SPEED, BOOST_SPEED, ACCEL, BRAKE, DECEL, OFFROAD_DECEL, OFFROAD_LIMIT, CENTRIFUGAL, TOTAL_LAPS } from './config.js';
import { findSeg } from './road.js';

export function updatePlayer(g, dt, input) {
  const p = g.player, segs = g.road.segs, totalLen = g.road.totalLen;
  const seg = findSeg(segs, p.z);
  const speedPct = p.speed / MAX_SPEED;
  const dx = dt * 2.2 * speedPct;
  p.steer = 0;
  if (input.left) { p.x -= dx; p.steer = -1; }
  if (input.right) { p.x += dx; p.steer = 1; }
  // centrifugal: tight blossom bends shove the car outward, harder when fast
  p.x -= dx * speedPct * seg.curve * CENTRIFUGAL;
  // drift: steering + brake together
  const wantDrift = (input.left || input.right) && input.down && p.speed > MAX_SPEED * 0.35;
  if (wantDrift && !p.drifting) { p.drifting = true; p.driftDir = input.left ? -1 : 1; }
  if (!wantDrift) p.drifting = false;
  if (p.drifting) {
    p.x += p.driftDir * dx * 0.55;
    p.boost = Math.min(1, p.boost + dt * 0.42);
    p.skid = 1;
    if (g.frame % 2 === 0) spawnPetals(g, 3, true);
  } else p.skid = Math.max(0, p.skid - dt * 4);
  // slipstream: close behind a rival at speed
  p.slipstream = false;
  if (p.speed > MAX_SPEED * 0.45) {
    for (const r of g.rivals) {
      let dz = r.z - p.z; if (dz < 0) dz += totalLen;
      if (dz > 200 && dz < 1500 && Math.abs(r.x - p.x) < 0.42) { p.slipstream = true; break; }
    }
  }
  if (p.slipstream) p.boost = Math.min(1, p.boost + dt * 0.34);
  // boost
  p.boosting = (input.boost) && p.boost > 0.02 && p.speed > MAX_SPEED * 0.2;
  if (p.boosting) { p.boost = Math.max(0, p.boost - dt * 0.38); if (g.frame % 3 === 0) spawnPetals(g, 1, false); }
  const cap = p.boosting ? BOOST_SPEED : MAX_SPEED;
  if (input.up) p.speed += ACCEL * dt;
  else if (input.down && !p.drifting) p.speed += BRAKE * dt;
  else p.speed += DECEL * dt;
  p.offroad = Math.abs(p.x) > 1;
  if (p.offroad && p.speed > OFFROAD_LIMIT) p.speed += OFFROAD_DECEL * dt;
  p.speed = Math.max(0, Math.min(cap, p.speed));
  p.x = Math.max(-2.4, Math.min(2.4, p.x));
  const prevZ = p.z;
  p.z += p.speed * dt;
  // rival collision: both slow, sparks (pink petal burst)
  for (const r of g.rivals) {
    let dz = r.z - p.z; if (dz > totalLen / 2) dz -= totalLen; if (dz < -totalLen / 2) dz += totalLen;
    if (Math.abs(dz) < 190 && Math.abs(r.x - p.x) < 0.34 && p.speed > r.speed) {
      p.speed = r.speed * 0.82; r.speed *= 0.94; p.bumpTimer = 0.35; spawnPetals(g, 8, true);
      p.x += (p.x < r.x ? -0.14 : 0.14);
    }
  }
  p.bumpTimer = Math.max(0, p.bumpTimer - dt);
  // lap crossing
  if (prevZ < totalLen && p.z >= totalLen) {
    p.z -= totalLen;
    const lapMs = g.timeMs - p.lapStart;
    p.lastLap = lapMs; if (!p.bestLap || lapMs < p.bestLap) p.bestLap = lapMs;
    p.lapStart = g.timeMs; p.lap++;
    g.events.push(p.lap === TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${p.lap}`);
    if (p.lap > TOTAL_LAPS) { p.finished = true; g.events.push('FINISH'); }
  }
}
export function spawnPetals(g, n, drift) {
  for (let i = 0; i < n; i++) {
    const r = g.rng();
    g.petals.push({
      x: 640 + (drift ? g.player.steer * 90 : 0) + (r - 0.5) * 260,
      y: 600 + g.rng() * 60, vx: (g.rng() - 0.5) * 260 - g.player.steer * 160,
      vy: -120 - g.rng() * 220, rot: g.rng() * 6.28, vr: (g.rng() - 0.5) * 9, life: 0.9,
      size: 7 + g.rng() * 9,
    });
  }
}
export function updatePetals(g, dt) {
  // ambient falling petals always drift across the screen
  if (g.frame % 6 === 0 && g.petals.length < 90) {
    g.petals.push({ x: g.rng() * 1280, y: -12, vx: -40 - g.rng() * 60, vy: 55 + g.rng() * 70, rot: g.rng() * 6.28, vr: (g.rng() - 0.5) * 4, life: 9, size: 6 + g.rng() * 8 });
  }
  for (const pt of g.petals) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.rot += pt.vr * dt; pt.life -= dt; }
  g.petals = g.petals.filter(pt => pt.life > 0 && pt.y < 740);
}
