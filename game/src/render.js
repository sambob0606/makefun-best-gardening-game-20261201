import { clamp, cropById, seasonForDay, stageForGrowth, stageName } from "./config.js";
import { currentWeather } from "./state.js";

export const VIEW_WIDTH = 780;
export const VIEW_HEIGHT = 560;
const BED_X = 54;
const BED_Y = 154;
const BED_W = 158;
const BED_H = 132;
const GAP_X = 18;
const GAP_Y = 24;

export function bedRect(index) {
  const col = index % 4;
  const row = Math.floor(index / 4);
  return {
    x: BED_X + col * (BED_W + GAP_X),
    y: BED_Y + row * (BED_H + GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

export function bedIndexAtPoint(x, y) {
  for (let i = 0; i < 8; i += 1) {
    const rect = bedRect(i);
    if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) return i;
  }
  return -1;
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawSky(ctx, state) {
  const season = seasonForDay(state.day);
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, season.sky);
  gradient.addColorStop(0.42, "#eef7d8");
  gradient.addColorStop(1, "#8fbf6f");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.fillStyle = season.id === "winter" ? "#f7fbff" : "#fff3a6";
  ctx.beginPath();
  ctx.arc(694, 62, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  for (const cloud of [[112, 54, 42], [168, 48, 30], [452, 66, 36], [508, 58, 26]]) {
    ctx.beginPath();
    ctx.ellipse(cloud[0], cloud[1], cloud[2], cloud[2] * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#6aa84f";
  ctx.fillRect(0, 112, VIEW_WIDTH, 448);
  ctx.fillStyle = "#7dbb5f";
  for (let x = 0; x < VIEW_WIDTH; x += 46) {
    ctx.fillRect(x, 112 + ((x * 7) % 19), 24, 7);
  }
  ctx.fillStyle = "#8a5a33";
  for (let x = 24; x < VIEW_WIDTH; x += 58) {
    ctx.fillRect(x, 96, 10, 42);
  }
  ctx.fillRect(12, 108, VIEW_WIDTH - 24, 9);
  ctx.fillStyle = "#d9c28a";
  ctx.beginPath();
  ctx.moveTo(330, 560);
  ctx.lineTo(398, 452);
  ctx.lineTo(468, 452);
  ctx.lineTo(560, 560);
  ctx.closePath();
  ctx.fill();
}

function soilColor(moisture) {
  if (moisture < 34) return "#b07a45";
  if (moisture < 58) return "#8a5a33";
  if (moisture < 82) return "#6b4423";
  return "#4a2f1d";
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(size * 0.45, 0, size, size * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(20,70,35,0.28)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size * 1.35, 0);
  ctx.stroke();
  ctx.restore();
}

function drawCrop(ctx, bed, rect, time) {
  if (!bed.cropId) {
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("bare soil", rect.x + rect.w / 2, rect.y + 74);
    return;
  }
  const crop = cropById(bed.cropId);
  const stage = stageForGrowth(bed.growth);
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + 92;
  const sway = Math.sin(time / 620 + rect.x * 0.03) * 2;
  ctx.strokeStyle = "#2f6b3a";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  if (stage === 0) {
    ctx.fillStyle = "#f6e7b8";
    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        ctx.beginPath();
        ctx.ellipse(rect.x + 34 + col * 30, rect.y + 58 + row * 26, 5, 3.5, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }
  const stemHeight = [0, 22, 38, 52, 58][stage];
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - stemHeight * 0.55, cx + sway * 1.4, baseY - stemHeight);
  ctx.stroke();
  const leafCount = [0, 2, 5, 7, 8][stage];
  for (let i = 0; i < leafCount; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const y = baseY - 10 - i * 6;
    const size = 13 + stage * 4 + (i % 3) * 2;
    drawLeaf(ctx, cx + sway, y, size, side < 0 ? Math.PI + 0.45 : -0.45, i % 3 === 0 ? crop.accent : crop.leaf);
  }
  if (crop.id === "lettuce" && stage >= 2) {
    ctx.fillStyle = crop.leaf;
    for (let i = 0; i < 7; i += 1) {
      const angle = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(angle) * 18, baseY - 18 + Math.sin(angle) * 8, 17, 10, angle, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 20, 15, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (crop.id === "carrot" && stage >= 2) {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(cx - 12, baseY - 4);
    ctx.lineTo(cx + 12, baseY - 4);
    ctx.lineTo(cx, baseY + 20);
    ctx.closePath();
    ctx.fill();
  }
  if (stage >= 3) {
    ctx.fillStyle = crop.fruit;
    const fruits = crop.id === "melon" ? [[-26, -12, 17], [24, -6, 15]] : [[-24, -34, 8], [0, -48, 9], [25, -30, 8], [12, -18, 7]];
    for (const fruit of fruits) {
      ctx.beginPath();
      ctx.ellipse(cx + fruit[0], baseY + fruit[1], fruit[2], fruit[2] * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      ctx.beginPath();
      ctx.ellipse(cx + fruit[0] - fruit[2] * 0.3, baseY + fruit[1] - fruit[2] * 0.3, fruit[2] * 0.28, fruit[2] * 0.18, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
  }
  if (stage === 4) {
    ctx.strokeStyle = `rgba(255,209,102,${0.65 + Math.sin(time / 180) * 0.2})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 28, 48, 34, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBed(ctx, state, index, time) {
  const bed = state.beds[index];
  const rect = bedRect(index);
  const focused = state.focusBed === index;
  ctx.save();
  ctx.shadowColor = "rgba(46,70,32,0.28)";
  ctx.shadowBlur = focused ? 14 : 6;
  ctx.shadowOffsetY = 5;
  roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  ctx.fillStyle = "#7a4a28";
  ctx.fill();
  ctx.restore();
  roundedRect(ctx, rect.x + 7, rect.y + 7, rect.w - 14, rect.h - 14, 12);
  ctx.fillStyle = soilColor(bed.moisture);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 2;
  for (let row = 0; row < 3; row += 1) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 18, rect.y + 42 + row * 24);
    ctx.lineTo(rect.x + rect.w - 18, rect.y + 42 + row * 24);
    ctx.stroke();
  }
  drawCrop(ctx, bed, rect, time);
  ctx.fillStyle = "rgba(31,45,28,0.78)";
  roundedRect(ctx, rect.x + 10, rect.y + 9, 64, 20, 8);
  ctx.fill();
  ctx.fillStyle = "#fff8dc";
  ctx.font = "800 11px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`Bed ${index + 1}`, rect.x + 18, rect.y + 23);
  const crop = bed.cropId ? cropById(bed.cropId) : null;
  const label = crop ? `${crop.short} · ${stageName(stageForGrowth(bed.growth))}` : "Empty";
  ctx.fillStyle = "rgba(255,248,220,0.92)";
  roundedRect(ctx, rect.x + 10, rect.y + rect.h - 25, rect.w - 20, 17, 8);
  ctx.fill();
  ctx.fillStyle = "#31451f";
  ctx.font = "700 10px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h - 13);
  ctx.fillStyle = "rgba(255,255,255,0.34)";
  ctx.fillRect(rect.x + 14, rect.y + rect.h - 34, rect.w - 28, 5);
  ctx.fillStyle = bed.moisture >= 45 ? "#4dabf7" : "#f08c00";
  ctx.fillRect(rect.x + 14, rect.y + rect.h - 34, (rect.w - 28) * clamp(bed.moisture / 100, 0, 1), 5);
  if (focused) {
    ctx.strokeStyle = "#ffd43b";
    ctx.lineWidth = 4;
    roundedRect(ctx, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 18);
    ctx.stroke();
  }
}

function drawWateringCan(ctx, x, y, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = "#3b82f6";
  roundedRect(ctx, -18, -12, 36, 26, 7);
  ctx.fill();
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(-14, -17, 28, 7);
  ctx.strokeStyle = "#1d4ed8";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(16, -4);
  ctx.lineTo(38, -14);
  ctx.stroke();
  ctx.fillStyle = "#93c5fd";
  ctx.beginPath();
  ctx.ellipse(42, -15, 7, 4, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#1e40af";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-4, -13, 13, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawGardener(ctx, state, time) {
  const rect = bedRect(state.focusBed);
  const bob = Math.sin(time / 260) * 2;
  const x = rect.x + 16;
  const y = rect.y + rect.h + 16 + bob;
  ctx.save();
  ctx.fillStyle = "rgba(40,60,30,0.25)";
  ctx.beginPath();
  ctx.ellipse(x + 8, y + 42, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#31451f";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y + 18);
  ctx.lineTo(x - 9, y + 40);
  ctx.moveTo(x + 8, y + 18);
  ctx.lineTo(x + 18, y + 40);
  ctx.stroke();
  ctx.fillStyle = "#2f9e44";
  roundedRect(ctx, x - 15, y - 18, 34, 40, 10);
  ctx.fill();
  ctx.fillStyle = "#f2c29b";
  ctx.beginPath();
  ctx.arc(x + 2, y - 30, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f59f00";
  ctx.beginPath();
  ctx.ellipse(x + 2, y - 39, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 8, y - 52, 20, 12);
  ctx.strokeStyle = "#f2c29b";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 4);
  ctx.lineTo(x + 34, y + 6);
  ctx.stroke();
  drawWateringCan(ctx, x + 48, y + 8, state.animation.kind === "water" ? -0.28 : -0.08);
  ctx.strokeStyle = "#f2c29b";
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 2);
  ctx.lineTo(x - 28, y + 10);
  ctx.stroke();
  if (state.tool === "harvest") {
    ctx.fillStyle = "#b7791f";
    roundedRect(ctx, x - 44, y + 8, 28, 16, 4);
    ctx.fill();
    ctx.fillStyle = "#ff7b54";
    ctx.beginPath();
    ctx.arc(x - 35, y + 7, 5, 0, Math.PI * 2);
    ctx.arc(x - 25, y + 7, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "#fff3bf";
    roundedRect(ctx, x - 42, y + 4, 22, 26, 3);
    ctx.fill();
    ctx.fillStyle = "#2f9e44";
    ctx.font = "900 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("S", x - 31, y + 21);
  }
  ctx.restore();
}

function drawParticles(ctx, state, time) {
  const anim = state.animation;
  if (!anim || anim.t <= 0) return;
  const rect = bedRect(anim.bed);
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + 70;
  if (anim.kind === "water") {
    ctx.fillStyle = "rgba(77,171,247,0.85)";
    for (let i = 0; i < 18; i += 1) {
      const drift = ((i * 37 + time / 9) % 70) - 35;
      const fall = ((i * 23 + time / 5) % 52) - 8;
      ctx.beginPath();
      ctx.ellipse(cx + drift, cy - 26 + fall, 2.4, 5, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (anim.kind === "harvest" || anim.kind === "plant" || anim.kind === "compost") {
    ctx.fillStyle = anim.kind === "harvest" ? "#ffd43b" : "#d3f9d8";
    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2 + time / 500;
      const radius = 18 + (1 - anim.t) * 34;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(angle) * radius, cy - 18 + Math.sin(angle) * radius * 0.45, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (anim.kind === "day") {
    ctx.fillStyle = `rgba(20,35,70,${0.18 * anim.t})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }
}

function drawWeatherBadge(ctx, state) {
  const weather = currentWeather(state);
  ctx.fillStyle = "rgba(255,255,255,0.86)";
  roundedRect(ctx, 24, 24, 178, 42, 14);
  ctx.fill();
  ctx.fillStyle = "#26451f";
  ctx.font = "900 20px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(`${weather.icon} ${weather.name}`, 40, 52);
  ctx.font = "700 11px system-ui, sans-serif";
  ctx.fillText(weather.rain ? `Rain adds ${weather.rain}% moisture` : `Evaporation ${weather.evaporation}%`, 42, 66);
}

export function drawGarden(ctx, state, time) {
  drawSky(ctx, state);
  drawWeatherBadge(ctx, state);
  for (let i = 0; i < 8; i += 1) drawBed(ctx, state, i, time);
  drawGardener(ctx, state, time);
  drawParticles(ctx, state, time);
  if (state.finished) {
    ctx.fillStyle = "rgba(24,38,24,0.62)";
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.fillStyle = "#fff8dc";
    ctx.font = "900 38px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Year Complete", VIEW_WIDTH / 2, 248);
    ctx.font = "800 22px system-ui, sans-serif";
    ctx.fillText(`Final garden score: ${state.finalScore}`, VIEW_WIDTH / 2, 288);
    ctx.font = "700 15px system-ui, sans-serif";
    ctx.fillText("Press R to plant a new year.", VIEW_WIDTH / 2, 320);
  }
}
