// Procedural WebAudio blips — no audio files. Created on first user gesture.
let ctx = null;
export function ensureAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
function tone(freq, dur, type = 'sine', gain = 0.07, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
export function playSound(name, muted) {
  if (muted || !ctx) return;
  if (name === 'step') tone(170, 0.05, 'triangle', 0.02);
  else if (name === 'bump' || name === 'denied') tone(95, 0.1, 'square', 0.05);
  else if (name === 'hit' || name === 'throw') { tone(150, 0.13, 'sawtooth', 0.08); }
  else if (name === 'hurt' || name === 'dead') tone(120, 0.3, 'sawtooth', 0.09);
  else if (name === 'cross') tone(440, 0.16, 'triangle', 0.06);
  else if (name === 'quest' || name === 'victory') [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.26, 'triangle', 0.08, i * 0.11));
  else if (name === 'flare') tone(880, 0.2, 'sine', 0.07);
}
