import { ITEMS, RECIPES } from "./config.js";
import { clamp, distance } from "./random.js";
import { nearestStructure } from "./world.js";

export function addItem(state, item, amount = 1) {
  state.inventory[item] = (state.inventory[item] || 0) + amount;
  state.stats.gathered += amount;
}

export function recipeById(id) {
  return RECIPES.find((recipe) => recipe.id === id);
}

export function canAfford(state, recipe) {
  return Object.entries(recipe.cost).every(([item, amount]) => (state.inventory[item] || 0) >= amount);
}

export function costText(recipe) {
  return Object.entries(recipe.cost)
    .map(([item, amount]) => `${amount} ${ITEMS[item].label}`)
    .join(" + ");
}

export function hasLitFire(state, point = state.player, range = 210) {
  return state.world.structures.some(
    (structure) => (structure.kind === "campfire" || structure.kind === "pyre") && structure.fuel > 0 && distance(point, structure) <= range,
  );
}

export function lightAt(state, point) {
  let light = state.daylight;
  if (state.player.torchTime > 0) {
    const d = distance(point, state.player);
    light = Math.max(light, clamp(1 - d / 230, 0, 1));
  }
  for (const structure of state.world.structures) {
    if ((structure.kind === "campfire" || structure.kind === "pyre") && structure.fuel > 0) {
      const radius = structure.kind === "pyre" ? 260 : 190;
      const d = distance(point, structure);
      light = Math.max(light, clamp(1 - d / radius, 0, 1));
    }
  }
  return light;
}

function spendCost(state, recipe) {
  for (const [item, amount] of Object.entries(recipe.cost)) state.inventory[item] -= amount;
}

export function craftRecipe(state, id) {
  const recipe = recipeById(id);
  if (!recipe || !canAfford(state, recipe)) return { ok: false, reason: "Missing materials" };
  if (recipe.needsFire && !hasLitFire(state)) return { ok: false, reason: "Cook beside a lit fire" };
  if (id === "axe" && state.player.hasAxe) return { ok: false, reason: "Axe already crafted" };
  if (recipe.kind === "build") {
    state.buildMode = id;
    return { ok: true, recipe };
  }

  spendCost(state, recipe);
  state.stats.crafted += 1;

  if (id === "axe") state.player.hasAxe = true;
  if (id === "torch") state.player.torchTime = 90;
  if (id === "meal") addItem(state, "meal", 1);
  if (id === "bandage") addItem(state, "bandage", 1);

  return { ok: true, recipe };
}

export function placeStructure(state, kind, point) {
  const recipe = recipeById(kind);
  if (!recipe || recipe.kind !== "build") return { ok: false, reason: "Choose a build recipe" };
  if (!canAfford(state, recipe)) return { ok: false, reason: "Missing materials" };
  const snapped = { x: Math.round(point.x / 32) * 32, y: Math.round(point.y / 32) * 32 };
  if (distance(snapped, state.player) > 260) return { ok: false, reason: "Too far to build" };
  const blocked =
    state.world.resources.some((node) => node.respawn <= 0 && distance(snapped, node) < 52) ||
    state.world.structures.some((structure) => distance(snapped, structure) < 58);
  if (blocked) return { ok: false, reason: "Blocked ground" };

  const structure = {
    id: state.nextStructureId++,
    kind,
    x: snapped.x,
    y: snapped.y,
    hp: kind === "wall" ? 90 : kind === "pyre" ? 140 : 70,
    maxHp: kind === "wall" ? 90 : kind === "pyre" ? 140 : 70,
    fuel: kind === "campfire" ? 100 : kind === "pyre" ? 160 : 0,
    builtAt: state.elapsed,
  };
  spendCost(state, recipe);
  state.stats.crafted += 1;
  state.world.structures.push(structure);
  state.buildMode = null;
  if (kind === "campfire" && state.objectiveStage === 1) state.objectiveStage = 2;
  if (kind === "pyre") {
    state.pyreBuiltDay = state.day;
    if (state.objectiveStage === 4) state.objectiveStage = 5;
  }
  return { ok: true, structure };
}

export function eatFood(state) {
  const player = state.player;
  if ((state.inventory.meal || 0) > 0) {
    state.inventory.meal -= 1;
    player.hunger = clamp(player.hunger + 46, 0, 100);
    player.health = clamp(player.health + 6, 0, 100);
    return "Ate a cooked meal";
  }
  if ((state.inventory.berry || 0) > 0) {
    state.inventory.berry -= 1;
    player.hunger = clamp(player.hunger + 16, 0, 100);
    return "Ate berries";
  }
  return "No food carried";
}

export function useBandage(state) {
  if ((state.inventory.bandage || 0) <= 0) return "No bandage carried";
  state.inventory.bandage -= 1;
  state.player.health = clamp(state.player.health + 28, 0, 100);
  return "Bandaged wounds";
}

export function damagePlayer(state, amount, source = "danger") {
  const player = state.player;
  if (player.invulnerable > 0 || state.mode !== "playing") return false;
  player.health = clamp(player.health - amount, 0, 100);
  player.invulnerable = 0.55;
  player.hurtFlash = 0.35;
  state.shake = Math.max(state.shake, 7);
  state.message = `${source} hit Mira`;
  state.messageTime = 1.6;
  if (player.health <= 0) state.mode = "dead";
  return true;
}

export function updateSurvival(state, dt) {
  const player = state.player;
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);
  player.torchTime = Math.max(0, player.torchTime - dt);

  const sprinting = state.input.sprint && player.stamina > 1 && (state.input.moveX || state.input.moveY);
  player.hunger = clamp(player.hunger - dt * (sprinting ? 0.42 : 0.25), 0, 100);
  player.stamina = clamp(player.stamina + (sprinting ? -18 * dt : 13 * dt), 0, 100);

  const nearFire = hasLitFire(state, player, 190);
  const coldPressure = state.weather === "rain" ? 0.75 : state.daylight < 0.25 ? 0.45 : 0.08;
  player.warmth = clamp(player.warmth + (nearFire ? 9 * dt : -coldPressure * dt), 0, 100);

  if (player.hunger <= 0) player.health = clamp(player.health - dt * 1.15, 0, 100);
  if (player.warmth <= 0) player.health = clamp(player.health - dt * 0.8, 0, 100);
  if (player.hunger > 55 && player.warmth > 35 && player.health > 0) {
    player.health = clamp(player.health + dt * 0.35, 0, 100);
  }
  if (player.health <= 0) state.mode = "dead";

  for (const structure of state.world.structures) {
    if (structure.kind === "campfire" || structure.kind === "pyre") {
      structure.fuel = Math.max(0, structure.fuel - dt * (state.weather === "rain" ? 0.55 : 0.32));
    }
  }

  const fire = nearestStructure(state, player, 90);
  if (fire && (fire.kind === "campfire" || fire.kind === "pyre") && state.input.feedFire && (state.inventory.wood || 0) > 0) {
    state.inventory.wood -= 1;
    fire.fuel = clamp(fire.fuel + 35, 0, 180);
    state.input.feedFire = false;
    state.message = "Added wood to the fire";
    state.messageTime = 1.4;
  }
}

export function objectiveText(state) {
  const inv = state.inventory;
  switch (state.objectiveStage) {
    case 0:
      return `Gather campfire materials: Wood ${Math.min(inv.wood || 0, 3)}/3 · Stone ${Math.min(inv.stone || 0, 2)}/2`;
    case 1:
      return "Build a campfire before dusk";
    case 2:
      return "Survive the first night";
    case 3:
      return `Gather Glowcap resin: ${Math.min(inv.resin || 0, 2)}/2`;
    case 4:
      return "Build the Signal Pyre";
    case 5:
      return "Hold the pyre until the next dawn";
    default:
      return "Survive Emberfall Hollow";
  }
}
