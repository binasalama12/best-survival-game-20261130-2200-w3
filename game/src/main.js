import { createWorld, stepWorld } from "./world.js";
import { drawScene, drawTitle, drawGameOver } from "./render.js";
import { createInput } from "./input.js";
import { stageShot } from "./shots.js";
import { ensureAudio, toggleMute } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seedParam = parseInt(params.get("seed") || "37", 10);
const shotName = params.get("shot");
const input = createInput(canvas);

let world = createWorld(Number.isFinite(seedParam) ? seedParam : 37);
let started = false;

if (shotName) {
  stageShot(shotName, world);
  const renderFrozen = () => { drawScene(ctx, world); requestAnimationFrame(renderFrozen); };
  requestAnimationFrame(renderFrozen);
} else {
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  const frame = (now) => {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000; last = now;
    if (dt > 0.25) dt = 0.25;
    if (!started) {
      drawTitle(ctx, world);
      if (input.wasPressed("enter") || input.mouse.clicked) { started = true; ensureAudio(); }
    } else if (world.over) {
      drawGameOver(ctx, world);
      if (input.wasPressed("enter")) {
        world = createWorld(world.seed + 1);
        started = true;
      }
    } else {
      acc += dt;
      while (acc >= STEP) { stepWorld(world, input, STEP); acc -= STEP; }
      if (input.wasPressed("m")) toggleMute();
      drawScene(ctx, world);
    }
    input.endFrame();
  };
  requestAnimationFrame(frame);
  canvas.addEventListener("pointerdown", () => ensureAudio());
}
