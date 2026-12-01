import { WORLD } from "./config.js";
import { addFloatingText, spawnBurst, spawnEnemy } from "./entities.js";
import { craftRecipe, placeStructure } from "./survival.js";

function setClock(state, day, clock) {
  state.day = day;
  state.elapsed = (day - 1) * WORLD.cycleSeconds + clock * WORLD.cycleSeconds;
  state.clock = clock;
}

function centerCamera(state) {
  state.camera.x = Math.max(0, Math.min(WORLD.width - 1280, state.player.x - 640));
  state.camera.y = Math.max(0, Math.min(WORLD.height - 720, state.player.y - 360));
}

function give(state, items) {
  for (const [item, amount] of Object.entries(items)) state.inventory[item] = amount;
}

function buildCamp(state, withPyre = false) {
  give(state, { wood: withPyre ? 26 : 18, stone: 9, fiber: 6, berry: 4, resin: 3, meal: 0, bandage: 0 });
  craftRecipe(state, "axe");
  craftRecipe(state, "campfire");
  placeStructure(state, "campfire", { x: 1280, y: 864 });
  craftRecipe(state, "wall");
  placeStructure(state, "wall", { x: 1408, y: 832 });
  craftRecipe(state, "wall");
  placeStructure(state, "wall", { x: 1136, y: 832 });
  craftRecipe(state, "torch");
  if (withPyre) {
    craftRecipe(state, "pyre");
    for (const spot of [{ x: 1024, y: 864 }, { x: 992, y: 832 }, { x: 1056, y: 896 }, { x: 960, y: 864 }]) {
      if (placeStructure(state, "pyre", spot).ok) break;
    }
  }
}

function setCampfireFuel(state, fuel) {
  const fire = state.world.structures.find((structure) => structure.kind === "campfire");
  if (fire) fire.fuel = fuel;
}

function buildDefenseCorner(state, wallHp) {
  const eastWall = state.world.structures.find((structure) => structure.kind === "wall" && structure.x === 1408 && structure.y === 832);
  if (eastWall) eastWall.hp = wallHp;
  return eastWall;
}

export function applyShotScene(state, name) {
  if (!name) return;
  state.paused = true;
  state.shotName = name;
  state.enemies = [];
  state.world.pickups = [];

  if (name === "cover") {
    setClock(state, 1, 0.69);
    state.weather = "clear";
    state.player.x = 1248;
    state.player.y = 884;
    buildCamp(state, false);
    setCampfireFuel(state, 64);
    buildDefenseCorner(state, 58);
    give(state, { wood: 6, stone: 4, fiber: 3, berry: 2, meal: 1, resin: 1, bandage: 1 });
    state.player.health = 86;
    state.player.hunger = 64;
    state.player.stamina = 78;
    state.player.warmth = 82;
    state.player.torchTime = 64;
    state.player.facing = 0.13;
    state.player.swing = 0.62;
    state.hitStop = 0.04;
    state.objectiveStage = 2;
    const coverHound = spawnEnemy(state, "hound", 1402, 858);
    coverHound.hp = 5;
    coverHound.lunge = 0.2;
    spawnBurst(state, 1388, 856, "#ffd166", 12);
    for (const particle of state.particles) { particle.x += particle.vx * 0.35; particle.y += particle.vy * 0.35; }
    addFloatingText(state, 1350, 1010, "WALL HIT", "#ffb3b3");
    spawnEnemy(state, "mite", 1108, 962);
    state.message = "Dusk: defend the fire";
    state.messageTime = 99;
  } else if (name === "day") {
    setClock(state, 1, 0.42);
    state.weather = "clear";
    buildCamp(state, false);
    state.player.x = 1168;
    state.player.y = 838;
    state.player.facing = -2.2;
    state.player.swing = 0.65;
    give(state, { wood: 6, stone: 4, fiber: 3, berry: 2, meal: 1, resin: 2, bandage: 1 });
    state.buildMode = "wall";
    state.input.mouse.x = 760;
    state.input.mouse.y = 520;
    state.player.health = 96;
    state.player.hunger = 74;
    state.player.torchTime = 0;
    state.objectiveStage = 2;
    spawnEnemy(state, "mite", 905, 775);
    spawnBurst(state, 1074, 818, "#d7ff8a", 11);
    for (const particle of state.particles) { particle.x += particle.vx * 0.22; particle.y += particle.vy * 0.22; }
    addFloatingText(state, 1070, 810, "+1 WOOD", "#b8ff9e");
    state.message = "Gather, craft, build before dusk";
    state.messageTime = 99;
  } else if (name === "night") {
    setClock(state, 1, 0.86);
    state.weather = "rain";
    state.player.x = 1248;
    state.player.y = 862;
    buildCamp(state, false);
    setCampfireFuel(state, 38);
    buildDefenseCorner(state, 44);
    give(state, { wood: 3, stone: 2, fiber: 1, berry: 1, meal: 1, resin: 1, bandage: 1 });
    state.player.health = 72;
    state.player.hunger = 48;
    state.player.stamina = 66;
    state.player.warmth = 38;
    state.player.torchTime = 48;
    state.player.facing = 0.13;
    state.player.swing = 0.62;
    state.hitStop = 0.04;
    state.objectiveStage = 2;
    const nightHound = spawnEnemy(state, "hound", 1402, 858);
    nightHound.hp = 4;
    nightHound.lunge = 0.2;
    spawnBurst(state, 1388, 856, "#ffd166", 12);
    for (const particle of state.particles) { particle.x += particle.vx * 0.35; particle.y += particle.vy * 0.35; }
    addFloatingText(state, 1350, 1010, "WALL HIT", "#ffb3b3");
    spawnEnemy(state, "hound", 728, 432);
    spawnEnemy(state, "mite", 1450, 1030);
    state.message = "Rain: keep the fire alive";
    state.messageTime = 99;
  } else if (name === "dawn") {
    setClock(state, 2, 0.27);
    state.weather = "clear";
    state.player.x = 1204;
    state.player.y = 858;
    buildCamp(state, true);
    give(state, { wood: 5, stone: 3, fiber: 2, berry: 1, meal: 2, resin: 0, bandage: 1 });
    state.player.health = 91;
    state.player.hunger = 70;
    state.player.stamina = 88;
    state.player.warmth = 90;
    state.player.torchTime = 0;
    state.objectiveStage = 5;
    const dawnHound = spawnEnemy(state, "hound", 1370, 920);
    dawnHound.hp = 6;
    state.player.facing = 3.0;
    state.message = "Dawn: the pyre still burns";
    state.messageTime = 99;
  }

  centerCamera(state);
  if (name === "cover") {
    state.camera.y = 500;
  }
  if (name === "dawn") {
    state.camera.x = 560;
    state.camera.y = 430;
  }
}
