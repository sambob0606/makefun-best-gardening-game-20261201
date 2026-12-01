import { CROPS, DAYS_PER_SEASON, SEASONS, cropById, dayInSeason, seasonForDay, stageForGrowth, stageName } from "./config.js";
import { currentWeather, gardenScore, priceForCrop } from "./state.js";

export function collectElements() {
  return {
    canvas: document.getElementById("gardenCanvas"),
    dayLabel: document.getElementById("dayLabel"),
    seasonLabel: document.getElementById("seasonLabel"),
    weatherLabel: document.getElementById("weatherLabel"),
    coinsLabel: document.getElementById("coinsLabel"),
    actionsLabel: document.getElementById("actionsLabel"),
    canLabel: document.getElementById("canLabel"),
    scoreLabel: document.getElementById("scoreLabel"),
    messageLabel: document.getElementById("messageLabel"),
    focusLabel: document.getElementById("focusLabel"),
    seedList: document.getElementById("seedList"),
    inventoryList: document.getElementById("inventoryList"),
    marketList: document.getElementById("marketList"),
    calendarGrid: document.getElementById("calendarGrid"),
    seasonTabs: document.getElementById("seasonTabs"),
    questLabel: document.getElementById("questLabel"),
    logList: document.getElementById("logList"),
    toolButtons: [...document.querySelectorAll("[data-tool]")],
  };
}

function bedSummary(state) {
  const bed = state.beds[state.focusBed];
  if (!bed.cropId) {
    return `Bed ${state.focusBed + 1}: bare soil · moisture ${Math.round(bed.moisture)}% · fertility ${Math.round(bed.fertility)}%`;
  }
  const crop = cropById(bed.cropId);
  const stage = stageName(stageForGrowth(bed.growth));
  return `Bed ${state.focusBed + 1}: ${crop.name} · ${stage} · moisture ${Math.round(bed.moisture)}% · health ${Math.round(bed.health)}%`;
}

function renderSeedCards(state, els) {
  els.seedList.innerHTML = CROPS.map((crop) => {
    const selected = state.selectedCropId === crop.id && state.tool === "seed" ? " selected" : "";
    const favored = crop.favoredSeason === seasonForDay(state.day).id ? " · favored now" : "";
    return `<button class="seed-card${selected}" data-action="select-seed" data-crop="${crop.id}" type="button">
      <span class="seed-dot" style="background:${crop.fruit}"></span>
      <span><strong>${crop.short}</strong><small>${crop.growDays}d · sell ${priceForCrop(state, crop)}${favored}</small></span>
      <b>×${state.seeds[crop.id]}</b>
    </button>`;
  }).join("");
}

function renderInventory(state, els) {
  els.inventoryList.innerHTML = CROPS.map((crop) => `<div class="inventory-row">
    <span><i style="background:${crop.fruit}"></i>${crop.short}</span>
    <span>seeds ${state.seeds[crop.id]}</span>
    <strong>harvest ${state.harvest[crop.id]}</strong>
  </div>`).join("");
}

function renderMarket(state, els) {
  els.marketList.innerHTML = CROPS.map((crop) => {
    const price = priceForCrop(state, crop);
    const sellDisabled = state.harvest[crop.id] <= 0 ? " disabled" : "";
    const buyDisabled = state.coins < crop.seedCost ? " disabled" : "";
    return `<div class="market-row">
      <span><strong>${crop.short}</strong><small>seed ${crop.seedCost} · sell ${price}</small></span>
      <button data-action="buy-seed" data-crop="${crop.id}" type="button"${buyDisabled}>Buy</button>
      <button data-action="sell-harvest" data-crop="${crop.id}" type="button"${sellDisabled}>Sell</button>
    </div>`;
  }).join("");
}

function renderCalendar(state, els) {
  const currentSeason = seasonForDay(state.day);
  const currentDay = dayInSeason(state.day);
  els.seasonTabs.innerHTML = SEASONS.map((season) => {
    const active = season.id === currentSeason.id ? " active" : "";
    return `<span class="season-tab${active}" style="--season:${season.color}">${season.name}</span>`;
  }).join("");
  let cells = "";
  for (let day = 1; day <= DAYS_PER_SEASON; day += 1) {
    const cls = day < currentDay ? "past" : day === currentDay ? "today" : "future";
    cells += `<span class="day-cell ${cls}">${day}</span>`;
  }
  els.calendarGrid.innerHTML = cells;
  const harvested = state.stats.seasonHarvests[currentSeason.id];
  els.questLabel.textContent = `${currentSeason.name} ledger: ${harvested} harvests · bonuses at 3, 6, and 10 · ${currentSeason.note}`;
}

export function renderPanels(state, els) {
  const season = seasonForDay(state.day);
  const weather = currentWeather(state);
  els.dayLabel.textContent = state.finished ? "Year complete" : `Day ${state.day} / 112`;
  els.seasonLabel.textContent = `${season.name} · day ${dayInSeason(state.day)}`;
  els.weatherLabel.textContent = `${weather.icon} ${weather.name}`;
  els.coinsLabel.textContent = `${state.coins} coins`;
  els.actionsLabel.textContent = `${state.actionsLeft} actions`;
  els.canLabel.textContent = `Can ${state.canWater}/6`;
  els.scoreLabel.textContent = `Score ${state.finished ? state.finalScore : gardenScore(state)}`;
  els.messageLabel.textContent = state.message;
  els.focusLabel.textContent = bedSummary(state);
  for (const button of els.toolButtons) {
    button.classList.toggle("active", button.dataset.tool === state.tool);
  }
  renderSeedCards(state, els);
  renderInventory(state, els);
  renderMarket(state, els);
  renderCalendar(state, els);
  els.logList.innerHTML = state.log.map((entry) => `<li>${entry}</li>`).join("");
}
