// Tiny synthesised sound effects: no audio files needed.
let ctx = null, enabled = true;
export const setSound = on => { enabled = on; };
function tone(freq, start, dur, type = 'sine', vol = 0.18) {
  if (!enabled) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + start;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05);
  } catch {}
}
const buzz = ms => { try { enabled && navigator.vibrate && navigator.vibrate(ms); } catch {} };
export const sfx = {
  correct() { tone(660, 0, 0.12, 'triangle'); tone(990, 0.09, 0.22, 'triangle'); buzz(30); },
  wrong() { tone(220, 0, 0.18, 'sine', 0.12); tone(180, 0.12, 0.25, 'sine', 0.1); buzz([40, 40, 40]); },
  tap() { tone(520, 0, 0.05, 'triangle', 0.08); },
  coin() { tone(1046, 0, 0.08, 'square', 0.08); tone(1568, 0.07, 0.18, 'square', 0.08); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.16)); buzz([60, 40, 120]); },
  level() { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.09, 0.35, 'triangle', 0.16)); buzz([80, 50, 80, 50, 200]); }
};
