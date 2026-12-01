import { mulberry32, range } from "./rng.js";
import { VIEW_W, VIEW_H, PALETTE } from "./config.js";

export function createWeather(seed) {
  const rng = mulberry32(seed * 7919 + 13);
  const drops = [];
  for (let i = 0; i < 130; i++) drops.push({ x: rng() * VIEW_W, y: rng() * VIEW_H, s: range(rng, 420, 700), len: range(rng, 9, 16) });
  const flies = [];
  for (let i = 0; i < 26; i++) flies.push({ x: rng() * VIEW_W, y: rng() * VIEW_H, ph: rng() * 6.28, sp: range(rng, 6, 18) });
  const fogBands = [];
  for (let i = 0; i < 6; i++) fogBands.push({ y: rng() * VIEW_H, h: range(rng, 40, 110), off: rng() * 900, sp: range(rng, 4, 12) });
  return { drops, flies, fogBands, t: 0, rainLevel: 0.85, fogLevel: 0 };
}

export function stepWeather(state, dt, phase) {
  const w = state;
  w.t += dt;
  // drizzle most of the time; eases a little at midday
  w.rainLevel = phase === "night" ? 0.65 : phase === "dusk" ? 0.8 : 0.9;
  w.fogLevel = phase === "night" ? 1 : phase === "dusk" ? 0.55 : 0.12;
  for (const d of w.drops) {
    d.y += d.s * dt; d.x += d.s * 0.18 * dt;
    if (d.y > VIEW_H) { d.y = -20; d.x = (d.x * 7919 + w.t * 131) % VIEW_W; }
  }
  for (const f of w.flies) { f.ph += dt * 1.7; }
  for (const b of w.fogBands) b.off += b.sp * dt;
}

export function drawRain(ctx, state) {
  const w = state;
  const n = Math.floor(w.drops.length * w.rainLevel);
  ctx.strokeStyle = PALETTE.rain;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const d = w.drops[i];
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x - d.len * 0.18, d.y + d.len);
  }
  ctx.stroke();
}

export function drawFog(ctx, state, camX, camY) {
  const w = state;
  if (w.fogLevel <= 0.02) return;
  ctx.save();
  for (const b of w.fogBands) {
    const y = ((b.y + Math.sin(w.t * 0.1 + b.y) * 8) % VIEW_H);
    const grad = ctx.createLinearGradient(0, y - b.h, 0, y + b.h);
    const a = 0.20 * w.fogLevel;
    grad.addColorStop(0, "rgba(200,215,205,0)");
    grad.addColorStop(0.5, `rgba(200,215,205,${a})`);
    grad.addColorStop(1, "rgba(200,215,205,0)");
    ctx.fillStyle = grad;
    const xoff = -((b.off + camX * 0.3) % 300);
    ctx.fillRect(xoff - 300, y - b.h, VIEW_W + 600, b.h * 2);
  }
  ctx.restore();
}

export function drawFireflies(ctx, state, phase) {
  if (phase !== "night" && phase !== "dusk") return;
  const w = state;
  ctx.save();
  for (const f of w.flies) {
    const x = f.x + Math.sin(f.ph) * 22;
    const y = f.y + Math.cos(f.ph * 0.8) * 14;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(f.ph * 1.6));
    ctx.globalAlpha = tw * (phase === "night" ? 0.95 : 0.6);
    ctx.fillStyle = "#ffe98a";
    ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.29); ctx.fill();
    ctx.globalAlpha = tw * 0.25;
    ctx.beginPath(); ctx.arc(x, y, 7, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}
