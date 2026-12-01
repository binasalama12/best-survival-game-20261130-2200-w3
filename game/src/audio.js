let ctx = null;
let muted = false;
export function ensureAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
  } catch { ctx = null; }
}
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }
function tone(freq, dur, type, vol, slide) {
  try {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + dur);
  } catch { /* silent */ }
}
export function playChop() { tone(180, 0.09, "square", 0.06, -80); }
export function playPickup() { tone(620, 0.1, "sine", 0.07, 240); }
export function playHit() { tone(120, 0.12, "sawtooth", 0.09, -60); }
export function playEat() { tone(340, 0.14, "sine", 0.07, 120); }
export function playBuild() { tone(240, 0.16, "triangle", 0.09, 160); }
export function playSting() { tone(90, 0.4, "sawtooth", 0.1, -40); tone(140, 0.3, "sawtooth", 0.06, -60); }
