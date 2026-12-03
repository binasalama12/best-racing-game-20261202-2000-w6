// Player car state.
export function createPlayer() {
  return {
    x: 0, z: 0, speed: 0, steer: 0,
    boost: 0.35, boosting: false, drifting: false, driftDir: 0,
    offroad: false, slipstream: false, lap: 1, lapStart: 0, lastLap: null, bestLap: null,
    totalTime: 0, finished: false, finalPos: 0, skid: 0, bumpTimer: 0,
  };
}
