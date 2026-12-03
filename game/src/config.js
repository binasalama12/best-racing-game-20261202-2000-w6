// Sakura Circuit tuning: the twistiest layout of the family.
export const W = 1280, H = 720;
export const SEG_LEN = 200, RUMBLE = 3, ROAD_W = 1050, LANES = 3;
export const DRAW_DIST = 180, CAM_H = 1050, CAM_DEPTH = 0.84;
export const FOG = 5, TOTAL_LAPS = 3;
export const MAX_SPEED = SEG_LEN * 60;          // 12000 u/s ~ 240 km/h display
export const BOOST_SPEED = SEG_LEN * 78;
export const ACCEL = MAX_SPEED / 4.2, BRAKE = -MAX_SPEED * 0.85;
export const DECEL = -MAX_SPEED / 6, OFFROAD_DECEL = -MAX_SPEED * 0.75;
export const OFFROAD_LIMIT = MAX_SPEED / 4;
export const CENTRIFUGAL = 0.42;                 // STRONG: tight blossom bends shove hard
export const TITLE = 'SAKURA CIRCUIT';
export const SUBTITLE = 'BLOSSOM GP';
export const PALETTE = {
  skyTop: '#7ec8f7', skyMid: '#cfeeff', skyLow: '#ffe3ef',
  mountain: '#8d7fb8', mountainFar: '#b3a6d6', snow: '#ffffff',
  grassA: '#69b96a', grassB: '#5cab60', petalGround: '#f7c8dc',
  roadA: '#5d5d66', roadB: '#56565f', lane: '#ffffff',
  rumbleA: '#ffffff', rumbleB: '#e8457c',
  trunk: '#6b4226', blossomA: '#ffb7d5', blossomB: '#ff8fc0', blossomC: '#ffd7e8',
  petal: '#ffc2dd',
};
export function fmtTime(ms) {
  if (ms == null || !isFinite(ms)) return '--:--.---';
  const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), x = Math.floor(ms % 1000);
  return `${m}:${String(s).padStart(2, '0')}.${String(x).padStart(3, '0')}`;
}
export function kmh(speed) { return Math.round((speed / MAX_SPEED) * 240); }
