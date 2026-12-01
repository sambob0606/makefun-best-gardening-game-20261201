import {
  ACTIONS_PER_DAY,
  BED_COUNT,
  CAN_CAPACITY,
  CROPS,
  YEAR_DAYS,
  clamp,
  cropById,
  seasonForDay,
  stageForGrowth,
} from "./config.js";

function emptyBed(moisture, fertility) {
  return { cropId: null, growth: 0, moisture, fertility, health: 100, plantedDay: 0 };
}

function addLog(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 7);
  state.message = text;
}

function spendAction(state) {
  if (state.finished) return false;
  if (state.actionsLeft <= 0) {
    addLog(state, "The light is fading. End the day to let the beds drink in the night.");
    return false;
  }
  state.actionsLeft -= 1;
  return true;
}

export function weatherForDay(day) {
  const season = seasonForDay(day).id;
  const wave = Math.sin(day * 12.9898) * 43758.5453;
  const roll = wave - Math.floor(wave);
  if (season === "winter" && roll > 0.72) return { id: "frost", name: "Frost", icon: "❄", evaporation: 5, rain: 0 };
  if (season === "summer" && roll > 0.78) return { id: "heat", name: "Heat", icon: "♨", evaporation: 22, rain: 0 };
  if (roll < 0.24) return { id: "rain", name: "Rain", icon: "☂", evaporation: 3, rain: 22 };
  if (roll < 0.58) return { id: "sun", name: "Sunny", icon: "☀", evaporation: 13, rain: 0 };
  return { id: "cloud", name: "Cloudy", icon: "☁", evaporation: 8, rain: 0 };
}

export function createInitialState() {
  const state = {
    day: 1,
    coins: 24,
    actionsLeft: ACTIONS_PER_DAY,
    canWater: CAN_CAPACITY,
    selectedCropId: "lettuce",
    tool: "seed",
    focusBed: 0,
    beds: [
      { cropId: "lettuce", growth: 0.46, moisture: 64, fertility: 82, health: 96, plantedDay: 1 },
      emptyBed(52, 76),
      { cropId: "carrot", growth: 0.18, moisture: 49, fertility: 80, health: 94, plantedDay: 1 },
      emptyBed(44, 72),
      emptyBed(58, 84),
      emptyBed(39, 68),
      emptyBed(55, 78),
      emptyBed(47, 74),
    ],
    seeds: { lettuce: 4, sunberry: 2, carrot: 3, melon: 1 },
    harvest: { lettuce: 0, sunberry: 0, carrot: 0, melon: 0 },
    log: ["Spring opens. Plant fast greens now, but save room for summer fruit."],
    message: "Spring opens. Plant fast greens now, but save room for summer fruit.",
    stats: { planted: 2, watered: 0, harvested: 0, earned: 0, seasonHarvests: { spring: 0, summer: 0, autumn: 0, winter: 0 } },
    questsPaid: {},
    animation: { kind: "idle", bed: 0, t: 0 },
    finished: false,
    finalScore: 0,
  };
  return state;
}

export function currentWeather(state) {
  return weatherForDay(state.day);
}

export function priceForCrop(state, crop) {
  const favored = crop.favoredSeason === seasonForDay(state.day).id;
  return Math.round(crop.sellPrice * (favored ? 1.5 : 1));
}

export function gardenScore(state) {
  const harvestValue = CROPS.reduce((sum, crop) => sum + state.harvest[crop.id] * crop.sellPrice, 0);
  const soil = state.beds.reduce((sum, bed) => sum + bed.fertility, 0) / BED_COUNT;
  return Math.round(state.coins + harvestValue + soil / 4 + state.stats.harvested * 2);
}

function checkSeasonQuest(state) {
  const season = seasonForDay(state.day).id;
  const count = state.stats.seasonHarvests[season];
  const thresholds = [
    { at: 3, coins: 6 },
    { at: 6, coins: 12 },
    { at: 10, coins: 20 },
  ];
  for (const quest of thresholds) {
    const key = `${season}-${quest.at}`;
    if (count >= quest.at && !state.questsPaid[key]) {
      state.questsPaid[key] = true;
      state.coins += quest.coins;
      addLog(state, `Season ledger bonus: ${quest.at} ${season} harvests paid ${quest.coins} coins.`);
    }
  }
}

export function selectCrop(state, cropId) {
  state.selectedCropId = cropId;
  state.tool = "seed";
  addLog(state, `${cropById(cropId).name} seeds are in hand. Choose an empty bed.`);
}

export function setTool(state, tool) {
  state.tool = tool;
  if (tool === "water") addLog(state, "Watering can lifted. Moist soil carries into tomorrow.");
  if (tool === "harvest") addLog(state, "Harvest basket ready. Pick crops marked Ready.");
  if (tool === "seed") addLog(state, `${cropById(state.selectedCropId).name} seeds selected.`);
}

export function focusBed(state, index) {
  state.focusBed = clamp(index, 0, BED_COUNT - 1);
  state.animation = { kind: "walk", bed: state.focusBed, t: 0.25 };
}

export function plantSelected(state) {
  const bed = state.beds[state.focusBed];
  const crop = cropById(state.selectedCropId);
  if (bed.cropId) {
    addLog(state, "That bed is already growing. Harvest it or choose bare soil.");
    return false;
  }
  if (state.seeds[crop.id] <= 0) {
    addLog(state, `No ${crop.short} seeds left. Buy a packet in the market.`);
    return false;
  }
  if (!spendAction(state)) return false;
  state.seeds[crop.id] -= 1;
  bed.cropId = crop.id;
  bed.growth = 0.03;
  bed.health = 100;
  bed.plantedDay = state.day;
  state.stats.planted += 1;
  state.animation = { kind: "plant", bed: state.focusBed, t: 1 };
  addLog(state, `Planted ${crop.name} in bed ${state.focusBed + 1}.`);
  return true;
}

export function waterFocusedBed(state) {
  const bed = state.beds[state.focusBed];
  if (state.canWater <= 0) {
    addLog(state, "The can is empty. Refill it at the well.");
    return false;
  }
  if (!spendAction(state)) return false;
  state.canWater -= 1;
  bed.moisture = clamp(bed.moisture + 34, 0, 100);
  state.stats.watered += 1;
  state.animation = { kind: "water", bed: state.focusBed, t: 1 };
  addLog(state, `Watered bed ${state.focusBed + 1}; moisture is now ${Math.round(bed.moisture)}%.`);
  return true;
}

export function harvestFocusedBed(state) {
  const bed = state.beds[state.focusBed];
  if (!bed.cropId) {
    addLog(state, "Nothing is planted there yet.");
    return false;
  }
  const crop = cropById(bed.cropId);
  if (stageForGrowth(bed.growth) < 4) {
    addLog(state, `${crop.short} is still growing. Water it and give it another day.`);
    return false;
  }
  if (!spendAction(state)) return false;
  const bonus = bed.health >= 86 && bed.fertility >= 68 && crop.id !== "melon" ? 1 : 0;
  const yieldCount = 1 + bonus;
  state.harvest[crop.id] += yieldCount;
  state.stats.harvested += yieldCount;
  state.stats.seasonHarvests[seasonForDay(state.day).id] += yieldCount;
  bed.cropId = null;
  bed.growth = 0;
  bed.fertility = clamp(bed.fertility - 14, 8, 100);
  bed.moisture = clamp(bed.moisture - 7, 0, 100);
  state.animation = { kind: "harvest", bed: state.focusBed, t: 1 };
  addLog(state, `Harvested ${yieldCount} ${crop.short}. Sell it while the season favors it.`);
  checkSeasonQuest(state);
  return true;
}

export function applyFocusedTool(state) {
  if (state.tool === "water") return waterFocusedBed(state);
  if (state.tool === "harvest") return harvestFocusedBed(state);
  return plantSelected(state);
}

export function compostFocusedBed(state) {
  const bed = state.beds[state.focusBed];
  if (state.coins < 6) {
    addLog(state, "Compost costs 6 coins. Sell a harvest first.");
    return false;
  }
  if (!spendAction(state)) return false;
  state.coins -= 6;
  bed.fertility = clamp(bed.fertility + 28, 0, 100);
  bed.moisture = clamp(bed.moisture + 4, 0, 100);
  state.animation = { kind: "compost", bed: state.focusBed, t: 1 };
  addLog(state, `Composted bed ${state.focusBed + 1}; fertility rose to ${Math.round(bed.fertility)}%.`);
  return true;
}

export function refillCan(state) {
  if (state.canWater >= CAN_CAPACITY) {
    addLog(state, "The watering can is already full.");
    return false;
  }
  if (!spendAction(state)) return false;
  state.canWater = CAN_CAPACITY;
  state.animation = { kind: "refill", bed: state.focusBed, t: 1 };
  addLog(state, "Refilled the watering can at the stone well.");
  return true;
}

export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (state.finished) return false;
  if (state.coins < crop.seedCost) {
    addLog(state, `${crop.short} seeds cost ${crop.seedCost} coins.`);
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[crop.id] += 1;
  addLog(state, `Bought one ${crop.short} seed packet for ${crop.seedCost} coins.`);
  return true;
}

export function sellHarvest(state, cropId) {
  const crop = cropById(cropId);
  const count = state.harvest[crop.id];
  if (count <= 0) {
    addLog(state, `No ${crop.short} in the harvest basket.`);
    return false;
  }
  const price = priceForCrop(state, crop);
  const total = count * price;
  state.harvest[crop.id] = 0;
  state.coins += total;
  state.stats.earned += total;
  addLog(state, `Sold ${count} ${crop.short} for ${total} coins (${price} each).`);
  return true;
}

export function endDay(state) {
  if (state.finished) return false;
  const weather = currentWeather(state);
  const season = seasonForDay(state.day);
  const seasonEvaporation = season.id === "summer" ? 4 : season.id === "winter" ? -2 : 0;
  const wilted = [];
  for (let i = 0; i < state.beds.length; i += 1) {
    const bed = state.beds[i];
    bed.moisture = clamp(bed.moisture + weather.rain - weather.evaporation - seasonEvaporation, 0, 100);
    if (!bed.cropId) {
      bed.fertility = clamp(bed.fertility + 4, 0, 92);
      continue;
    }
    const crop = cropById(bed.cropId);
    const dryLine = crop.idealMoisture * 0.35;
    const idealLow = crop.idealMoisture * 0.72;
    const idealHigh = crop.idealMoisture * 1.22;
    let pace = 0.82;
    if (bed.moisture < dryLine) pace = 0.22;
    else if (bed.moisture >= idealLow && bed.moisture <= idealHigh) pace = 1.16;
    if (crop.favoredSeason === season.id) pace *= 1.24;
    pace *= 0.74 + bed.fertility / 220;
    bed.growth = clamp(bed.growth + pace / crop.growDays, 0, 1);
    if (bed.moisture < dryLine) bed.health -= 16;
    if (bed.moisture > 96) bed.health -= 8;
    if (weather.id === "heat" && bed.moisture < 42) bed.health -= 8;
    if (weather.id === "frost" && crop.id !== "carrot") bed.health -= 10;
    bed.health = clamp(bed.health, 0, 100);
    bed.moisture = clamp(bed.moisture - crop.thirst * 0.28, 0, 100);
    if (bed.health <= 0) {
      wilted.push(i + 1);
      bed.cropId = null;
      bed.growth = 0;
      bed.fertility = clamp(bed.fertility - 6, 8, 100);
    }
  }
  state.day += 1;
  state.actionsLeft = ACTIONS_PER_DAY;
  state.animation = { kind: "day", bed: state.focusBed, t: 1 };
  if (state.day > YEAR_DAYS) {
    state.finished = true;
    state.finalScore = gardenScore(state);
    addLog(state, `Year complete. Final garden score: ${state.finalScore}.`);
    return true;
  }
  const nextSeason = seasonForDay(state.day);
  const seasonText = nextSeason.id !== season.id ? ` ${nextSeason.name} begins: ${nextSeason.note}` : "";
  const wiltText = wilted.length ? ` Beds ${wilted.join(", ")} wilted from stress.` : "";
  addLog(state, `Day ${state.day}: ${weatherForDay(state.day).name} skies.${seasonText}${wiltText}`);
  return true;
}

function setBed(state, index, cropId, growth, moisture, fertility, health = 94) {
  state.beds[index] = { cropId, growth, moisture, fertility, health, plantedDay: state.day };
}

export function applyShotPreset(state, shot) {
  if (!shot) return state;
  if (shot === "garden") {
    state.day = 18;
    state.coins = 41;
    state.canWater = 4;
    state.focusBed = 1;
    state.tool = "water";
    state.seeds = { lettuce: 3, sunberry: 2, carrot: 4, melon: 1 };
    state.harvest = { lettuce: 2, sunberry: 0, carrot: 1, melon: 0 };
    setBed(state, 0, "lettuce", 1, 68, 80, 97);
    setBed(state, 1, "sunberry", 0.52, 76, 84, 95);
    setBed(state, 2, "carrot", 0.24, 51, 79, 93);
    setBed(state, 3, "lettuce", 0.08, 61, 88, 99);
    setBed(state, 4, "melon", 0.71, 69, 86, 92);
    setBed(state, 5, null, 0, 57, 74, 100);
    setBed(state, 6, "carrot", 0.86, 49, 77, 90);
    setBed(state, 7, "lettuce", 0.38, 66, 83, 96);
    addLog(state, "Spring beds show every stage from seed to ready lettuce.");
  }
  if (shot === "watering") {
    state.day = 39;
    state.coins = 57;
    state.canWater = 3;
    state.focusBed = 2;
    state.tool = "water";
    state.seeds = { lettuce: 1, sunberry: 3, carrot: 2, melon: 1 };
    state.harvest = { lettuce: 3, sunberry: 2, carrot: 0, melon: 0 };
    setBed(state, 0, "sunberry", 0.82, 71, 82, 94);
    setBed(state, 1, "lettuce", 0.44, 63, 79, 95);
    setBed(state, 2, "sunberry", 0.36, 88, 86, 97);
    setBed(state, 3, "melon", 0.58, 67, 88, 93);
    setBed(state, 4, "carrot", 0.16, 45, 76, 91);
    setBed(state, 5, "sunberry", 1, 74, 80, 96);
    setBed(state, 6, null, 0, 52, 72, 100);
    setBed(state, 7, "melon", 0.24, 64, 84, 94);
    state.animation = { kind: "water", bed: 2, t: 0.72 };
    addLog(state, "Summer sunberries drink deep; moisture carries into tomorrow.");
  }
  if (shot === "harvest") {
    state.day = 70;
    state.coins = 83;
    state.canWater = 5;
    state.focusBed = 4;
    state.tool = "harvest";
    state.seeds = { lettuce: 2, sunberry: 0, carrot: 5, melon: 1 };
    state.harvest = { lettuce: 4, sunberry: 3, carrot: 6, melon: 1 };
    setBed(state, 0, "carrot", 1, 52, 78, 96);
    setBed(state, 1, "lettuce", 0.67, 64, 82, 94);
    setBed(state, 2, "carrot", 0.31, 47, 85, 95);
    setBed(state, 3, "melon", 1, 66, 81, 93);
    setBed(state, 4, "carrot", 1, 50, 88, 98);
    setBed(state, 5, "lettuce", 1, 69, 79, 95);
    setBed(state, 6, "sunberry", 0.48, 70, 76, 90);
    setBed(state, 7, null, 0, 55, 90, 100);
    state.animation = { kind: "harvest", bed: 4, t: 0.8 };
    addLog(state, "Autumn carrots are ready, and the basket is filling fast.");
  }
  if (shot === "calendar") {
    state.day = 101;
    state.coins = 126;
    state.canWater = 6;
    state.focusBed = 6;
    state.tool = "seed";
    state.selectedCropId = "carrot";
    state.seeds = { lettuce: 1, sunberry: 0, carrot: 4, melon: 0 };
    state.harvest = { lettuce: 2, sunberry: 2, carrot: 8, melon: 2 };
    setBed(state, 0, "carrot", 0.74, 49, 82, 94);
    setBed(state, 1, "lettuce", 0.28, 58, 76, 88);
    setBed(state, 2, null, 0, 51, 91, 100);
    setBed(state, 3, "carrot", 1, 52, 84, 96);
    setBed(state, 4, "melon", 0.46, 61, 79, 86);
    setBed(state, 5, "carrot", 0.12, 47, 89, 97);
    setBed(state, 6, "lettuce", 0.88, 63, 80, 91);
    setBed(state, 7, null, 0, 54, 93, 100);
    addLog(state, "Winter is near: stored harvests and rich soil decide the year.");
  }
  return state;
}
