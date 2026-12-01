import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PALETTE, NAMES, DAY_SECONDS, DUSK_SECONDS, CYCLE_SECONDS, BRAZIER_LIGHT } from "./config.js";
import { phaseAt } from "./world.js";
import { drawRain, drawFog, drawFireflies } from "./weather.js";
import { mulberry32 } from "./rng.js";

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}
export function skyColor(cycleT) {
  if (cycleT < DAY_SECONDS) {
    const t = cycleT / DAY_SECONDS;
    return lerpColor(PALETTE.skyDay, "#a8b89a", Math.sin(t * Math.PI) * 0.4);
  }
  if (cycleT < DAY_SECONDS + DUSK_SECONDS) {
    const t = (cycleT - DAY_SECONDS) / DUSK_SECONDS;
    return lerpColor(PALETTE.skyDusk, PALETTE.skyNight, t);
  }
  return PALETTE.skyNight;
}
function darknessAlpha(cycleT) {
  if (cycleT < DAY_SECONDS) return 0;
  if (cycleT < DAY_SECONDS + DUSK_SECONDS) return ((cycleT - DAY_SECONDS) / DUSK_SECONDS) * 0.78;
  return 0.78;
}

const tuftRng = mulberry32(4242);
const TUFTS = [];
for (let i = 0; i < 260; i++) TUFTS.push({ x: tuftRng() * WORLD_W, y: tuftRng() * WORLD_H, h: 6 + tuftRng() * 10, ph: tuftRng() * 6.28 });

function drawReedStand(ctx, n, t) {
  ctx.save(); ctx.translate(n.x, n.y);
  if (n.depleted) { ctx.globalAlpha = 0.35; }
  for (let i = -2; i <= 2; i++) {
    const sway = Math.sin(t * 1.4 + n.sway + i) * 3;
    ctx.strokeStyle = PALETTE.reed; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(i * 6, 0); ctx.quadraticCurveTo(i * 6 + sway, -22, i * 7 + sway * 1.6, -40 - Math.abs(i) * -2); ctx.stroke();
    ctx.fillStyle = PALETTE.reedTip;
    ctx.beginPath(); ctx.ellipse(i * 7 + sway * 1.6, -42, 3, 6, 0, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}
function drawClayMound(ctx, n) {
  ctx.save(); ctx.translate(n.x, n.y);
  if (n.depleted) ctx.globalAlpha = 0.4;
  ctx.fillStyle = PALETTE.clayDark;
  ctx.beginPath(); ctx.ellipse(0, 2, 24, 10, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = PALETTE.clay;
  ctx.beginPath(); ctx.ellipse(0, -4, 20, 13, 0, Math.PI, 6.29); ctx.fill();
  ctx.strokeStyle = PALETTE.clayDark; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(-3, -5); ctx.lineTo(-8, -1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -13); ctx.lineTo(10, -6); ctx.stroke();
  ctx.restore();
}
function drawGlowcap(ctx, n, t) {
  ctx.save(); ctx.translate(n.x, n.y);
  if (n.depleted) { ctx.globalAlpha = 0.3; }
  const pulse = 0.7 + 0.3 * Math.sin(t * 2.4 + n.sway);
  ctx.fillStyle = "#cfe8d8";
  ctx.fillRect(-2.5, -12, 5, 12);
  ctx.fillStyle = PALETTE.glowcapCap;
  ctx.beginPath(); ctx.ellipse(0, -13, 12, 7, 0, Math.PI, 6.29); ctx.fill();
  ctx.fillStyle = "#eafff4";
  ctx.beginPath(); ctx.arc(-5, -15, 1.8, 0, 6.29); ctx.arc(4, -17, 1.5, 0, 6.29); ctx.arc(0, -12, 1.3, 0, 6.29); ctx.fill();
  ctx.globalAlpha = 0.28 * pulse;
  ctx.fillStyle = PALETTE.glowcap;
  ctx.beginPath(); ctx.arc(0, -12, 20, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawBrazier(ctx, s, t) {
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.strokeStyle = "#5a4632"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-6, -16); ctx.moveTo(10, 0); ctx.lineTo(6, -16); ctx.moveTo(0, 2); ctx.lineTo(0, -14); ctx.stroke();
  ctx.fillStyle = PALETTE.clay;
  ctx.beginPath(); ctx.ellipse(0, -17, 15, 6, 0, 0, 6.29); ctx.fill();
  const fl = 1 + Math.sin(t * 11 + s.x) * 0.18;
  ctx.fillStyle = PALETTE.fireDeep;
  ctx.beginPath(); ctx.ellipse(0, -24, 8 * fl, 12 * fl, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = PALETTE.fire;
  ctx.beginPath(); ctx.ellipse(0, -23, 5.4 * fl, 8.4 * fl, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = PALETTE.fireCore;
  ctx.beginPath(); ctx.ellipse(0, -21, 2.6, 4.4 * fl, 0, 0, 6.29); ctx.fill();
  ctx.restore();
}
function drawFence(ctx, s) {
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.strokeStyle = PALETTE.fence; ctx.lineWidth = 4;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 8, 4); ctx.lineTo(i * 8 + (i % 2), -22); ctx.stroke(); }
  ctx.strokeStyle = "#7a8438"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-19, -12); ctx.lineTo(19, -12); ctx.stroke();
  ctx.restore();
}
function drawHut(ctx, s) {
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.strokeStyle = "#4e3d28"; ctx.lineWidth = 6;
  for (const px of [-26, 26]) { ctx.beginPath(); ctx.moveTo(px, 16); ctx.lineTo(px, -22); ctx.stroke(); }
  ctx.fillStyle = PALETTE.hutWood;
  ctx.fillRect(-36, -52, 72, 32);
  ctx.fillStyle = PALETTE.hutRoof;
  ctx.beginPath(); ctx.moveTo(-44, -50); ctx.lineTo(0, -74); ctx.lineTo(44, -50); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#2e2416"; ctx.fillRect(-8, -42, 16, 22);
  ctx.fillStyle = PALETTE.fire; ctx.fillRect(14, -44, 10, 10);
  ctx.strokeStyle = "#6e5738"; ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-14, -16 + i * 7); ctx.lineTo(2, -16 + i * 7); ctx.stroke(); }
  ctx.strokeStyle = "#6e5738"; ctx.beginPath(); ctx.moveTo(-14, -18); ctx.lineTo(-14, 16); ctx.moveTo(2, -18); ctx.lineTo(2, 16); ctx.stroke();
  ctx.restore();
}
function drawStructure(ctx, s, t) {
  if (s.kind === "brazier") drawBrazier(ctx, s, t);
  else if (s.kind === "fence") drawFence(ctx, s);
  else drawHut(ctx, s);
}

function drawLurker(ctx, c, t, dimmed) {
  ctx.save(); ctx.translate(c.x, c.y);
  if (dimmed) ctx.globalAlpha = 0.45;
  ctx.scale(c.face, 1);
  const bob = Math.sin(c.wob) * 1.6;
  ctx.fillStyle = c.flashT > 0 ? "#c8e8e0" : PALETTE.lurker;
  // tail
  ctx.beginPath(); ctx.moveTo(-30, -2 + bob); ctx.quadraticCurveTo(-48, -8 + bob, -54, 2 + bob); ctx.quadraticCurveTo(-44, 4 + bob, -30, 4 + bob); ctx.closePath(); ctx.fill();
  // long low body
  ctx.beginPath(); ctx.ellipse(0, 0 + bob, 32, 11, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(26, -3 + bob, 13, 8, 0, 0, 6.29); ctx.fill();
  // stubby legs
  ctx.fillRect(-20, 8 + bob, 6, 7); ctx.fillRect(12, 8 + bob, 6, 7);
  // pale glowing eyes
  ctx.fillStyle = PALETTE.lurkerEye;
  ctx.beginPath(); ctx.arc(30, -5 + bob, 2.6, 0, 6.29); ctx.arc(22, -6 + bob, 2.2, 0, 6.29); ctx.fill();
  ctx.globalAlpha *= 0.5;
  ctx.beginPath(); ctx.arc(30, -5 + bob, 6, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, p, t) {
  ctx.save(); ctx.translate(p.x, p.y);
  const bob = (p.walkT > 0) ? Math.abs(Math.sin(p.walkT)) * 2.4 : 0;
  ctx.translate(0, -bob);
  if (p.hurtT > 0) ctx.globalAlpha = 0.65;
  // cloak
  ctx.fillStyle = PALETTE.cloakDark;
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(13, -8, 10, 12); ctx.lineTo(-10, 12); ctx.quadraticCurveTo(-13, -8, 0, -20); ctx.fill();
  ctx.fillStyle = PALETTE.cloak;
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(10, -9, 8, 10); ctx.lineTo(-8, 10); ctx.quadraticCurveTo(-10, -9, 0, -20); ctx.fill();
  // patch
  ctx.fillStyle = "#8a6a4e"; ctx.fillRect(2, -2, 5, 5);
  // head + hood
  ctx.fillStyle = PALETTE.skin;
  ctx.beginPath(); ctx.arc(0, -19, 6.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = PALETTE.cloakDark;
  ctx.beginPath(); ctx.arc(0, -21, 7.4, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  // swing arc / knife
  if (p.swingT > 0) {
    const k = 1 - p.swingT / 0.28;
    const ang = (-0.9 + k * 1.9) * p.face;
    ctx.save(); ctx.rotate(ang); ctx.translate(p.face * 16, -4);
    ctx.strokeStyle = "#d8d2c0"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.face * 13, -3); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "rgba(255,255,230,0.5)"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -4, 30, p.face > 0 ? -0.7 : Math.PI - 0.7, p.face > 0 ? 0.9 : Math.PI + 0.9, p.face < 0); ctx.stroke();
  }
  ctx.restore();
}

export function drawScene(ctx, state) {
  const { camX, camY } = state;
  const phase = phaseAt(state.cycleT);
  // sky band behind world edges
  ctx.fillStyle = skyColor(state.cycleT);
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(-camX, -camY);
  // ground
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  ctx.fillStyle = PALETTE.groundDark;
  for (let i = 0; i < TUFTS.length; i += 3) ctx.fillRect(TUFTS[i].x, TUFTS[i].y, 26, 14);
  // water pools
  for (const p of state.pools) {
    ctx.fillStyle = PALETTE.waterEdge;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx + 7, p.ry + 6, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = PALETTE.water;
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = "rgba(190,220,220,0.25)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(p.x - p.rx * 0.2, p.y - p.ry * 0.2, p.rx * 0.5, p.ry * 0.4, 0, 0.4, 2.2); ctx.stroke();
  }
  // reed tufts
  ctx.strokeStyle = "#6e7a3e"; ctx.lineWidth = 1.8;
  for (const tf of TUFTS) {
    if (tf.x < camX - 20 || tf.x > camX + VIEW_W + 20 || tf.y < camY - 20 || tf.y > camY + VIEW_H + 20) continue;
    ctx.beginPath(); ctx.moveTo(tf.x, tf.y); ctx.lineTo(tf.x + Math.sin(state.time + tf.ph) * 2, tf.y - tf.h); ctx.stroke();
  }
  // pickups
  for (const pk of state.pickups) {
    ctx.fillStyle = PALETTE.glowcapCap;
    ctx.beginPath(); ctx.ellipse(pk.x, pk.y - 3, 8, 5, 0, Math.PI, 6.29); ctx.fill();
    ctx.fillStyle = "#cfe8d8"; ctx.fillRect(pk.x - 1.6, pk.y - 3, 3.2, 5);
  }
  // nodes
  for (const n of state.nodes) {
    if (n.x < camX - 60 || n.x > camX + VIEW_W + 60 || n.y < camY - 70 || n.y > camY + VIEW_H + 60) continue;
    if (n.kind === "reed") drawReedStand(ctx, n, state.time);
    else if (n.kind === "clay") drawClayMound(ctx, n);
    else drawGlowcap(ctx, n, state.time);
  }
  // structures sorted with creatures/player by y roughly: structures first
  for (const s of state.structures) drawStructure(ctx, s, state.time);
  for (const c of state.creatures) drawLurker(ctx, c, state.time, false);
  drawPlayer(ctx, state.player, state.time);
  // gather progress ring
  const p = state.player;
  if (p.gatherNode && p.gatherT > 0) {
    const need = state.inv.knife ? 0.275 : 0.55;
    ctx.strokeStyle = "#ffe98a"; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(p.gatherNode.x, p.gatherNode.y - 30, 11, -Math.PI / 2, -Math.PI / 2 + (p.gatherT / need) * 6.29); ctx.stroke();
  }
  // particles
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // rain over world, under darkness slightly
  drawRain(ctx, state.weather);

  // night darkness with light cut-outs, composited on an offscreen layer
  // so the holes reveal the world beneath instead of erasing it
  const dark = darknessAlpha(state.cycleT);
  if (dark > 0.01) {
    if (!drawScene._darkLayer) {
      drawScene._darkLayer = document.createElement("canvas");
      drawScene._darkLayer.width = VIEW_W;
      drawScene._darkLayer.height = VIEW_H;
    }
    const dctx = drawScene._darkLayer.getContext("2d");
    dctx.clearRect(0, 0, VIEW_W, VIEW_H);
    dctx.globalCompositeOperation = "source-over";
    dctx.fillStyle = `rgba(4,10,9,${dark})`;
    dctx.fillRect(0, 0, VIEW_W, VIEW_H);
    dctx.globalCompositeOperation = "destination-out";
    const cut = (x, y, r, strength) => {
      const g = dctx.createRadialGradient(x, y, 8, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      dctx.fillStyle = g;
      dctx.beginPath(); dctx.arc(x, y, r, 0, 6.29); dctx.fill();
    };
    for (const s of state.structures) {
      if (s.kind !== "brazier") continue;
      cut(s.x - camX, s.y - camY, BRAZIER_LIGHT, 0.97);
    }
    cut(p.x - camX, p.y - camY, 88, 0.85);
    dctx.globalCompositeOperation = "source-over";
    ctx.drawImage(drawScene._darkLayer, 0, 0);
    // warm tint inside brazier light
    ctx.save();
    for (const s of state.structures) {
      if (s.kind !== "brazier") continue;
      const g = ctx.createRadialGradient(s.x - camX, s.y - camY, 6, s.x - camX, s.y - camY, BRAZIER_LIGHT);
      g.addColorStop(0, "rgba(255,196,107,0.20)");
      g.addColorStop(1, "rgba(255,196,107,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(s.x - camX, s.y - camY, BRAZIER_LIGHT, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }

  drawFog(ctx, state.weather, camX, camY);
  drawFireflies(ctx, state.weather, phase);

  // floaters (screen space)
  ctx.save();
  ctx.font = "bold 16px sans-serif"; ctx.textAlign = "center";
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / f.life);
    ctx.fillStyle = f.color;
    ctx.strokeStyle = "rgba(0,0,0,0.6)"; ctx.lineWidth = 3;
    const sx = f.x - camX, sy = f.y - camY;
    ctx.strokeText(f.text, sx, sy); ctx.fillText(f.text, sx, sy);
  }
  ctx.restore();
  drawHud(ctx, state);
}

function bar(ctx, x, y, w, frac, color, label, val) {
  ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.fillRect(x - 4, y - 4, w + 8, 26);
  ctx.fillStyle = "#2a2a22"; ctx.fillRect(x, y, w, 14);
  ctx.fillStyle = color; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), 14);
  ctx.fillStyle = "#fff"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "left";
  ctx.fillText(`${label} ${Math.ceil(val)}`, x + 2, y + 12);
}

export function drawHud(ctx, state) {
  const p = state.player;
  bar(ctx, 18, 16, 210, p.hp / 100, "#d84a3a", "HEALTH", p.hp);
  bar(ctx, 18, 48, 210, p.hunger / 100, "#e8933a", "HUNGER", p.hunger);
  // day disc top-right
  const phase = phaseAt(state.cycleT);
  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.beginPath(); ctx.arc(VIEW_W - 52, 46, 34, 0, 6.29); ctx.fill();
  ctx.fillStyle = phase === "night" ? "#c8d4e8" : phase === "dusk" ? "#e8a86b" : "#ffe98a";
  ctx.beginPath(); ctx.arc(VIEW_W - 52, 46, phase === "night" ? 13 : 16, 0, 6.29); ctx.fill();
  if (phase === "night") { ctx.fillStyle = "rgba(0,0,0,0.55)"; ctx.beginPath(); ctx.arc(VIEW_W - 46, 41, 11, 0, 6.29); ctx.fill(); }
  ctx.fillStyle = "#fff"; ctx.font = "bold 15px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("Day " + state.day, VIEW_W - 52, 100);
  ctx.restore();
  // inventory slots bottom-center
  const slots = [
    { label: NAMES.reed, count: state.inv.reed, color: PALETTE.reed, hint: "" },
    { label: NAMES.clay, count: state.inv.clay, color: "#b08a5e", hint: "" },
    { label: NAMES.food, count: state.inv.food, color: PALETTE.glowcapCap, hint: "Q" },
    { label: NAMES.brazier, count: "", color: PALETTE.fire, hint: "1" },
    { label: NAMES.fence, count: "", color: PALETTE.fence, hint: "2" },
    { label: state.inv.knife ? NAMES.knife : NAMES.hut, count: "", color: "#d8d2c0", hint: state.inv.knife ? "" : "3" },
  ];
  const sw = 86, gap = 8, total = slots.length * sw + (slots.length - 1) * gap;
  let sx = (VIEW_W - total) / 2;
  const sy = VIEW_H - 74;
  ctx.textAlign = "center";
  for (const s of slots) {
    ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(sx, sy, sw, 60);
    ctx.strokeStyle = "rgba(255,255,255,0.25)"; ctx.lineWidth = 1.4; ctx.strokeRect(sx, sy, sw, 60);
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.arc(sx + sw / 2, sy + 20, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "bold 13px sans-serif";
    ctx.fillText(s.count === "" ? s.label : `${s.label} ${s.count}`, sx + sw / 2, sy + 46);
    if (s.hint) { ctx.fillStyle = "#ffe98a"; ctx.font = "bold 11px sans-serif"; ctx.fillText(s.hint, sx + sw - 10, sy + 14); }
    sx += sw + gap;
  }
  // knife owned badge
  if (state.inv.knife) {
    ctx.fillStyle = "#ffe98a"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Clay Knife equipped — gathering is faster", VIEW_W / 2, VIEW_H - 84);
  }
  // controls hint bottom-left
  ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(10, VIEW_H - 108, 252, 94);
  ctx.fillStyle = "#e8e8d8"; ctx.font = "12.5px sans-serif"; ctx.textAlign = "left";
  ctx.fillText("WASD / Arrows — move", 20, VIEW_H - 86);
  ctx.fillText("Hold E — gather    J / Click — swing", 20, VIEW_H - 66);
  ctx.fillText("Q — eat glowcap    1-4 — build", 20, VIEW_H - 46);
  ctx.fillText("M — mute    Survive the foggy nights", 20, VIEW_H - 26);
}

export function drawTitle(ctx, state) {
  drawScene(ctx, state);
  ctx.fillStyle = "rgba(6,12,10,0.62)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#eaffc8"; ctx.font = "bold 64px Georgia, serif";
  ctx.fillText(NAMES.title, VIEW_W / 2, 250);
  ctx.fillStyle = "#cfe0c0"; ctx.font = "21px sans-serif";
  ctx.fillText("Moss the reed-cutter ekes out a life in a dripping, fog-bound swamp.", VIEW_W / 2, 300);
  ctx.fillText("Gather reeds, clay and glowcaps by day. Build firelight before the lurkers slide in.", VIEW_W / 2, 332);
  ctx.fillStyle = "#ffe98a"; ctx.font = "bold 24px sans-serif";
  ctx.fillText("Press Enter or click to begin", VIEW_W / 2, 410);
  ctx.fillStyle = "#aebfa5"; ctx.font = "15px sans-serif";
  ctx.fillText("Glowcaps regrow — your staple food. Fog hides the mire lurkers; only firelight reveals them.", VIEW_W / 2, 452);
}

export function drawGameOver(ctx, state) {
  drawScene(ctx, state);
  ctx.fillStyle = "rgba(8,4,4,0.7)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#f0907a"; ctx.font = "bold 56px Georgia, serif";
  ctx.fillText("The mire claims another", VIEW_W / 2, 280);
  ctx.fillStyle = "#fff"; ctx.font = "24px sans-serif";
  ctx.fillText(`Moss survived ${state.day} day${state.day === 1 ? "" : "s"} in Duskmire Hollow.`, VIEW_W / 2, 336);
  ctx.fillStyle = "#ffe98a"; ctx.font = "bold 20px sans-serif";
  ctx.fillText("Press Enter to try again", VIEW_W / 2, 400);
}
