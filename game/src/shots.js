import { createWorld } from "./world.js";
import { DAY_SECONDS, DUSK_SECONDS, VIEW_W, VIEW_H } from "./config.js";

function placeCluster(world, px, py) {
  // put a readable cluster of each node kind around the player
  const spots = [
    { kind: "reed", dx: -70, dy: -30 }, { kind: "reed", dx: 60, dy: -55 },
    { kind: "clay", dx: 85, dy: 35 }, { kind: "glowcap", dx: -55, dy: 50 },
    { kind: "glowcap", dx: 30, dy: 70 }, { kind: "reed", dx: -110, dy: 25 },
  ];
  let idx = 0;
  for (const s of spots) {
    const node = world.nodes.find((n) => n.kind === s.kind && !n._shotUsed);
    if (!node) continue;
    node._shotUsed = true;
    node.x = px + s.dx; node.y = py + s.dy; node.depleted = false; node.yield = 4;
    idx++;
  }
  // a water pool near the cluster
  world.pools[0].x = px + 210; world.pools[0].y = py - 110;
  world.pools[0].rx = 120; world.pools[0].ry = 68;
  // keep every other pool clear of the staged cluster so Moss stays readable
  for (let i = 1; i < world.pools.length; i++) {
    const pool = world.pools[i];
    const dx = pool.x - px, dy = pool.y - py;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 330) {
      pool.x = Math.max(140, Math.min(2420, px + (dx / d) * 560));
      pool.y = Math.max(120, Math.min(1320, py + (dy / d) * 560));
    }
  }
  return idx;
}
function frame(world) {
  const p = world.player;
  world.camX = Math.max(0, Math.min(2560 - VIEW_W, p.x - VIEW_W / 2));
  world.camY = Math.max(0, Math.min(1440 - VIEW_H, p.y - VIEW_H / 2));
}
function fresh(seed, cycleT) {
  const w = createWorld(seed);
  w.cycleT = cycleT; w.day = 1; w.time = 2.5;
  w.player.x = 900; w.player.y = 640;
  return w;
}

export function stageShot(name, world) {
  const seed = world.seed;
  let w;
  if (name === "cover") {
    w = fresh(seed, DAY_SECONDS * 0.30);
    placeCluster(w, w.player.x, w.player.y);
    w.inv = { reed: 6, clay: 2, food: 3, knife: false };
    w.player.hp = 96; w.player.hunger = 78; w.player.face = 1;
  } else if (name === "gather") {
    w = fresh(seed, DAY_SECONDS * 0.68);
    placeCluster(w, w.player.x, w.player.y);
    const reed = w.nodes.find((n) => n.kind === "reed" && n._shotUsed);
    if (reed) { w.player.x = reed.x - 26; w.player.y = reed.y + 6; w.player.gatherNode = reed; w.player.gatherT = 0.3; }
    w.player.swingT = 0.16; w.player.face = 1;
    for (let i = 0; i < 6; i++) {
      w.particles.push({ x: w.player.x + 42, y: w.player.y - 16 + i * 5, vx: 20, vy: -10, t: 0.05, life: 1.4, color: "#b8c95e", r: 3.6 });
    }
    w.floaters.push({ x: w.player.x + 30, y: w.player.y - 44, text: "+1 Reeds", color: "#eaffc8", t: 0.1, life: 3 });
    w.inv = { reed: 9, clay: 3, food: 4, knife: false };
    w.player.hp = 92; w.player.hunger = 66;
  } else if (name === "built") {
    w = fresh(seed, DAY_SECONDS + 8);
    const px = w.player.x, py = w.player.y;
    w.structures.push({ kind: "brazier", x: px + 62, y: py + 10, t: 3 });
    w.structures.push({ kind: "hut", x: px - 120, y: py - 30, t: 0 });
    w.structures.push({ kind: "fence", x: px + 120, y: py - 55, t: 0 });
    w.structures.push({ kind: "fence", x: px + 128, y: py + 55, t: 0 });
    for (let i = 0; i < 5; i++) w.particles.push({ x: px + 62, y: py - 26 - i * 9, vx: 2, vy: -20, t: 0.05, life: 2.2, color: "rgba(205,205,205,0.65)", r: 4.2 });
    w.floaters.push({ x: px + 62, y: py - 52, text: "Built: Brazier", color: "#ffe98a", t: 0.1, life: 3 });
    w.inv = { reed: 3, clay: 1, food: 5, knife: false };
    w.player.hp = 88; w.player.hunger = 54; w.player.face = 1;
  } else if (name === "night") {
    w = fresh(seed, DAY_SECONDS + DUSK_SECONDS + 45);
    const px = w.player.x, py = w.player.y;
    w.structures.push({ kind: "brazier", x: px + 42, y: py + 18, t: 5 });
    w.creatures.push({ x: px + 240, y: py + 6, hp: 30, face: -1, hitT: 0, flashT: 0, wob: 1.2 });
    w.creatures.push({ x: px + 430, y: py - 120, hp: 30, face: -1, hitT: 0, flashT: 0, wob: 3.4 });
    w.weather.fogLevel = 1;
    w.inv = { reed: 2, clay: 0, food: 2, knife: false };
    w.player.hp = 57; w.player.hunger = 31; w.player.face = 1;
  } else {
    w = fresh(seed, DAY_SECONDS * 0.3);
  }
  w.phase = name === "night" ? "night" : name === "built" ? "dusk" : "day";
  frame(w);
  Object.assign(world, w);
  return world;
}
