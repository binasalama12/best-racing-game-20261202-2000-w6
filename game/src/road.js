// Road building: TIGHT BLOSSOM BENDS — the twistiest curve sequence of the family.
// Many short, sharp bends back-to-back, strong curves, gentle sakura hills.
import { SEG_LEN, RUMBLE } from './config.js';
import { mulberry32 } from './random.js';

function easeIn(a, b, p) { return a + (b - a) * p * p; }
function easeInOut(a, b, p) { return a + (b - a) * (-Math.cos(p * Math.PI) / 2 + 0.5); }

export function buildRoad(seed) {
  const rng = mulberry32(seed);
  const segs = [];
  function addSeg(curve, y) {
    const n = segs.length;
    segs.push({
      index: n, curve, y,
      p1: { world: { y: segs.length ? segs[segs.length - 1].p2.world.y : 0, z: n * SEG_LEN }, camera: {}, screen: {} },
      p2: { world: { y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
      color: Math.floor(n / RUMBLE) % 2 ? 'B' : 'A',
      sprites: [], isGate: false,
    });
  }
  function addRoad(enter, hold, leave, curve, hill) {
    const startY = segs.length ? segs[segs.length - 1].p2.world.y : 0;
    const endY = startY + hill * SEG_LEN;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n++) addSeg(easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
    for (let n = 0; n < hold; n++) addSeg(curve, easeInOut(startY, endY, (enter + n) / total));
    for (let n = 0; n < leave; n++) addSeg(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
  }
  // Start straight (gate lives here), then relentless blossom bends.
  addRoad(25, 25, 25, 0, 0);
  addRoad(18, 14, 18, 4, 6);    // sharp right
  addRoad(14, 10, 14, -5, -4);  // sharper left hairpin
  addRoad(12, 10, 12, 6, 3);    // tightest right
  addRoad(16, 8, 16, -4, 10);   // climbing left
  addRoad(12, 12, 12, 5, -8);   // blind crest right
  addRoad(14, 8, 14, -6, 0);    // hairpin left
  addRoad(10, 10, 10, 4, 5);
  addRoad(10, 10, 10, -5, -5);  // S-bend pair
  addRoad(20, 16, 20, 2, 4);    // brief breather sweeper
  addRoad(12, 10, 12, -6, 7);   // hairpin left up
  addRoad(12, 10, 12, 6, -7);   // hairpin right down
  addRoad(14, 10, 14, -4, 2);
  addRoad(14, 10, 14, 5, -2);
  addRoad(16, 12, 16, -3, 6);
  addRoad(18, 14, 18, 4, -6);
  addRoad(25, 25, 25, 0, -11);  // descend back to start elevation (hills above sum to +11)
  // Force seamless loop: flatten last segments to y=0.
  const totalLen = segs.length * SEG_LEN;
  for (let i = 0; i < segs.length; i++) {
    // sprites: sakura trees dense on both sides, seeded
    const s = segs[i];
    if (i % 3 === 0) s.sprites.push({ side: -1, offset: 2.2 + rng() * 1.6, kind: 'sakura', v: rng() });
    if (i % 4 === 1) s.sprites.push({ side: 1, offset: 2.3 + rng() * 1.8, kind: 'sakura', v: rng() });
    if (i % 37 === 12) s.sprites.push({ side: rng() < 0.5 ? -1 : 1, offset: 3.4, kind: 'lantern', v: rng() });
    if (i % 53 === 20) s.sprites.push({ side: -1, offset: 3.8, kind: 'torii', v: rng() });
  }
  segs[0].isGate = true; segs[1].isGate = true;
  return { segs, totalLen, segCount: segs.length };
}
export function findSeg(segs, z) {
  return segs[Math.floor(z / SEG_LEN) % segs.length];
}
