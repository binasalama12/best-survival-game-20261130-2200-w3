import { mulberry32, range, intRange } from "./rng.js";
import { createWeather, stepWeather } from "./weather.js";
import {
  WORLD_W, WORLD_H, VIEW_W, VIEW_H, PLAYER_SPEED, PLAYER_SPEED_WATER, PLAYER_RADIUS,
  DAY_SECONDS, DUSK_SECONDS, NIGHT_SECONDS, CYCLE_SECONDS, HUNGER_DRAIN_PER_SEC,
  STARVE_DPS, EAT_HUNGER, GATHER_RANGE, GATHER_TIME, GATHER_TIME_KNIFE,
  SWING_TIME, SWING_RANGE, SWING_DAMAGE, LURKER_SPEED, LURKER_HP, LURKER_DAMAGE,
  LURKER_HIT_INTERVAL, LURKER_SIGHT, BRAZIER_HEAL_RADIUS, HUT_KEEP_AWAY,
  BRAZIER_KEEP_AWAY, NODE_COUNTS, MUSHROOM_REGROW_SECONDS, BUILD_COSTS,
} from "./config.js";
import { playChop, playPickup, playHit, playEat, playBuild, playSting } from "./audio.js";

export function phaseAt(cycleT) {
  if (cycleT < DAY_SECONDS) return "day";
  if (cycleT < DAY_SECONDS + DUSK_SECONDS) return "dusk";
  return "night";
}
export function cycleProgress(cycleT) { return cycleT / CYCLE_SECONDS; }

function makePools(rng) {
  const pools = [];
  for (let i = 0; i < 14; i++) pools.push({ x: range(rng, 120, WORLD_W - 120), y: range(rng, 120, WORLD_H - 120), rx: range(rng, 90, 210), ry: range(rng, 55, 120) });
  return pools;
}
export function inWater(state, x, y) {
  for (const p of state.pools) {
    const dx = (x - p.x) / p.rx, dy = (y - p.y) / p.ry;
    if (dx * dx + dy * dy < 1) return true;
  }
  return false;
}

function scatterNodes(rng, kind, count, pools) {
  const nodes = [];
  let guard = 0;
  while (nodes.length < count && guard++ < 4000) {
    const x = range(rng, 60, WORLD_W - 60), y = range(rng, 60, WORLD_H - 60);
    if (Math.hypot(x - WORLD_W / 2, y - WORLD_H / 2) < 90) continue;
    nodes.push({ kind, x, y, yield: intRange(rng, 3, 5), maxYield: 5, depleted: false, regrowT: 0, sway: rng() * 6.28 });
  }
  return nodes;
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const pools = makePools(rng);
  const nodes = [
    ...scatterNodes(rng, "reed", NODE_COUNTS.reed, pools),
    ...scatterNodes(rng, "clay", NODE_COUNTS.clay, pools),
    ...scatterNodes(rng, "glowcap", NODE_COUNTS.glowcap, pools),
  ];
  return {
    seed, rng, pools, nodes,
    day: 1, cycleT: DAY_SECONDS * 0.18, time: 0,
    player: { x: WORLD_W / 2, y: WORLD_H / 2, hp: 100, hunger: 100, face: 1, swingT: 0, walkT: 0, gatherT: 0, gatherNode: null, hurtT: 0 },
    inv: { reed: 0, clay: 0, food: 0, knife: false },
    structures: [], creatures: [], particles: [], floaters: [], pickups: [],
    weather: createWeather(seed),
    camX: WORLD_W / 2 - VIEW_W / 2, camY: WORLD_H / 2 - VIEW_H / 2,
    over: false, spawnT: 0, phase: "day",
  };
}

export function nearestNode(state) {
  const p = state.player;
  let best = null, bd = GATHER_RANGE;
  for (const n of state.nodes) {
    if (n.depleted) continue;
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

function addFloater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color: color || "#fff6d8", t: 0, life: 1.3 });
}
function burst(state, x, y, color, n, spread) {
  for (let i = 0; i < n; i++) {
    const a = state.rng() * 6.28, s = range(state.rng, 30, spread || 110);
    state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, t: 0, life: range(state.rng, 0.3, 0.7), color, r: range(state.rng, 2, 4.5) });
  }
}

export function tryEat(state) {
  const p = state.player;
  if (state.inv.food <= 0) { addFloater(state, p.x, p.y - 30, "No glowcaps", "#f0a080"); return false; }
  if (p.hunger >= 100) { addFloater(state, p.x, p.y - 30, "Already full", "#f0d8a0"); return false; }
  state.inv.food -= 1;
  p.hunger = Math.min(100, p.hunger + EAT_HUNGER);
  playEat();
  addFloater(state, p.x, p.y - 30, "+Glowcap meal", "#9fe8c8");
  return true;
}

export function tryBuild(state, kind) {
  const cost = BUILD_COSTS[kind];
  if (!cost) return false;
  const p = state.player;
  if (kind === "knife" && state.inv.knife) { addFloater(state, p.x, p.y - 30, "Knife already made", "#f0d8a0"); return false; }
  if (state.inv.reed < cost.reed) { addFloater(state, p.x, p.y - 30, "Need more reeds", "#f0907a"); return false; }
  if (state.inv.clay < cost.clay) { addFloater(state, p.x, p.y - 30, "Need more clay", "#f0907a"); return false; }
  state.inv.reed -= cost.reed; state.inv.clay -= cost.clay;
  if (kind === "knife") {
    state.inv.knife = true;
    addFloater(state, p.x, p.y - 30, "Made: Clay Knife", "#ffe98a");
  } else {
    const x = p.x + p.face * 46, y = p.y + 6;
    state.structures.push({ kind, x, y, t: 0 });
    const label = kind === "brazier" ? "Brazier" : kind === "fence" ? "Reed Fence" : "Stilt Hut";
    addFloater(state, x, y - 34, "Built: " + label, "#ffe98a");
    burst(state, x, y, "#d8cf7a", 8, 90);
  }
  playBuild();
  return true;
}

function spawnLurker(state) {
  const rng = state.rng;
  const side = intRange(rng, 0, 3);
  let x, y;
  if (side === 0) { x = 30; y = range(rng, 40, WORLD_H - 40); }
  else if (side === 1) { x = WORLD_W - 30; y = range(rng, 40, WORLD_H - 40); }
  else if (side === 2) { x = range(rng, 40, WORLD_W - 40); y = 30; }
  else { x = range(rng, 40, WORLD_W - 40); y = WORLD_H - 30; }
  state.creatures.push({ x, y, hp: LURKER_HP, face: 1, hitT: 0, flashT: 0, wob: rng() * 6.28 });
  playSting();
}

export function stepWorld(state, input, dt) {
  if (state.over) return;
  const p = state.player;
  state.time += dt;
  state.cycleT += dt;
  if (state.cycleT >= CYCLE_SECONDS) { state.cycleT -= CYCLE_SECONDS; state.day += 1; }
  state.phase = phaseAt(state.cycleT);
  stepWeather(state.weather, dt, state.phase);

  // movement
  let mx = 0, my = 0;
  if (input.isDown("w", "arrowup")) my -= 1;
  if (input.isDown("s", "arrowdown")) my += 1;
  if (input.isDown("a", "arrowleft")) mx -= 1;
  if (input.isDown("d", "arrowright")) mx += 1;
  const mag = Math.hypot(mx, my) || 1;
  const wet = inWater(state, p.x, p.y);
  const speed = wet ? PLAYER_SPEED_WATER : PLAYER_SPEED;
  if (mx || my) {
    p.x += (mx / mag) * speed * dt;
    p.y += (my / mag) * speed * dt;
    p.face = mx !== 0 ? Math.sign(mx) : p.face;
    p.walkT += dt * 9;
  }
  p.x = Math.max(PLAYER_RADIUS, Math.min(WORLD_W - PLAYER_RADIUS, p.x));
  p.y = Math.max(PLAYER_RADIUS, Math.min(WORLD_H - PLAYER_RADIUS, p.y));
  state.camX = Math.max(0, Math.min(WORLD_W - VIEW_W, p.x - VIEW_W / 2));
  state.camY = Math.max(0, Math.min(WORLD_H - VIEW_H, p.y - VIEW_H / 2));

  // gather
  const node = nearestNode(state);
  const wantGather = input.isDown("e");
  if (wantGather && node) {
    if (p.gatherNode !== node) { p.gatherNode = node; p.gatherT = 0; }
    p.gatherT += dt;
    const need = state.inv.knife ? GATHER_TIME_KNIFE : GATHER_TIME;
    if (p.gatherT >= need) {
      p.gatherT = 0;
      node.yield -= 1;
      const key = node.kind === "reed" ? "reed" : node.kind === "clay" ? "clay" : "food";
      state.inv[key] += 1;
      const label = node.kind === "reed" ? "+1 Reeds" : node.kind === "clay" ? "+1 Clay" : "+1 Glowcaps";
      addFloater(state, node.x, node.y - 26, label, "#eaffc8");
      burst(state, node.x, node.y - 8, node.kind === "reed" ? "#a8b545" : node.kind === "clay" ? "#b08a5e" : "#7fe8c8", 5, 80);
      playChop();
      if (node.yield <= 0) {
        node.depleted = true;
        node.regrowT = node.kind === "glowcap" ? MUSHROOM_REGROW_SECONDS : 0;
      }
    }
  } else { p.gatherNode = null; p.gatherT = 0; }

  for (const n of state.nodes) {
    if (n.depleted && n.kind === "glowcap") {
      n.regrowT -= dt;
      if (n.regrowT <= 0) { n.depleted = false; n.yield = intRange(state.rng, 3, 5); }
    }
  }

  // attack
  if (p.swingT > 0) p.swingT -= dt;
  if ((input.wasPressed("j") || input.mouse.clicked) && p.swingT <= 0) {
    p.swingT = SWING_TIME;
    playHit();
    for (const c of state.creatures) {
      const dx = c.x - p.x, dy = c.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < SWING_RANGE + 22 && Math.sign(dx || p.face) === p.face) {
        c.hp -= SWING_DAMAGE; c.flashT = 0.15;
        c.x += (dx / (d || 1)) * 26; c.y += (dy / (d || 1)) * 14;
        burst(state, c.x, c.y, "#e8f4c8", 5, 100);
      }
    }
  }
  if (p.hurtT > 0) p.hurtT -= dt;

  // actions
  if (input.wasPressed("q")) tryEat(state);
  if (input.wasPressed("1")) tryBuild(state, "brazier");
  if (input.wasPressed("2")) tryBuild(state, "fence");
  if (input.wasPressed("3")) tryBuild(state, "hut");
  if (input.wasPressed("4")) tryBuild(state, "knife");

  // hunger / health
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN_PER_SEC * dt);
  if (p.hunger <= 0) p.hp -= STARVE_DPS * dt;
  for (const s of state.structures) {
    s.t += dt;
    if (s.kind === "brazier" && p.hunger > 50 && Math.hypot(s.x - p.x, s.y - p.y) < BRAZIER_HEAL_RADIUS) {
      p.hp = Math.min(100, p.hp + dt * 1);
    }
    if (s.kind === "brazier" && state.rng() < dt * 6) {
      state.particles.push({ x: s.x + range(state.rng, -6, 6), y: s.y - 18, vx: range(state.rng, -6, 6), vy: -42, t: 0, life: 0.9, color: "rgba(200,200,200,0.6)", r: 3.5 });
    }
  }

  // lurkers at night
  const maxLurkers = 3 + state.day;
  if (state.phase === "night") {
    state.spawnT -= dt;
    if (state.spawnT <= 0 && state.creatures.length < maxLurkers) { spawnLurker(state); state.spawnT = 3.5; }
  }
  for (const c of state.creatures) {
    if (c.flashT > 0) c.flashT -= dt;
    if (c.hitT > 0) c.hitT -= dt;
    c.wob += dt * 5;
    const dx = p.x - c.x, dy = p.y - c.y;
    const d = Math.hypot(dx, dy) || 1;
    let vx = 0, vy = 0;
    if (d < LURKER_SIGHT) { vx = (dx / d) * LURKER_SPEED; vy = (dy / d) * LURKER_SPEED; c.face = Math.sign(dx) || 1; }
    else { vx = Math.cos(c.wob * 0.4) * 26; vy = Math.sin(c.wob * 0.3) * 20; }
    // kept away by firelight, fences and the hut
    for (const s of state.structures) {
      const sd = Math.hypot(s.x - c.x, s.y - c.y);
      const keep = s.kind === "brazier" ? BRAZIER_KEEP_AWAY : s.kind === "hut" ? HUT_KEEP_AWAY : 30;
      if (sd < keep + 26) { vx += ((c.x - s.x) / (sd || 1)) * 130; vy += ((c.y - s.y) / (sd || 1)) * 130; }
    }
    // fences block: stop at fence line
    let blocked = false;
    for (const s of state.structures) {
      if (s.kind !== "fence") continue;
      if (Math.hypot(s.x - (c.x + vx * dt), s.y - (c.y + vy * dt)) < 26) blocked = true;
    }
    if (!blocked) { c.x += vx * dt; c.y += vy * dt; }
    c.x = Math.max(20, Math.min(WORLD_W - 20, c.x));
    c.y = Math.max(20, Math.min(WORLD_H - 20, c.y));
    if (d < 34 && c.hitT <= 0) {
      c.hitT = LURKER_HIT_INTERVAL;
      p.hp -= LURKER_DAMAGE; p.hurtT = 0.3;
      playSting();
      burst(state, p.x, p.y, "#ff9a7a", 6, 100);
    }
  }
  // deaths -> food drops
  for (let i = state.creatures.length - 1; i >= 0; i--) {
    const c = state.creatures[i];
    if (c.hp <= 0) {
      burst(state, c.x, c.y, "#7fe8c8", 10, 120);
      const drops = intRange(state.rng, 1, 2);
      for (let k = 0; k < drops; k++) state.pickups.push({ x: c.x + range(state.rng, -16, 16), y: c.y + range(state.rng, -10, 10), t: 0 });
      state.creatures.splice(i, 1);
      playPickup();
    }
  }
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i]; pk.t += dt;
    if (Math.hypot(pk.x - p.x, pk.y - p.y) < 26) {
      state.inv.food += 1;
      addFloater(state, p.x, p.y - 30, "+1 Glowcaps", "#9fe8c8");
      playPickup();
      state.pickups.splice(i, 1);
    }
  }

  // particles & floaters
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i]; pt.t += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 60 * dt;
    if (pt.t > pt.life) state.particles.splice(i, 1);
  }
  for (let i = state.floaters.length - 1; i >= 0; i--) {
    const f = state.floaters[i]; f.t += dt; f.y -= 26 * dt;
    if (f.t > f.life) state.floaters.splice(i, 1);
  }

  if (p.hp <= 0) { p.hp = 0; state.over = true; }
}
