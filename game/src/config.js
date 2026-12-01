export const BED_COUNT = 8;
export const DAYS_PER_SEASON = 28;
export const YEAR_DAYS = DAYS_PER_SEASON * 4;
export const ACTIONS_PER_DAY = 12;
export const CAN_CAPACITY = 6;

export const SEASONS = [
  { id: "spring", name: "Spring", color: "#7fc96b", sky: "#dff4d8", note: "Quick greens wake first." },
  { id: "summer", name: "Summer", color: "#f2b84b", sky: "#fff0bd", note: "Fruit drinks deep and pays well." },
  { id: "autumn", name: "Autumn", color: "#d97b45", sky: "#ffe1c2", note: "Roots sweeten as nights cool." },
  { id: "winter", name: "Winter", color: "#7aa7c7", sky: "#e4f0fb", note: "Stored harvests settle the year." },
];

export const CROPS = [
  {
    id: "lettuce",
    name: "Verdant Lettuce",
    short: "Lettuce",
    seedCost: 2,
    growDays: 3,
    sellPrice: 6,
    idealMoisture: 58,
    thirst: 16,
    favoredSeason: "spring",
    leaf: "#58b368",
    accent: "#b8e986",
    fruit: "#dff7b7",
    blurb: "Fast spring leaves for steady coins.",
  },
  {
    id: "sunberry",
    name: "Sunberry",
    short: "Sunberry",
    seedCost: 5,
    growDays: 6,
    sellPrice: 16,
    idealMoisture: 74,
    thirst: 24,
    favoredSeason: "summer",
    leaf: "#3f9d63",
    accent: "#ffd166",
    fruit: "#ff7b54",
    blurb: "Thirsty summer fruit with a bright payoff.",
  },
  {
    id: "carrot",
    name: "Ember Carrot",
    short: "Carrot",
    seedCost: 3,
    growDays: 5,
    sellPrice: 12,
    idealMoisture: 48,
    thirst: 13,
    favoredSeason: "autumn",
    leaf: "#4da35a",
    accent: "#ff9f43",
    fruit: "#f97316",
    blurb: "Hardy roots that love cool soil.",
  },
  {
    id: "melon",
    name: "Moon Melon",
    short: "Melon",
    seedCost: 8,
    growDays: 9,
    sellPrice: 30,
    idealMoisture: 66,
    thirst: 20,
    favoredSeason: "summer",
    leaf: "#2f855a",
    accent: "#a7f3d0",
    fruit: "#8b5cf6",
    blurb: "Slow, heavy fruit for patient gardeners.",
  },
];

export const WEATHER_KINDS = [
  { id: "sun", name: "Sunny", icon: "☀", evaporation: 13, rain: 0 },
  { id: "cloud", name: "Cloudy", icon: "☁", evaporation: 8, rain: 0 },
  { id: "rain", name: "Rain", icon: "☂", evaporation: 3, rain: 22 },
  { id: "heat", name: "Heat", icon: "♨", evaporation: 22, rain: 0 },
  { id: "frost", name: "Frost", icon: "❄", evaporation: 5, rain: 0 },
];

export function cropById(id) {
  return CROPS.find((crop) => crop.id === id) ?? CROPS[0];
}

export function seasonIndexForDay(day) {
  return Math.min(3, Math.floor((Math.max(1, day) - 1) / DAYS_PER_SEASON));
}

export function seasonForDay(day) {
  return SEASONS[seasonIndexForDay(day)];
}

export function dayInSeason(day) {
  return ((Math.max(1, day) - 1) % DAYS_PER_SEASON) + 1;
}

export function stageForGrowth(growth) {
  if (growth <= 0.02) return 0;
  if (growth < 0.34) return 1;
  if (growth < 0.68) return 2;
  if (growth < 1) return 3;
  return 4;
}

export function stageName(stage) {
  return ["Seed", "Sprout", "Leafing", "Fruiting", "Ready"][stage] ?? "Seed";
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
