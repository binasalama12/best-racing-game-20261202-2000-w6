// Procedural WebAudio: engine hum follows speed, skid, boost whoosh, beeps.
export function createAudio() {
  let ctx = null, osc = null, gain = null, skidGain = null;
  function ensure() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      osc = ctx.createOscillator(); gain = ctx.createGain();
      osc.type = 'sawtooth'; osc.frequency.value = 55; gain.gain.value = 0.0;
      const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 700;
      osc.connect(filt); filt.connect(gain); gain.connect(ctx.destination); osc.start();
      const skidOsc = ctx.createOscillator(); skidGain = ctx.createGain();
      skidOsc.type = 'square'; skidOsc.frequency.value = 320; skidGain.gain.value = 0;
      skidOsc.connect(skidGain); skidGain.connect(ctx.destination); skidOsc.start();
    } catch { ctx = null; }
  }
  function beep(freq, dur = 0.14, vol = 0.16, when = 0) {
    if (!ctx) return;
    const o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = 'square'; o.frequency.value = freq;
    gn.gain.setValueAtTime(vol, ctx.currentTime + when);
    gn.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
    o.connect(gn); gn.connect(ctx.destination); o.start(ctx.currentTime + when); o.stop(ctx.currentTime + when + dur);
  }
  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    update(speedPct, drifting, boosting) {
      if (!ctx) return;
      osc.frequency.value = 55 + speedPct * 165 + (boosting ? 40 : 0);
      gain.gain.value = 0.028 + speedPct * 0.05;
      skidGain.gain.value = drifting ? 0.02 : 0;
    },
    countBeep(final) { beep(final ? 880 : 440, final ? 0.3 : 0.14); },
    lapBeep() { beep(660, 0.12); beep(990, 0.18, 0.16, 0.12); },
    finishJingle() { [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.22, 0.15, i * 0.13)); },
  };
}
