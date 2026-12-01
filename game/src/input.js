import { CROPS } from "./config.js";
import { VIEW_HEIGHT, VIEW_WIDTH, bedIndexAtPoint } from "./render.js";
import {
  applyFocusedTool,
  buySeed,
  compostFocusedBed,
  endDay,
  focusBed,
  refillCan,
  selectCrop,
  sellHarvest,
  setTool,
} from "./state.js";

function moveFocus(state, dx, dy) {
  const col = state.focusBed % 4;
  const row = Math.floor(state.focusBed / 4);
  const nextCol = Math.max(0, Math.min(3, col + dx));
  const nextRow = Math.max(0, Math.min(1, row + dy));
  focusBed(state, nextRow * 4 + nextCol);
}

export function bindInput(holder, canvas, callbacks) {
  let lastBedClick = { bed: -1, time: 0 };

  function changed(soundKind) {
    callbacks.onChange(soundKind);
  }

  window.addEventListener("keydown", (event) => {
    const state = holder.state;
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (state.finished && key === "r") {
      callbacks.onRestart();
      return;
    }
    if (key === "arrowleft" || key === "a") moveFocus(state, -1, 0);
    else if (key === "arrowright" || key === "d") moveFocus(state, 1, 0);
    else if (key === "arrowup" || key === "w") moveFocus(state, 0, -1);
    else if (key === "arrowdown" || key === "s") moveFocus(state, 0, 1);
    else if (["1", "2", "3", "4"].includes(key)) selectCrop(state, CROPS[Number(key) - 1].id);
    else if (key === "q") setTool(state, "water");
    else if (key === "e") setTool(state, "harvest");
    else if (key === " " || key === "enter") {
      const ok = applyFocusedTool(state);
      changed(ok ? state.animation.kind : "idle");
      return;
    } else if (key === "f") {
      changed(compostFocusedBed(state) ? "plant" : "idle");
      return;
    } else if (key === "r") {
      changed(refillCan(state) ? "water" : "idle");
      return;
    } else if (key === "n") {
      changed(endDay(state) ? "day" : "idle");
      return;
    } else {
      return;
    }
    changed("idle");
  });

  canvas.addEventListener("click", (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH;
    const y = ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT;
    const bed = bedIndexAtPoint(x, y);
    if (bed < 0) return;
    const now = performance.now();
    focusBed(holder.state, bed);
    if (lastBedClick.bed === bed && now - lastBedClick.time < 480) {
      const ok = applyFocusedTool(holder.state);
      changed(ok ? holder.state.animation.kind : "idle");
    } else {
      changed("idle");
    }
    lastBedClick = { bed, time: now };
  });

  document.addEventListener("click", (event) => {
    const toolButton = event.target.closest("[data-tool]");
    if (toolButton) {
      setTool(holder.state, toolButton.dataset.tool);
      changed("idle");
      return;
    }
    const button = event.target.closest("[data-action]");
    if (!button || button.disabled) return;
    const action = button.dataset.action;
    const crop = button.dataset.crop;
    if (action === "select-seed") selectCrop(holder.state, crop);
    else if (action === "apply-tool") {
      const ok = applyFocusedTool(holder.state);
      changed(ok ? holder.state.animation.kind : "idle");
      return;
    } else if (action === "compost") {
      changed(compostFocusedBed(holder.state) ? "plant" : "idle");
      return;
    } else if (action === "refill") {
      changed(refillCan(holder.state) ? "water" : "idle");
      return;
    } else if (action === "end-day") {
      changed(endDay(holder.state) ? "day" : "idle");
      return;
    } else if (action === "buy-seed") {
      changed(buySeed(holder.state, crop) ? "coin" : "idle");
      return;
    } else if (action === "sell-harvest") {
      changed(sellHarvest(holder.state, crop) ? "coin" : "idle");
      return;
    } else if (action === "restart") {
      callbacks.onRestart();
      return;
    }
    changed("idle");
  });
}
