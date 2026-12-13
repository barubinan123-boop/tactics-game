// Emberfall Tactics — tiny WebAudio bleeps, no audio files needed.
let ctx = null, enabled = true;
export function setSound(on) { enabled = on; }
function tone(freq, dur, type = 'triangle', vol = 0.12, slide = 0) {
  if (!enabled) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
  } catch (e) { /* audio is decoration */ }
}
export const sfx = {
  select: () => tone(660, 0.07),
  move: () => tone(330, 0.12, 'sine', 0.08, 160),
  hit: () => { tone(180, 0.16, 'sawtooth', 0.14, -90); tone(90, 0.2, 'square', 0.08); },
  crit: () => { tone(880, 0.2, 'sawtooth', 0.14, 520); tone(1320, 0.28, 'triangle', 0.12); },
  miss: () => tone(520, 0.14, 'sine', 0.08, -260),
  heal: () => { tone(523, 0.16); setTimeout(() => tone(784, 0.22), 110); },
  death: () => tone(220, 0.45, 'sawtooth', 0.12, -160),
  turn: () => { tone(392, 0.14); setTimeout(() => tone(587, 0.2), 130); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3), i * 150)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.34), i * 170)),
};
