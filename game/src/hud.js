import { HOTBAR, ITEMS, PHASES, RECIPES, VIEW, WORLD } from "./config.js";
import { clamp } from "./random.js";
import { canAfford, costText, objectiveText } from "./survival.js";
import { nearestEnemy } from "./entities.js";
import { nearestResource, nearestStructure } from "./world.js";

const CRAFT_PANEL = { x: 900, y: 338, width: 364, height: 364 };
const CRAFT_ROW_TOP = 50;
const CRAFT_ROW_HEIGHT = 37;

function panel(ctx, x, y, width, height) {
  ctx.fillStyle = "rgba(7, 20, 24, 0.82)";
  ctx.strokeStyle = "rgba(190, 242, 200, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 14);
  ctx.fill();
  ctx.stroke();
}

function meter(ctx, x, y, width, label, value, color) {
  ctx.font = "900 17px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(label, x, y + 17);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.roundRect(x + 104, y, width, 20, 9);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x + 104, y, width * clamp(value / 100, 0, 1), 20, 9);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "right";
  ctx.fillText(String(Math.round(value)), x + 104 + width - 8, y + 16);
}

function phaseName(clock) {
  return PHASES.find((phase) => clock < phase.until)?.name || "DAY";
}

function drawVitals(ctx, state) {
  panel(ctx, 16, 14, 386, 150);
  ctx.font = "900 23px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffe8a3";
  ctx.fillText("EMBERFALL HOLLOW", 30, 43);
  meter(ctx, 30, 56, 208, "HEALTH", state.player.health, "#ff5d6c");
  meter(ctx, 30, 84, 208, "HUNGER", state.player.hunger, "#ffb703");
  meter(ctx, 30, 112, 208, "STAMINA", state.player.stamina, "#7dd3fc");
  ctx.font = "900 15px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = state.player.warmth < 30 ? "#ffb3b3" : "#b8ff9e";
  ctx.fillText(`WARMTH ${Math.round(state.player.warmth)}`, 30, 152);
  if (state.player.torchTime > 0) ctx.fillText(`TORCH ${Math.ceil(state.player.torchTime)}s`, 148, 152);
  if (state.player.hasAxe) ctx.fillText("STONE AXE", 244, 152);
}

function drawClockAndObjective(ctx, state) {
  panel(ctx, 414, 14, 452, 96);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 34px Arial, sans-serif";
  ctx.fillText(`DAY ${state.day} · ${phaseName(state.clock)}`, 640, 52);
  ctx.font = "900 17px Arial, sans-serif";
  ctx.fillStyle = state.weather === "rain" ? "#aee2ff" : "#ffe8a3";
  ctx.fillText(state.weather === "rain" ? "RAIN — fire burns faster" : "CLEAR — gather while light lasts", 640, 78);

  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.roundRect(500, 88, 280, 9, 5);
  ctx.fill();
  ctx.fillStyle = state.daylight > 0.35 ? "#ffd166" : "#93c5fd";
  ctx.beginPath();
  ctx.roundRect(500, 88, 280 * state.clock, 9, 5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(500 + 280 * state.clock, 92, 8, 0, Math.PI * 2);
  ctx.fill();

  panel(ctx, 344, 120, 592, 50);
  ctx.font = "900 21px Arial, sans-serif";
  ctx.fillStyle = "#b8ff9e";
  ctx.fillText(objectiveText(state), 640, 152);
}

function drawMinimap(ctx, state) {
  const x = 1086;
  const y = 14;
  const width = 178;
  const height = 118;
  panel(ctx, x, y, width, height);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 8, y + 8, width - 16, height - 16, 8);
  ctx.clip();
  ctx.fillStyle = "#173a2d";
  ctx.fillRect(x + 8, y + 8, width - 16, height - 16);
  const sx = (worldX) => x + 8 + (worldX / WORLD.width) * (width - 16);
  const sy = (worldY) => y + 8 + (worldY / WORLD.height) * (height - 16);
  ctx.fillStyle = "#45d6bd";
  ctx.beginPath();
  ctx.ellipse(sx(1810), sy(1110), 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffb703";
  for (const structure of state.world.structures) {
    ctx.beginPath();
    ctx.arc(sx(structure.x), sy(structure.y), 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#ff3860";
  for (const enemy of state.enemies) {
    ctx.beginPath();
    ctx.arc(sx(enemy.x), sy(enemy.y), 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(sx(state.camera.x), sy(state.camera.y), (1280 / WORLD.width) * (width - 16), (720 / WORLD.height) * (height - 16));
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(sx(state.player.x), sy(state.player.y), 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.font = "900 14px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("MAP", x + 12, y + 24);
}

function drawItemIcon(ctx, item, x, y, size) {
  const spec = ITEMS[item];
  ctx.save();
  ctx.translate(x, y);
  if (item === "wood") {
    ctx.fillStyle = "#8b5a2b";
    ctx.fillRect(-16, -5, 32, 10);
    ctx.fillStyle = "#d99a4e";
    ctx.beginPath();
    ctx.arc(16, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === "stone") {
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.moveTo(-16, 10);
    ctx.lineTo(-8, -12);
    ctx.lineTo(10, -14);
    ctx.lineTo(17, 9);
    ctx.closePath();
    ctx.fill();
  } else if (item === "fiber") {
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = 4;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 8, 14);
      ctx.lineTo(i * 11, -14);
      ctx.stroke();
    }
  } else if (item === "berry") {
    ctx.fillStyle = spec.color;
    for (const [dx, dy] of [[-8, 2], [7, -4], [2, 10]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item === "meal") {
    ctx.fillStyle = "#f4f1de";
    ctx.beginPath();
    ctx.ellipse(0, 5, 18, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(12, 2);
    ctx.lineTo(0, 16);
    ctx.lineTo(-12, 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawInventory(ctx, state) {
  const x = 16;
  const y = 566;
  panel(ctx, x, y, 446, 136);
  ctx.font = "900 16px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("INVENTORY", x + 14, y + 24);
  HOTBAR.forEach((item, index) => {
    const slotX = x + 14 + index * 70;
    const slotY = y + 32;
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(slotX, slotY, 62, 62, 10);
    ctx.fill();
    ctx.stroke();
    drawItemIcon(ctx, item, slotX + 31, slotY + 27, 38);
    ctx.fillStyle = "rgba(4, 12, 16, 0.78)";
    ctx.beginPath();
    ctx.roundRect(slotX + 38, slotY + 3, 21, 20, 6);
    ctx.fill();
    ctx.font = "900 16px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(String(state.inventory[item] || 0), slotX + 48, slotY + 18);
    ctx.font = "900 11px Arial, sans-serif";
    ctx.fillText(ITEMS[item].label.toUpperCase(), slotX + 31, slotY + 57);
  });
  ctx.font = "900 14px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffe8a3";
  ctx.fillText(`BANDAGE ${state.inventory.bandage || 0} · Q eat · F bandage`, x + 14, y + 122);
}

export function craftButtonAt(x, y) {
  if (x < CRAFT_PANEL.x || x > CRAFT_PANEL.x + CRAFT_PANEL.width || y < CRAFT_PANEL.y || y > CRAFT_PANEL.y + CRAFT_PANEL.height) return -1;
  const row = Math.floor((y - (CRAFT_PANEL.y + CRAFT_ROW_TOP)) / CRAFT_ROW_HEIGHT);
  return row >= 0 && row < RECIPES.length ? row : -1;
}

function drawCraftPanel(ctx, state) {
  panel(ctx, CRAFT_PANEL.x, CRAFT_PANEL.y, CRAFT_PANEL.width, CRAFT_PANEL.height);
  ctx.font = "900 22px Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffe8a3";
  ctx.fillText("CRAFT / BUILD", CRAFT_PANEL.x + 16, CRAFT_PANEL.y + 32);
  ctx.font = "900 13px Arial, sans-serif";
  ctx.fillStyle = "#b8ff9e";
  ctx.fillText("keys 1–7", CRAFT_PANEL.x + 268, CRAFT_PANEL.y + 32);

  RECIPES.forEach((recipe, index) => {
    const y = CRAFT_PANEL.y + CRAFT_ROW_TOP + index * CRAFT_ROW_HEIGHT;
    const affordable = canAfford(state, recipe);
    const active = state.buildMode === recipe.id;
    ctx.fillStyle = active ? "rgba(184,255,158,0.3)" : affordable ? "rgba(255,255,255,0.13)" : "rgba(255,255,255,0.05)";
    ctx.beginPath();
    ctx.roundRect(CRAFT_PANEL.x + 12, y, CRAFT_PANEL.width - 24, 33, 8);
    ctx.fill();
    ctx.font = "900 17px Arial, sans-serif";
    ctx.fillStyle = affordable ? "#ffffff" : "#9fb2bd";
    ctx.fillText(`${index + 1} ${recipe.label}`, CRAFT_PANEL.x + 22, y + 23);
    ctx.font = "900 13px Arial, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(costText(recipe), CRAFT_PANEL.x + CRAFT_PANEL.width - 20, y + 23);
    ctx.textAlign = "left";
  });

  ctx.font = "900 15px Arial, sans-serif";
  ctx.fillStyle = "#ffffff";
  const selected = RECIPES.find((recipe) => recipe.id === state.buildMode);
  ctx.fillText(selected ? `Place ${selected.label}: click ground` : "Build recipes enter placement mode", CRAFT_PANEL.x + 16, CRAFT_PANEL.y + 340);
}

function drawPromptAndWarnings(ctx, state) {
  const enemy = nearestEnemy(state, state.player, 110);
  const node = nearestResource(state, state.player, 110);
  const fire = nearestStructure(state, state.player, 150);
  let prompt = "Move WASD · E gather / fight";
  if (state.buildMode) prompt = "Click ground to place";
  else if (fire && (fire.kind === "campfire" || fire.kind === "pyre") && fire.fuel < 55 && (state.inventory.wood || 0) > 0) prompt = "R — feed fire (−1 Wood)";
  else if (enemy) prompt = enemy.kind === "hound" ? "E — fight Gloomhound" : "E — swat Thorn Mite";
  else if (node) prompt = `E — gather ${node.type === "pine" ? "Ember Pine" : node.type === "basalt" ? "Basalt" : node.type === "reed" ? "Sedge Reed" : node.type === "berry" ? "Berry Bush" : "Glowcap"}`;

  panel(ctx, 478, 660, 398, 44);
  ctx.font = "900 18px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(prompt, 677, 688);

  for (const enemyWarning of state.enemies) {
    const dx = enemyWarning.x - state.player.x;
    const dy = enemyWarning.y - state.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 560 || dist > 980) continue;
    const angle = Math.atan2(dy, dx);
    const x = 640 + Math.cos(angle) * 560;
    const y = 360 + Math.sin(angle) * 285;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = "#ff3860";
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(-14, -15);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-14, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.font = "900 12px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffb3c6";
    ctx.fillText(enemyWarning.kind === "hound" ? "HOUND" : "MITE", x, y + 30);
  }

  if (state.messageTime > 0) {
    panel(ctx, 380, 182, 520, 40);
    ctx.font = "900 24px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(state.message, 640, 210);
  }
}

export function drawHud(ctx, state) {
  drawVitals(ctx, state);
  drawClockAndObjective(ctx, state);
  drawMinimap(ctx, state);
  drawInventory(ctx, state);
  drawCraftPanel(ctx, state);
  drawPromptAndWarnings(ctx, state);
  if (state.player.hurtFlash > 0) {
    ctx.fillStyle = `rgba(255, 45, 70, ${state.player.hurtFlash * 0.28})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
