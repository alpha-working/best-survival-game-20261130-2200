export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2400, height: 1600, cycleSeconds: 180 };

export const ITEMS = {
  wood: { label: "Wood", short: "WD", color: "#d99a4e" },
  stone: { label: "Stone", short: "ST", color: "#aebfd0" },
  fiber: { label: "Fiber", short: "FB", color: "#9ed36a" },
  berry: { label: "Berry", short: "BR", color: "#ff6f91" },
  meal: { label: "Meal", short: "ML", color: "#ffd166" },
  resin: { label: "Resin", short: "RS", color: "#7df0d4" },
  bandage: { label: "Bandage", short: "BD", color: "#f4f1de" },
};

export const HOTBAR = ["wood", "stone", "fiber", "berry", "meal", "resin"];

export const RECIPES = [
  { id: "campfire", label: "Campfire", kind: "build", cost: { wood: 3, stone: 2 }, hint: "Light keeps hounds back" },
  { id: "axe", label: "Stone Axe", kind: "craft", cost: { wood: 2, stone: 1 }, hint: "Gather twice as fast" },
  { id: "torch", label: "Torch", kind: "craft", cost: { wood: 1, fiber: 1 }, hint: "Carry light for 90s" },
  { id: "wall", label: "Thorn Wall", kind: "build", cost: { wood: 4, fiber: 1 }, hint: "Blocks and wounds beasts" },
  { id: "meal", label: "Cooked Meal", kind: "craft", cost: { berry: 2 }, needsFire: true, hint: "Big hunger restore" },
  { id: "bandage", label: "Bandage", kind: "craft", cost: { fiber: 2 }, hint: "Heal 28 health" },
  { id: "pyre", label: "Signal Pyre", kind: "build", cost: { wood: 6, stone: 3, resin: 2 }, hint: "Light it, then survive" },
];

export const RESOURCE_TYPES = {
  pine: { label: "Ember Pine", item: "wood", hp: 4, yield: 1, radius: 34 },
  basalt: { label: "Basalt", item: "stone", hp: 5, yield: 1, radius: 30 },
  reed: { label: "Sedge Reed", item: "fiber", hp: 2, yield: 1, radius: 24 },
  berry: { label: "Berry Bush", item: "berry", hp: 2, yield: 1, radius: 26 },
  glowcap: { label: "Glowcap", item: "resin", hp: 3, yield: 1, radius: 24 },
};

export const PHASES = [
  { until: 0.22, name: "NIGHT", daylight: 0.08 },
  { until: 0.30, name: "DAWN", daylight: 0.55 },
  { until: 0.62, name: "DAY", daylight: 1 },
  { until: 0.74, name: "DUSK", daylight: 0.48 },
  { until: 1.01, name: "NIGHT", daylight: 0.08 },
];
