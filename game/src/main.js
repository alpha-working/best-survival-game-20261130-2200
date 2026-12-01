import { RECIPES, WORLD } from "./config.js";
import { createAudio } from "./audio.js";
import { createPlayer, interact, screenToWorld, spawnEnemy, updateCamera, updateEffects, updateEnemies, updatePickups, updatePlayer } from "./entities.js";
import { craftButtonAt } from "./hud.js";
import { createInput } from "./input.js";
import { makeRng, smoothDaylight } from "./random.js";
import { drawEndScreen, drawGame } from "./render.js";
import { applyShotScene } from "./shots.js";
import { craftRecipe, eatFood, placeStructure, updateSurvival, useBandage } from "./survival.js";
import { createWorld, updateWorldTimers } from "./world.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get("seed") || 7);
const input = createInput(canvas);
const audio = createAudio();

function createState() {
  const rng = makeRng(seed);
  return {
    mode: "playing",
    paused: false,
    shotName: null,
    rng,
    input,
    audio,
    world: createWorld(seed),
    player: createPlayer(),
    enemies: [],
    particles: [],
    floatingTexts: [],
    inventory: { wood: 0, stone: 0, fiber: 0, berry: 0, meal: 0, resin: 0, bandage: 0 },
    camera: { x: 560, y: 460 },
    elapsed: WORLD.cycleSeconds * 0.34,
    clock: 0.34,
    previousClock: 0.34,
    daylight: 1,
    day: 1,
    weather: "clear",
    weatherTimer: 42,
    miteTimer: 5,
    houndTimer: 8,
    objectiveStage: 0,
    pyreBuiltDay: null,
    buildMode: null,
    message: "Gather 3 wood and 2 stone",
    messageTime: 3,
    shake: 0,
    hitStop: 0,
    nextEnemyId: 1,
    nextStructureId: 1,
    stats: { gathered: 0, crafted: 0, defeated: 0 },
  };
}

let state = createState();
applyShotScene(state, params.get("shot"));

function announce(text) {
  state.message = text;
  state.messageTime = 2.2;
  status.textContent = text;
}

function handleCraft(index) {
  const recipe = RECIPES[index];
  if (!recipe) return;
  const result = craftRecipe(state, recipe.id);
  if (!result.ok) {
    announce(result.reason);
    return;
  }
  audio.play(recipe.kind === "build" ? "build" : "craft");
  announce(recipe.kind === "build" ? `Place the ${recipe.label}` : `Crafted ${recipe.label}`);
}

function handleInput() {
  if (input.clicked) audio.unlock();
  if (state.mode !== "playing") {
    if (input.restart) {
      state = createState();
      announce("A new dawn in Emberfall Hollow");
    }
    return;
  }

  if (input.craftIndex >= 0) handleCraft(input.craftIndex);
  if (input.buildToggle) {
    state.buildMode = state.buildMode ? null : "campfire";
    announce(state.buildMode ? "Build mode: campfire" : "Build mode off");
  }
  if (input.eat) {
    announce(eatFood(state));
    audio.play("eat");
  }
  if (input.bandage) announce(useBandage(state));

  if (input.clicked) {
    const craftIndex = craftButtonAt(input.mouse.x, input.mouse.y);
    if (craftIndex >= 0) {
      handleCraft(craftIndex);
      return;
    }
    if (state.buildMode) {
      const result = placeStructure(state, state.buildMode, screenToWorld(state, input.mouse.x, input.mouse.y));
      announce(result.ok ? "Built it" : result.reason);
      if (result.ok) audio.play("build");
      return;
    }
    announce(interact(state));
  } else if (input.interact) {
    announce(interact(state));
  }
}

function updateClockAndWeather(dt) {
  state.previousClock = state.clock;
  state.elapsed += dt;
  state.clock = (state.elapsed % WORLD.cycleSeconds) / WORLD.cycleSeconds;
  state.daylight = smoothDaylight(state.clock);

  if (state.previousClock > 0.9 && state.clock < 0.1) {
    state.day += 1;
    announce(`Day ${state.day} begins`);
    audio.play("dawn");
  }
  if (state.objectiveStage === 2 && state.day >= 2 && state.clock > 0.24 && state.clock < 0.4) {
    state.objectiveStage = 3;
    announce("First night survived. Find Glowcap resin");
  }
  if (state.objectiveStage === 5 && state.pyreBuiltDay !== null && state.day > state.pyreBuiltDay && state.clock > 0.24) {
    state.mode = "won";
  }

  state.weatherTimer -= dt;
  if (state.weatherTimer <= 0) {
    state.weather = state.weather === "clear" && state.rng.next() < 0.45 ? "rain" : "clear";
    state.weatherTimer = state.rng.range(34, 58);
    announce(state.weather === "rain" ? "Rain rolls over the hollow" : "The rain clears");
  }
}

function updateSpawns(dt) {
  state.miteTimer -= dt;
  if (state.miteTimer <= 0) {
    const mites = state.enemies.filter((enemy) => enemy.kind === "mite").length;
    if (mites < 3 && state.daylight > 0.35) {
      const angle = state.rng.range(0, Math.PI * 2);
      spawnEnemy(state, "mite", state.player.x + Math.cos(angle) * 520, state.player.y + Math.sin(angle) * 520);
    }
    state.miteTimer = state.rng.range(12, 20);
  }

  state.houndTimer -= dt;
  if (state.houndTimer <= 0) {
    const hounds = state.enemies.filter((enemy) => enemy.kind === "hound").length;
    const cap = 2 + state.day;
    if (state.daylight < 0.3 && hounds < cap) {
      const angle = state.rng.range(0, Math.PI * 2);
      spawnEnemy(state, "hound", state.player.x + Math.cos(angle) * 680, state.player.y + Math.sin(angle) * 680);
      announce("Gloomhounds circle in the dark");
    }
    state.houndTimer = state.rng.range(10, 16);
  }
}

function update(dt) {
  input.update();
  handleInput();
  if (state.paused || state.mode !== "playing") {
    input.consumeFrame();
    return;
  }
  if (state.hitStop > 0) {
    state.hitStop = Math.max(0, state.hitStop - dt);
    updateEffects(state, dt * 0.35);
    updateCamera(state, dt);
    state.messageTime = Math.max(0, state.messageTime - dt);
    input.consumeFrame();
    return;
  }
  updateClockAndWeather(dt);
  updatePlayer(state, dt);
  updateSurvival(state, dt);
  updateEnemies(state, dt);
  updatePickups(state, dt);
  updateWorldTimers(state, dt);
  updateSpawns(dt);
  updateEffects(state, dt);
  updateCamera(state, dt);
  state.messageTime = Math.max(0, state.messageTime - dt);
  input.consumeFrame();
}

function snapshot() {
  return {
    mode: state.mode,
    day: state.day,
    clock: Number(state.clock.toFixed(3)),
    daylight: Number(state.daylight.toFixed(3)),
    weather: state.weather,
    objectiveStage: state.objectiveStage,
    buildMode: state.buildMode,
    player: {
      x: Math.round(state.player.x),
      y: Math.round(state.player.y),
      health: Math.round(state.player.health),
      hunger: Math.round(state.player.hunger),
      stamina: Math.round(state.player.stamina),
      warmth: Math.round(state.player.warmth),
      hasAxe: state.player.hasAxe,
      torchTime: Math.round(state.player.torchTime),
    },
    inventory: { ...state.inventory },
    enemies: state.enemies.map((enemy) => ({ kind: enemy.kind, x: Math.round(enemy.x), y: Math.round(enemy.y), hp: enemy.hp })),
    structures: state.world.structures.map((structure) => ({ kind: structure.kind, x: structure.x, y: structure.y, hp: structure.hp, fuel: Math.round(structure.fuel) })),
    stats: { ...state.stats },
  };
}

window.emberfall = {
  get state() {
    return state;
  },
  snapshot,
  actions: {
    interact: () => interact(state),
    craft: (id) => craftRecipe(state, id),
    place: (id, x, y) => placeStructure(state, id, { x, y }),
    eat: () => eatFood(state),
  },
};

let lastTime = performance.now();
let firstFrame = true;
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  drawGame(ctx, state);
  if (state.mode !== "playing") drawEndScreen(ctx, state);
  if (firstFrame) {
    document.body.dataset.ready = "true";
    firstFrame = false;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
