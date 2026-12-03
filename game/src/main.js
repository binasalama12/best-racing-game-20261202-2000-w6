// Sakura Circuit — Blossom GP: state machine TITLE -> countdown -> PLAY -> FINISH.
// Fixed-step 60 Hz, seeded deterministic logic.
import { TOTAL_LAPS } from './config.js';
import { mulberry32 } from './random.js';
import { buildRoad } from './road.js';
import { createPlayer } from './car.js';
import { createRivals, updateRivals, computePosition, rivalProgress } from './rivals.js';
import { updatePlayer, updatePetals } from './physics.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { parseShot, applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const shot = parseShot();
const SEED = shot.seed != null ? shot.seed : 56;

function newGame() {
  const road = buildRoad(SEED);
  return {
    road, player: createPlayer(), rivals: createRivals(SEED, road.totalLen),
    rng: mulberry32(SEED * 13 + 5), state: 'title', frame: 0, timeMs: 0,
    pos: 8, lapProgress: 0, banner: '', bannerT: 0, events: [], petals: [],
    countdownT: 0, countText: '3', paused: false, skyOffset: 0, frozen: false,
    audio: null,
  };
}
let g = newGame();
window.__game = g;
const input = createInput();
const audio = createAudio(); g.audio = audio;

function resetRace() {
  const road = g.road;
  g.player = createPlayer(); g.rivals = createRivals(SEED, road.totalLen);
  g.timeMs = 0; g.pos = 8; g.petals = []; g.events = []; g.banner = '';
  g.state = 'countdown'; g.countdownT = 0; g.countText = '3'; g.paused = false;
  // grid: player behind rivals slightly
  g.player.z = 0; g.player.lap = 1; g.player.lapStart = 0;
}
function step(dt) {
  g.frame++;
  if (g.frozen) { updatePetals(g, 0); return; }
  if (input.pauseHit && g.state === 'play') g.paused = !g.paused;
  if (g.paused) { input.clearEdges(); return; }
  if (g.state === 'title') {
    updatePetals(g, dt);
    g.player.speed = 0;
    if (input.enter) { audio.unlock(); resetRace(); }
  } else if (g.state === 'countdown') {
    g.countdownT += dt;
    const n = 3 - Math.floor(g.countdownT);
    const txt = n > 0 ? String(n) : 'GO!';
    if (txt !== g.countText) { g.countText = txt; audio.countBeep(txt === 'GO!'); }
    updateRivals(g.rivals, dt * 0.0, g.road.segs, g.road.totalLen, 0, 0);
    if (g.countdownT >= 3.4) { g.state = 'play'; g.player.lapStart = 0; g.timeMs = 0; }
  } else if (g.state === 'play') {
    g.timeMs += dt * 1000;
    updatePlayer(g, dt, input);
    const pp = (g.player.lap - 1) * g.road.totalLen + g.player.z;
    updateRivals(g.rivals, dt, g.road.segs, g.road.totalLen, pp, 12000);
    g.pos = computePosition(g.player, g.rivals, g.road.totalLen);
    g.lapProgress = g.player.z / g.road.totalLen;
    g.skyOffset += g.road.segs[Math.floor(g.player.z / 200) % g.road.segs.length].curve * dt * 0.02 * (g.player.speed / 12000);
    for (const ev of g.events) {
      if (ev === 'FINISH') { g.player.finalPos = g.pos; g.state = 'finish'; audio.finishJingle(); }
      else { g.banner = ev; g.bannerT = 2.2; audio.lapBeep(); }
    }
    g.events = [];
    updatePetals(g, dt);
    audio.update(g.player.speed / 12000, g.player.drifting, g.player.boosting);
    if (g.bannerT > 0) { g.bannerT -= dt; if (g.bannerT <= 0) g.banner = ''; }
  } else if (g.state === 'finish') {
    updatePetals(g, dt);
    g.player.speed = Math.max(0, g.player.speed - 8000 * dt);
    g.player.z += g.player.speed * dt;
    if (input.enter) resetRace();
  }
  input.clearEdges();
}

if (shot.name) { applyShot(g, shot.name); render(ctx, g); }
else {
  let last = -1, acc = 0; const STEP = 1 / 60;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (last < 0) last = ts;
    acc += Math.min(0.1, (ts - last) / 1000); last = ts;
    while (acc >= STEP) { step(STEP); acc -= STEP; }
    render(ctx, g);
  }
  requestAnimationFrame(loop);
}
// For screenshot harness determinism: render one frame synchronously.
if (shot.name) render(ctx, g);
