// Pseudo-3D renderer: projected road segments, sakura sprites, gate, cars, HUD, screens.
import { W, H, SEG_LEN, ROAD_W, DRAW_DIST, CAM_H, CAM_DEPTH, PALETTE as P, TITLE, SUBTITLE, fmtTime, kmh, TOTAL_LAPS } from './config.js';

function project(pt, camX, camY, camZ) {
  const dz = pt.world.z - camZ;
  const scale = CAM_DEPTH / Math.max(1, dz);
  pt.camera = { x: -camX, y: pt.world.y - camY, z: dz };
  pt.screen = { scale, x: Math.round(W / 2 + scale * (-camX) * W / 2), y: Math.round(H / 2 - scale * (pt.world.y - camY) * H / 2), w: Math.round(scale * ROAD_W * W / 2) };
}
function poly(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill();
}
function drawCar(ctx, cx, cy, w, color, opts = {}) {
  const h = w * 0.52, x = cx - w / 2, y = cy - h;
  ctx.save();
  if (opts.tilt) { ctx.translate(cx, cy); ctx.rotate(opts.tilt); ctx.translate(-cx, -cy); }
  // shadow + body
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(cx, cy + 2, w * 0.52, h * 0.16, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#1b1b22'; // tyres
  ctx.fillRect(x + w * 0.03, y + h * 0.55, w * 0.16, h * 0.45); ctx.fillRect(x + w * 0.81, y + h * 0.55, w * 0.16, h * 0.45);
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x + w * 0.08, y + h * 0.28, w * 0.84, h * 0.62, w * 0.06); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + w * 0.08, y + h * 0.72, w * 0.84, h * 0.1);
  // cabin / rear window
  ctx.fillStyle = '#20303e'; ctx.beginPath(); ctx.roundRect(x + w * 0.24, y + h * 0.02, w * 0.52, h * 0.36, w * 0.05); ctx.fill();
  ctx.fillStyle = '#9fd8ef'; ctx.fillRect(x + w * 0.28, y + h * 0.06, w * 0.44, h * 0.16);
  // spoiler
  ctx.fillStyle = color; ctx.fillRect(x, y - h * 0.08, w, h * 0.13);
  ctx.fillStyle = '#222'; ctx.fillRect(x + w * 0.06, y + h * 0.02, w * 0.05, h * 0.1); ctx.fillRect(x + w * 0.89, y + h * 0.02, w * 0.05, h * 0.1);
  // lights + exhausts
  ctx.fillStyle = '#ff2e3e'; ctx.fillRect(x + w * 0.13, y + h * 0.5, w * 0.2, h * 0.13); ctx.fillRect(x + w * 0.67, y + h * 0.5, w * 0.2, h * 0.13);
  ctx.fillStyle = '#ffd23e'; ctx.fillRect(x + w * 0.44, y + h * 0.48, w * 0.12, h * 0.1);
  if (opts.flame) {
    const f = w * (0.22 + (opts.frame % 4) * 0.03);
    ctx.fillStyle = '#33c4ff'; ctx.beginPath(); ctx.ellipse(cx - w * 0.22, cy + h * 0.06, f * 0.4, f, 0, 0, 7); ctx.ellipse(cx + w * 0.22, cy + h * 0.06, f * 0.4, f, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#bdf3ff'; ctx.beginPath(); ctx.ellipse(cx - w * 0.22, cy + h * 0.03, f * 0.18, f * 0.5, 0, 0, 7); ctx.ellipse(cx + w * 0.22, cy + h * 0.03, f * 0.18, f * 0.5, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}
function drawSakura(ctx, x, y, s, v) {
  ctx.fillStyle = P.trunk; ctx.fillRect(x - s * 0.06, y - s * 0.7, s * 0.12, s * 0.7);
  const cols = [P.blossomA, P.blossomB, P.blossomC];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.28 + v * 3, r = s * 0.34;
    ctx.fillStyle = cols[i % 3];
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.6, y - s * 0.85 + Math.sin(a) * r * 0.35, s * (0.3 + ((i * 37) % 10) / 40), 0, 7); ctx.fill();
  }
  ctx.fillStyle = P.blossomB; ctx.beginPath(); ctx.arc(x, y - s * 0.92, s * 0.42, 0, 7); ctx.fill();
}
function drawGate(ctx, seg, frame) {
  const s1 = seg.p1.screen, s2 = seg.p2.screen;
  if (!s1.w || s1.y >= H) return;
  const topY = s1.y - s1.w * 1.3, poleW = Math.max(3, s1.w * 0.045);
  ctx.fillStyle = '#2b2b33';
  ctx.fillRect(s1.x - s1.w - poleW, topY, poleW, s1.y - topY);
  ctx.fillRect(s1.x + s1.w, topY, poleW, s1.y - topY);
  // checkered banner with game name
  const bw = s1.w * 2, bh = Math.max(14, s1.w * 0.22), bx = s1.x - s1.w;
  const cell = bh / 2;
  for (let i = 0; i < Math.floor(bw / cell); i++) for (let j = 0; j < 2; j++) {
    ctx.fillStyle = (i + j) % 2 ? '#111' : '#fff'; ctx.fillRect(bx + i * cell, topY + j * cell, cell, cell);
  }
  ctx.fillStyle = '#e8457c'; ctx.fillRect(bx, topY + bh, bw, Math.max(3, bh * 0.42));
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.max(11, bh * 0.38)}px system-ui, sans-serif`;
  ctx.fillText(TITLE, s1.x, topY + bh + Math.max(3, bh * 0.21));
  // checkered start line on asphalt
  const rows = 2, cw = (s1.w * 2) / 12;
  for (let r = 0; r < rows; r++) for (let i = 0; i < 12; i++) {
    const t0 = r / rows, t1 = (r + 1) / rows;
    const xa = s1.x - s1.w + i * cw, xb = xa + cw;
    const ya = s1.y + (s2.y - s1.y) * t0, yb = s1.y + (s2.y - s1.y) * t1;
    const wa = s1.w + (s2.w - s1.w) * t0, wb = s1.w + (s2.w - s1.w) * t1;
    ctx.fillStyle = (i + r) % 2 ? '#151515' : '#f5f5f5';
    poly(ctx, s1.x - wa + (i / 12) * wa * 2, ya, s1.x - wa + ((i + 1) / 12) * wa * 2, ya, s2.x - wb + ((i + 1) / 12) * wb * 2, yb, s2.x - wb + (i / 12) * wb * 2, yb, ctx.fillStyle);
  }
}
export function render(ctx, g) {
  const p = g.player, segs = g.road.segs, totalLen = g.road.totalLen;
  // sky
  const grad = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  grad.addColorStop(0, P.skyTop); grad.addColorStop(0.6, P.skyMid); grad.addColorStop(1, P.skyLow);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  // distant mountain (Fuji-like) + hills, parallax by curve accumulation
  const hillShift = -g.skyOffset * 30;
  ctx.fillStyle = P.mountainFar; ctx.beginPath(); ctx.moveTo(0, 330);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 300 + Math.sin((x + hillShift * 0.4) * 0.006) * 26);
  ctx.lineTo(W, 360); ctx.lineTo(0, 360); ctx.fill();
  ctx.fillStyle = P.mountain; ctx.beginPath();
  ctx.moveTo(520 + hillShift, 330); ctx.lineTo(700 + hillShift, 130); ctx.lineTo(880 + hillShift, 330); ctx.closePath(); ctx.fill();
  ctx.fillStyle = P.snow; ctx.beginPath();
  ctx.moveTo(648 + hillShift, 192); ctx.lineTo(700 + hillShift, 130); ctx.lineTo(752 + hillShift, 192); ctx.lineTo(716 + hillShift, 176); ctx.lineTo(700 + hillShift, 196); ctx.lineTo(682 + hillShift, 174); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(893, 62, 30, 0, 7); ctx.fill();

  const baseSeg = segs[Math.floor(p.z / SEG_LEN) % segs.length];
  const basePct = (p.z % SEG_LEN) / SEG_LEN;
  const playerSeg = segs[Math.floor((p.z) / SEG_LEN) % segs.length];
  const camY = CAM_H + playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * basePct;
  let maxY = H, x = 0, dx = -(baseSeg.curve * basePct);
  const camZ = p.z - CAM_H * CAM_DEPTH;
  const drawSegs = [];
  for (let n = 0; n < DRAW_DIST; n++) {
    const seg = segs[(baseSeg.index + n) % segs.length];
    const looped = seg.index < baseSeg.index;
    const segZ = seg.p1.world.z + (looped ? totalLen : 0);
    const camX = p.x * ROAD_W - x;
    // project with adjusted z: temporarily offset world z
    const saveZ1 = seg.p1.world.z, saveZ2 = seg.p2.world.z;
    seg.p1.world.z = segZ; seg.p2.world.z = segZ + SEG_LEN;
    project(seg.p1, camX, camY, camZ); project(seg.p2, camX - dx, camY, camZ);
    seg.p1.world.z = saveZ1; seg.p2.world.z = saveZ2;
    seg.clip = maxY; seg.looped = looped; seg.camZrel = segZ - p.z;
    x += dx; dx += seg.curve;
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    drawSegs.push(seg); maxY = seg.p1.screen.y;
  }
  // draw far -> near
  for (let i = drawSegs.length - 1; i >= 0; i--) {
    const seg = drawSegs[i], s1 = seg.p1.screen, s2 = seg.p2.screen;
    const grass = seg.color === 'A' ? P.grassA : P.grassB;
    ctx.fillStyle = grass; ctx.fillRect(0, s2.y, W, s1.y - s2.y);
    // petal drifts on grass edges
    if (seg.index % 5 === 0) { ctx.fillStyle = P.petalGround; ctx.fillRect(0, s2.y, W, Math.max(1, (s1.y - s2.y) * 0.2)); }
    const r1 = s1.w / 8, r2 = s2.w / 8;
    poly(ctx, s1.x - s1.w - r1, s1.y, s1.x - s1.w, s1.y, s2.x - s2.w, s2.y, s2.x - s2.w - r2, s2.y, seg.color === 'A' ? P.rumbleA : P.rumbleB);
    poly(ctx, s1.x + s1.w + r1, s1.y, s1.x + s1.w, s1.y, s2.x + s2.w, s2.y, s2.x + s2.w + r2, s2.y, seg.color === 'A' ? P.rumbleA : P.rumbleB);
    poly(ctx, s1.x - s1.w, s1.y, s1.x + s1.w, s1.y, s2.x + s2.w, s2.y, s2.x - s2.w, s2.y, seg.color === 'A' ? P.roadA : P.roadB);
    if (seg.color === 'A') {
      const lw1 = s1.w * 0.02, lw2 = s2.w * 0.02;
      for (const f of [-0.33, 0.33]) poly(ctx, s1.x + f * s1.w - lw1 / 2, s1.y, s1.x + f * s1.w + lw1 / 2, s1.y, s2.x + f * s2.w + lw2 / 2, s2.y, s2.x + f * s2.w - lw2 / 2, s2.y, P.lane);
    }
  }
  // Gate is drawn AFTER the road pass (below): nearer segments' grass bands
  // would otherwise paint straight over its banner.
  // sprites far -> near
  for (let i = drawSegs.length - 1; i >= 0; i--) {
    const seg = drawSegs[i], s = seg.p1.screen;
    for (const sp of seg.sprites) {
      const sx = s.x + sp.side * (s.w + sp.offset * s.w * 0.55);
      const size = s.w * (sp.kind === 'torii' ? 1.5 : 0.95);
      if (size < 6 || sx < -200 || sx > W + 200) continue;
      if (sp.kind === 'sakura') drawSakura(ctx, sx, s.y, size, sp.v);
      else if (sp.kind === 'lantern') { ctx.fillStyle = '#333'; ctx.fillRect(sx - 2, s.y - size * 0.6, 4, size * 0.6); ctx.fillStyle = '#ff5f8f'; ctx.beginPath(); ctx.arc(sx, s.y - size * 0.68, size * 0.14, 0, 7); ctx.fill(); }
      else { ctx.fillStyle = '#c0392b'; ctx.fillRect(sx - size * 0.5, s.y - size * 0.8, size, size * 0.1); ctx.fillRect(sx - size * 0.38, s.y - size * 0.8, size * 0.1, size * 0.8); ctx.fillRect(sx + size * 0.28, s.y - size * 0.8, size * 0.1, size * 0.8); }
    }
  }
  // start/finish gate, post-road so it stays readable (nearest gate ahead only)
  for (const seg of drawSegs) { if (seg.isGate && seg.camZrel > -SEG_LEN) { drawGate(ctx, seg, g.frame); break; } }
  // rivals far -> near
  const vis = [];
  for (const r of g.rivals) {
    let dz = r.z - p.z; if (dz < -totalLen / 2) dz += totalLen; if (dz > totalLen / 2) dz -= totalLen;
    if (dz > -300 && dz < DRAW_DIST * SEG_LEN) vis.push({ r, dz });
  }
  vis.sort((a, b) => b.dz - a.dz);
  for (const { r, dz } of vis) {
    if (dz < 60) continue;
    const scale = CAM_DEPTH / Math.max(1, dz + CAM_H * CAM_DEPTH);
    const rx = W / 2 + scale * (r.x * ROAD_W - p.x * ROAD_W) * W / 2;
    // approximate road centre shift using segment curve offset stored on screen: use base seg screen interpolation
    const seg = segs[Math.floor(((p.z + dz) % totalLen) / SEG_LEN)];
    const sy = seg.p1.screen.y || H * 0.62;
    const rw = Math.max(10, scale * ROAD_W * W / 2);
    const cx = W / 2 + (rx - W / 2) + (seg.p1.screen.x - W / 2) * 0.0; // keep lane-based x
    drawCar(ctx, rx, Math.min(H * 0.98, sy), rw * 0.62, r.color, { frame: g.frame });
    ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.max(9, rw * 0.11)}px system-ui`; ctx.textAlign = 'center';
    if (rw > 26) ctx.fillText(r.name, rx, Math.min(H * 0.98, sy) - rw * 0.62);
  }
  // player car, big, centre-bottom
  const bounce = p.speed > 0 ? Math.sin(g.frame * 0.7) * 1.5 : 0;
  drawCar(ctx, W / 2 + p.x * 30, 692 + bounce, 300, '#e8457c', { tilt: p.steer * 0.035 + (p.drifting ? p.driftDir * 0.06 : 0), flame: p.boosting, frame: g.frame });
  // skid marks
  if (p.skid > 0.2) {
    ctx.strokeStyle = 'rgba(20,20,20,0.55)'; ctx.lineWidth = 13;
    for (const off of [-95, 95]) { ctx.beginPath(); ctx.moveTo(W / 2 + p.x * 30 + off, 700); ctx.quadraticCurveTo(W / 2 + off - p.steer * 70, 640, W / 2 + off - p.steer * 130, 590); ctx.stroke(); }
  }
  // speed lines while boosting
  if (p.boosting) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) { const y = 120 + ((g.frame * 17 + i * 83) % 480); ctx.beginPath(); ctx.moveTo(i % 2 ? 0 : W, y); ctx.lineTo(i % 2 ? 130 : W - 130, y); ctx.stroke(); }
  }
  // petals particles
  for (const pt of g.petals) {
    ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot); ctx.fillStyle = P.petal;
    ctx.beginPath(); ctx.ellipse(0, 0, pt.size, pt.size * 0.55, 0, 0, 7); ctx.fill(); ctx.restore();
  }
  drawHUD(ctx, g);
  if (g.state === 'title') drawTitle(ctx, g);
  if (g.state === 'countdown') drawCenter(ctx, g.countText, '#fff');
  if (g.state === 'finish') drawFinish(ctx, g);
  if (g.paused) drawCenter(ctx, 'PAUSED', '#ffd23e');
}
function panel(ctx, x, y, w, h) { ctx.fillStyle = 'rgba(20,8,20,0.62)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); }
function drawHUD(ctx, g) {
  const p = g.player;
  ctx.textBaseline = 'alphabetic';
  panel(ctx, 18, 16, 228, 118);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'left';
  ctx.font = '900 44px system-ui, sans-serif'; ctx.fillText(`LAP ${Math.min(p.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 34, 66);
  ctx.font = '900 40px system-ui, sans-serif'; ctx.fillStyle = g.pos <= 2 ? '#ffd23e' : '#fff';
  ctx.fillText(`POS ${g.pos}/8`, 34, 114);
  panel(ctx, 946, 16, 316, 118);
  ctx.fillStyle = '#fff'; ctx.font = '800 27px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(`TIME ${fmtTime(g.timeMs)}`, 1246, 52);
  ctx.font = '700 22px system-ui, sans-serif'; ctx.fillStyle = '#ffc2dd';
  ctx.fillText(`LAST ${fmtTime(p.lastLap)}`, 1246, 84);
  ctx.fillText(`BEST ${fmtTime(p.bestLap)}`, 1246, 112);
  // speed giant bottom-right
  ctx.textAlign = 'right'; ctx.fillStyle = '#fff';
  ctx.font = '900 96px system-ui, sans-serif'; ctx.fillText(String(kmh(p.speed)), 1160, 690);
  ctx.font = '800 24px system-ui, sans-serif'; ctx.fillStyle = '#ffc2dd'; ctx.fillText('KM/H', 1246, 690);
  // boost bar bottom-left
  panel(ctx, 18, 606, 330, 92);
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('BOOST [SHIFT]', 34, 638);
  ctx.fillStyle = '#3a2432'; ctx.fillRect(34, 650, 298, 22);
  ctx.fillStyle = p.boosting ? '#33c4ff' : '#ff8fc0'; ctx.fillRect(34, 650, 298 * p.boost, 22);
  ctx.fillStyle = '#ffd7e8'; ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText('DRIFT / SLIPSTREAM TO CHARGE', 34, 690);
  // track progress top-centre
  panel(ctx, 440, 16, 400, 52);
  ctx.fillStyle = '#fff'; ctx.font = '800 15px system-ui'; ctx.textAlign = 'center'; ctx.fillText('TRACK', 640, 36);
  ctx.fillStyle = '#3a2432'; ctx.fillRect(462, 46, 356, 10);
  ctx.fillStyle = '#ff8fc0'; ctx.fillRect(462, 46, 356 * g.lapProgress, 10);
  for (const r of g.rivals) { const rp = (((r.lap - 1) + r.z / g.road.totalLen) % 1); ctx.fillStyle = r.color; ctx.fillRect(462 + 356 * ((r.z / g.road.totalLen)) - 3, 43, 6, 16); }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(462 + 356 * (p.z / g.road.totalLen), 51, 7, 0, 7); ctx.fill();
  // moment labels
  let label = g.banner;
  if (!label && p.drifting) label = 'DRIFT!';
  if (!label && p.boosting) label = 'BOOST!';
  if (!label && p.slipstream) label = 'SLIPSTREAM +BOOST';
  if (label) {
    ctx.textAlign = 'center'; ctx.font = '900 64px system-ui, sans-serif';
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(120,10,60,0.85)'; ctx.strokeText(label, 640, 180);
    ctx.fillStyle = label.includes('FINAL') ? '#ffd23e' : '#fff'; ctx.fillText(label, 640, 180);
  }
  if (p.offroad && g.state === 'play') { ctx.textAlign = 'center'; ctx.font = '800 26px system-ui'; ctx.fillStyle = '#ffd23e'; ctx.fillText('OFF ROAD!', 640, 224); }
}
function drawCenter(ctx, text, color) {
  ctx.textAlign = 'center'; ctx.font = '900 130px system-ui, sans-serif';
  ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(60,0,30,0.8)'; ctx.strokeText(text, 640, 330);
  ctx.fillStyle = color; ctx.fillText(text, 640, 330);
}
function drawTitle(ctx, g) {
  ctx.fillStyle = 'rgba(30,5,25,0.45)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 92px system-ui, sans-serif'; ctx.lineWidth = 14; ctx.strokeStyle = '#8e1f4d';
  ctx.strokeText(TITLE, 640, 210); ctx.fillStyle = '#fff'; ctx.fillText(TITLE, 640, 210);
  ctx.font = '900 54px system-ui, sans-serif'; ctx.fillStyle = '#ffc2dd'; ctx.fillText(SUBTITLE, 640, 276);
  ctx.font = '700 26px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('The twistiest bends of the family — drift the blossoms, charge BOOST!', 640, 330);
  if (Math.floor(g.frame / 30) % 2 === 0) { ctx.font = '900 36px system-ui'; ctx.fillStyle = '#ffd23e'; ctx.fillText('PRESS ENTER', 640, 620); }
  ctx.font = '600 20px system-ui'; ctx.fillStyle = '#ffe3ef';
  ctx.fillText('Arrows / WASD steer · Brake+steer = DRIFT · Shift/Space = BOOST · P pause', 640, 660);
}
function drawFinish(ctx, g) {
  ctx.fillStyle = 'rgba(25,4,20,0.72)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23e'; ctx.font = '900 58px system-ui';
  ctx.fillText('FINISH!', 640, 150);
  ctx.fillStyle = '#fff'; ctx.font = '900 96px system-ui';
  ctx.fillText(`FINAL POSITION ${g.player.finalPos}/8`, 640, 280);
  ctx.font = '900 72px system-ui'; ctx.fillText(`FINAL TIME ${fmtTime(g.timeMs)}`, 640, 380);
  ctx.font = '800 40px system-ui'; ctx.fillStyle = '#ffc2dd';
  ctx.fillText(`BEST LAP ${fmtTime(g.player.bestLap)}`, 640, 450);
  if (Math.floor(g.frame / 30) % 2 === 0) { ctx.font = '900 34px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText('PRESS ENTER TO RACE AGAIN', 640, 560); }
}
