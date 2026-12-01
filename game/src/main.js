import { playGardenSound } from "./audio.js";
import { bindInput } from "./input.js";
import { drawGarden } from "./render.js";
import { applyShotPreset, createInitialState } from "./state.js";
import { collectElements, renderPanels } from "./ui.js";

const params = new URLSearchParams(window.location.search);
const shot = params.get("shot");
const holder = { state: applyShotPreset(createInitialState(), shot) };
const elements = collectElements();
const context = elements.canvas.getContext("2d");
let lastFrame = performance.now();

function refresh(soundKind = "idle") {
  renderPanels(holder.state, elements);
  if (soundKind && soundKind !== "idle") playGardenSound(soundKind);
}

function restartYear() {
  holder.state = createInitialState();
  refresh("day");
}

bindInput(holder, elements.canvas, {
  onChange: refresh,
  onRestart: restartYear,
});

function frame(now) {
  const elapsed = Math.min(80, now - lastFrame);
  lastFrame = now;
  const animation = holder.state.animation;
  if (animation.t > 0) {
    animation.t = Math.max(0, animation.t - elapsed / 1100);
    if (shot && (animation.kind === "water" || animation.kind === "harvest")) {
      animation.t = Math.max(animation.t, 0.7);
    }
  }
  drawGarden(context, holder.state, now);
  requestAnimationFrame(frame);
}

refresh("idle");
requestAnimationFrame(frame);
