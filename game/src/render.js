import { VIEW, WORLD } from "./config.js";
import { clamp, lerp } from "./random.js";
import { drawHud } from "./hud.js";

function circle(ctx, x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundedRect(ctx, x, y, width, height, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

function visible(state, x, y, margin = 120) {
  return x > state.camera.x - margin && y > state.camera.y - margin && x < state.camera.x + VIEW.width + margin && y < state.camera.y + VIEW.height + margin;
}

function drawGround(ctx, state) {
  const daylight = state.daylight;
  const top = daylight > 0.6 ? "#417c54" : daylight > 0.25 ? "#356552" : "#183642";
  const bottom = daylight > 0.6 ? "#2a5c3e" : daylight > 0.25 ? "#22483d" : "#0d2230";
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.save();
  ctx.translate(-state.camera.x, -state.camera.y);
  ellipse(ctx, 1200, 820, 360, 230, "rgba(214, 178, 106, 0.24)");
  ellipse(ctx, 1200, 820, 255, 160, "rgba(255, 214, 140, 0.16)");
  ellipse(ctx, 1810, 1110, 260, 150, "rgba(69, 154, 180, 0.42)");
  ellipse(ctx, 1810, 1110, 215, 118, "rgba(111, 205, 226, 0.32)");
  for (const patch of [[760, 620, 150, 70], [980, 1010, 180, 80], [1510, 690, 170, 76], [1660, 980, 150, 66], [560, 980, 130, 58]]) {
    ellipse(ctx, patch[0], patch[1], patch[2], patch[3], "rgba(8, 28, 24, 0.20)");
  }

  for (const decoration of state.world.decorations) {
    if (!visible(state, decoration.x, decoration.y, 40)) continue;
    if (decoration.kind === "grass") {
      ctx.strokeStyle = decoration.tone > 0.5 ? "#7fbf62" : "#4f9a55";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(decoration.x, decoration.y);
      ctx.lineTo(decoration.x - 4, decoration.y - decoration.size);
      ctx.moveTo(decoration.x + 3, decoration.y);
      ctx.lineTo(decoration.x + 6, decoration.y - decoration.size * 0.8);
      ctx.stroke();
    } else if (decoration.kind === "fern") {
      ellipse(ctx, decoration.x, decoration.y, decoration.size, decoration.size * 0.45, "#2f7d4f");
    } else if (decoration.kind === "pebble") {
      ellipse(ctx, decoration.x, decoration.y, decoration.size * 0.7, decoration.size * 0.35, "#82909b");
    } else {
      circle(ctx, decoration.x, decoration.y, decoration.size * 0.35, "#8be9d8");
    }
  }

  ctx.strokeStyle = "rgba(240, 214, 150, 0.18)";
  ctx.lineWidth = 34;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(260, 1260);
  ctx.bezierCurveTo(760, 1040, 1120, 900, 1600, 720);
  ctx.bezierCurveTo(1900, 610, 2050, 520, 2260, 330);
  ctx.stroke();
  ctx.restore();
}

function drawResource(ctx, state, node) {
  if (!visible(state, node.x, node.y, 90) || node.respawn > 0) return;
  const wobble = Math.sin(state.elapsed * 2 + node.wobble) * 2;
  ellipse(ctx, node.x, node.y + 24, 34, 10, "rgba(0,0,0,0.24)");

  if (node.type === "pine") {
    ctx.fillStyle = "#6b3f24";
    ctx.fillRect(node.x - 7, node.y - 8, 14, 42);
    circle(ctx, node.x + wobble, node.y - 42, 38, "#14532d");
    circle(ctx, node.x - 24, node.y - 20, 28, "#1d6b3d");
    circle(ctx, node.x + 25, node.y - 20, 28, "#237447");
    circle(ctx, node.x - 10, node.y - 52, 16, "#2f9e5f");
    circle(ctx, node.x + 12, node.y - 54, 5, "#ffb703");
  } else if (node.type === "basalt") {
    ctx.fillStyle = "#64748b";
    ctx.beginPath();
    ctx.moveTo(node.x - 32, node.y + 20);
    ctx.lineTo(node.x - 18, node.y - 22);
    ctx.lineTo(node.x + 8, node.y - 34);
    ctx.lineTo(node.x + 34, node.y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.moveTo(node.x - 12, node.y - 18);
    ctx.lineTo(node.x + 7, node.y - 29);
    ctx.lineTo(node.x + 18, node.y + 4);
    ctx.closePath();
    ctx.fill();
  } else if (node.type === "reed") {
    ctx.strokeStyle = "#a3d65c";
    ctx.lineWidth = 5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(node.x + i * 8, node.y + 22);
      ctx.quadraticCurveTo(node.x + i * 10 + wobble, node.y - 8, node.x + i * 13, node.y - 34 - Math.abs(i) * -3);
      ctx.stroke();
    }
  } else if (node.type === "berry") {
    circle(ctx, node.x, node.y, 30, "#1f7a45");
    circle(ctx, node.x - 18, node.y + 8, 20, "#2c9959");
    circle(ctx, node.x + 19, node.y + 7, 20, "#278653");
    for (const [dx, dy] of [[-14, -8], [8, -14], [18, 5], [-3, 10]]) circle(ctx, node.x + dx, node.y + dy, 6, "#ff5d8f");
  } else {
    ctx.fillStyle = "#d8fff4";
    ctx.fillRect(node.x - 4, node.y - 4, 8, 24);
    ellipse(ctx, node.x, node.y - 12, 24, 14, "#45d6bd");
    circle(ctx, node.x - 8, node.y - 15, 4, "#eafffb");
    circle(ctx, node.x + 9, node.y - 10, 3, "#eafffb");
  }

  if (node.hp < node.maxHp) {
    roundedRect(ctx, node.x - 24, node.y - 78, 48, 7, 4, "rgba(0,0,0,0.45)");
    roundedRect(ctx, node.x - 22, node.y - 76, 44 * (node.hp / node.maxHp), 3, 2, "#b8ff9e");
  }
}

function drawStructure(ctx, state, structure) {
  if (!visible(state, structure.x, structure.y, 140)) return;
  ellipse(ctx, structure.x, structure.y + 26, 48, 13, "rgba(0,0,0,0.28)");

  if (structure.kind === "campfire") {
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      circle(ctx, structure.x + Math.cos(angle) * 28, structure.y + Math.sin(angle) * 18, 8, "#8b98a5");
    }
    ctx.strokeStyle = "#6b3f24";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(structure.x - 24, structure.y + 12);
    ctx.lineTo(structure.x + 24, structure.y - 6);
    ctx.moveTo(structure.x + 22, structure.y + 12);
    ctx.lineTo(structure.x - 22, structure.y - 8);
    ctx.stroke();
    if (structure.fuel > 0) drawFlame(ctx, state, structure.x, structure.y - 8, 1.3);
  } else if (structure.kind === "wall") {
    ctx.fillStyle = "#7c4a26";
    for (let i = -2; i <= 2; i++) {
      const x = structure.x + i * 16;
      ctx.beginPath();
      ctx.moveTo(x - 7, structure.y + 24);
      ctx.lineTo(x, structure.y - 34 - (Math.abs(i) % 2) * 8);
      ctx.lineTo(x + 7, structure.y + 24);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#4d7c3a";
    ctx.fillRect(structure.x - 42, structure.y - 8, 84, 7);
    if (structure.hp < structure.maxHp) {
      ctx.strokeStyle = "rgba(30, 16, 8, 0.75)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(structure.x - 24, structure.y - 28);
      ctx.lineTo(structure.x - 8, structure.y - 6);
      ctx.lineTo(structure.x - 20, structure.y + 14);
      ctx.moveTo(structure.x + 16, structure.y - 32);
      ctx.lineTo(structure.x + 6, structure.y - 8);
      ctx.lineTo(structure.x + 22, structure.y + 10);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = "#5b3a22";
    ctx.fillRect(structure.x - 9, structure.y - 86, 18, 104);
    ctx.strokeStyle = "#7c4a26";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(structure.x - 42, structure.y + 22);
    ctx.lineTo(structure.x, structure.y - 72);
    ctx.lineTo(structure.x + 42, structure.y + 22);
    ctx.stroke();
    if (structure.fuel > 0) {
      drawFlame(ctx, state, structure.x, structure.y - 58, 1.8);
      for (let i = 0; i < 6; i++) {
        const rise = ((state.elapsed * 22 + i * 26) % 150);
        const puffX = structure.x + Math.sin(state.elapsed * 1.4 + i * 1.7) * 10 + rise * 0.12;
        ctx.globalAlpha = 0.72 * (1 - rise / 180);
        circle(ctx, puffX, structure.y - 118 - rise, 13 + rise * 0.13, "#e8f1f5");
      }
      ctx.globalAlpha = 1;
    }
  }

}

function drawStructureLabel(ctx, state, structure) {
  if (!visible(state, structure.x, structure.y, 140)) return;
  const label = structure.kind === "campfire" ? "CAMPFIRE" : structure.kind === "wall" ? "THORN WALL" : "SIGNAL PYRE";
  const status = structure.kind === "wall" ? `HP ${Math.ceil(structure.hp)}` : `FUEL ${Math.ceil(structure.fuel)}`;
  const labelY = structure.kind === "pyre" ? structure.y - 176 : structure.y - 84;
  const width = Math.max(label.length * 11 + 26, 118);
  roundedRect(ctx, structure.x - width / 2, labelY - 20, width, 42, 8, "rgba(4, 12, 16, 0.8)");
  ctx.font = "900 16px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe8a3";
  ctx.fillText(label, structure.x, labelY);
  ctx.font = "900 12px Arial, sans-serif";
  ctx.fillStyle = "#b8ff9e";
  ctx.fillText(status, structure.x, labelY + 16);

  if (structure.hp < structure.maxHp) {
    roundedRect(ctx, structure.x - 40, labelY - 34, 80, 9, 4, "rgba(0,0,0,0.55)");
    roundedRect(ctx, structure.x - 38, labelY - 32, 76 * (structure.hp / structure.maxHp), 5, 2, "#ffd166");
  }
}

function drawFlame(ctx, state, x, y, scale) {
  const flicker = Math.sin(state.elapsed * 11 + x * 0.01) * 3;
  const flame = (width, height, color, offset = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - width, y + height * 0.45);
    ctx.quadraticCurveTo(x - width * 0.7, y - height * 0.1, x + offset, y - height);
    ctx.quadraticCurveTo(x + width * 0.75, y - height * 0.05, x + width, y + height * 0.45);
    ctx.quadraticCurveTo(x, y + height * 0.62, x - width, y + height * 0.45);
    ctx.fill();
  };
  flame(21 * scale, 38 * scale, "#ff7b00", flicker * 0.35);
  flame(13 * scale, 27 * scale, "#ffb703", flicker * 0.2);
  flame(6 * scale, 16 * scale, "#fff3b0", 0);
  for (let i = 0; i < 5; i++) {
    const rise = ((state.elapsed * 26 + i * 17 + x * 0.05) % 46) * scale;
    circle(ctx, x + Math.sin(state.elapsed * 3 + i * 2.1) * 9 * scale, y - 14 * scale - rise, 2.2 * scale, "#ffd166");
  }
}

function drawPickup(ctx, state, pickup) {
  if (!visible(state, pickup.x, pickup.y, 60)) return;
  const y = pickup.y + Math.sin(pickup.bob) * 4;
  circle(ctx, pickup.x, y, 13, pickup.item === "berry" ? "#ff5d8f" : "#9ed36a");
  circle(ctx, pickup.x - 4, y - 4, 4, "#ffffff");
}

function drawPlayer(ctx, state) {
  const player = state.player;
  const bob = Math.sin(player.walkCycle) * 2;
  ellipse(ctx, player.x, player.y + 25, 25, 8, "rgba(0,0,0,0.3)");

  ctx.save();
  ctx.translate(player.x, player.y + bob);
  ctx.scale(1.42, 1.42);
  if (player.hurtFlash > 0) ctx.globalAlpha = 0.65;
  ctx.rotate(Math.sin(player.walkCycle) * 0.04);
  ctx.fillStyle = "#0b5f57";
  ctx.beginPath();
  ctx.moveTo(-18, 24);
  ctx.quadraticCurveTo(-22, -8, 0, -24);
  ctx.quadraticCurveTo(22, -8, 18, 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(4, 24, 22, 0.65)";
  ctx.lineWidth = 2;
  ctx.stroke();
  circle(ctx, 0, -25, 15, "#f2c29b");
  ctx.fillStyle = "#134e4a";
  ctx.beginPath();
  ctx.arc(0, -29, 17, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ff8c42";
  ctx.fillRect(-14, -13, 28, 7);
  ctx.strokeStyle = "rgba(190, 242, 255, 0.9)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -4, 23, -0.9, 0.9);
  ctx.stroke();

  if (player.swing > 0) {
    const progress = 1 - player.swing;
    ctx.save();
    ctx.rotate(player.facing);
    ctx.globalAlpha = 0.3 + player.swing * 0.35;
    ctx.strokeStyle = "#fff3b0";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(0, 0, 74, -0.45 + progress * 0.55, 0.25 + progress * 0.55);
    ctx.stroke();
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 80, -0.3 + progress * 0.55, 0.18 + progress * 0.55);
    ctx.stroke();
    ctx.restore();
  }

  const swingAngle = player.facing + (player.swing > 0 ? Math.sin(player.swing * Math.PI) * 0.9 : 0.25);
  ctx.save();
  ctx.rotate(swingAngle);
  ctx.strokeStyle = "#8b5a2b";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(14, 4);
  ctx.lineTo(38, 0);
  ctx.stroke();
  if (player.hasAxe) {
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath();
    ctx.moveTo(36, -10);
    ctx.lineTo(50, -3);
    ctx.lineTo(38, 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  if (player.torchTime > 0) {
    ctx.strokeStyle = "#7c4a26";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-16, 2);
    ctx.lineTo(-27, -18);
    ctx.stroke();
    drawFlame(ctx, state, -31, -22, 0.45);
  }
  ctx.restore();
}

function drawEnemy(ctx, state, enemy) {
  if (!visible(state, enemy.x, enemy.y, 100)) return;
  ellipse(ctx, enemy.x, enemy.y + 20, enemy.radius, 8, "rgba(0,0,0,0.3)");
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  const baseScale = enemy.kind === "hound" ? 1.34 : 1.26;
  const recoil = clamp((enemy.recoil || 0) / 0.22, 0, 1);
  const lunge = clamp((enemy.lunge || 0) / 0.22, 0, 1);
  ctx.scale(baseScale * (1 + lunge * 0.16 - recoil * 0.07), baseScale * (1 - lunge * 0.07 + recoil * 0.1));
  if (enemy.hitFlash > 0) ctx.globalAlpha = 0.55;

  if (enemy.kind === "hound") {
    const facing = Math.atan2(state.player.y - enemy.y, state.player.x - enemy.x);
    ctx.rotate(facing);
    ctx.translate(-recoil * 10 + lunge * 8, 0);
    ellipse(ctx, 0, 0, 42, 22, "#2c1c44");
    ctx.strokeStyle = "rgba(255, 93, 143, 0.75)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 43, 23, 0, 0, Math.PI * 2);
    ctx.stroke();
    circle(ctx, 38, -3, 18, "#31204a");
    ctx.fillStyle = "#170d26";
    ctx.beginPath();
    ctx.moveTo(22, -16);
    ctx.lineTo(29, -30);
    ctx.lineTo(36, -14);
    ctx.closePath();
    ctx.fill();
    circle(ctx, 36, -6, 6, "#ff3860");
    circle(ctx, 37, -7, 2.2, "#ffd7e0");
    ctx.strokeStyle = "#170d26";
    ctx.lineWidth = 6;
    for (const [x, y] of [[-20, 13], [18, 13], [-16, -13], [20, -12]]) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 16);
      ctx.stroke();
    }
  } else {
    circle(ctx, 0, 0, 21, "#a86f16");
    ctx.strokeStyle = "#3f2a08";
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + state.elapsed * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 14, Math.sin(angle) * 14);
      ctx.lineTo(Math.cos(angle) * 27, Math.sin(angle) * 27);
      ctx.stroke();
    }
    circle(ctx, -6, -3, 3, "#fff3b0");
    circle(ctx, 7, -3, 3, "#fff3b0");
  }
  ctx.restore();

  roundedRect(ctx, enemy.x - 29, enemy.y - enemy.radius - 26, 58, 8, 4, "rgba(0,0,0,0.55)");
  roundedRect(ctx, enemy.x - 27, enemy.y - enemy.radius - 24, 54 * (enemy.hp / enemy.maxHp), 4, 2, "#ff6b6b");
  const enemyName = enemy.kind === "hound" ? "GLOOMHOUND" : "THORN MITE";
  const nameWidth = enemyName.length * 7.4 + 14;
  roundedRect(ctx, enemy.x - nameWidth / 2, enemy.y - enemy.radius - 48, nameWidth, 18, 5, "rgba(4,12,16,0.78)");
  ctx.font = "900 11px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = enemy.kind === "hound" ? "#ffb3d9" : "#ffd166";
  ctx.fillText(enemyName, enemy.x, enemy.y - enemy.radius - 35);
}

function drawEffects(ctx, state) {
  for (const particle of state.particles) {
    const alpha = clamp(particle.life / particle.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    if (particle.ring) {
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * (1.6 - alpha), 0, Math.PI * 2);
      ctx.stroke();
    } else {
      circle(ctx, particle.x, particle.y, particle.size, particle.color);
    }
  }
  ctx.globalAlpha = 1;
  ctx.font = "900 24px Arial, sans-serif";
  ctx.textAlign = "center";
  for (const text of state.floatingTexts) {
    ctx.globalAlpha = clamp(text.life / text.maxLife, 0, 1);
    ctx.strokeStyle = "rgba(0,0,0,0.72)";
    ctx.lineWidth = 4;
    ctx.strokeText(text.text, text.x, text.y);
    ctx.fillStyle = text.color;
    ctx.fillText(text.text, text.x, text.y);
  }
  ctx.globalAlpha = 1;
}

function drawBuildGhost(ctx, state) {
  if (!state.buildMode) return;
  const mouse = { x: state.input.mouse.x + state.camera.x, y: state.input.mouse.y + state.camera.y };
  const x = Math.round(mouse.x / 32) * 32;
  const y = Math.round(mouse.y / 32) * 32;
  ctx.save();
  ctx.globalAlpha = 0.62;
  ctx.strokeStyle = "#b8ff9e";
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 34, y - 34, 68, 68);
  circle(ctx, x, y, 10, "#b8ff9e");
  ctx.restore();
}

function drawNightAndWeather(ctx, state) {
  const darkness = clamp(0.58 - state.daylight * 0.5, 0, 0.52);
  if (darkness > 0.02) {
    ctx.fillStyle = `rgba(4, 10, 28, ${darkness})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const glow = (x, y, radius, alpha) => {
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, `rgba(255, 166, 66, ${alpha})`);
      gradient.addColorStop(1, "rgba(255, 166, 66, 0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    };
    if (state.player.torchTime > 0) glow(state.player.x - state.camera.x, state.player.y - state.camera.y, 240, 0.26);
    for (const structure of state.world.structures) {
      if ((structure.kind === "campfire" || structure.kind === "pyre") && structure.fuel > 0) {
        glow(structure.x - state.camera.x, structure.y - state.camera.y, structure.kind === "pyre" ? 340 : 270, 0.34);
      }
    }
    ctx.restore();
  }

  if (state.weather === "rain") {
    ctx.strokeStyle = "rgba(174, 226, 255, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = ((i * 137 + state.elapsed * 420) % (VIEW.width + 80)) - 40;
      const y = ((i * 83 + state.elapsed * 620) % (VIEW.height + 60)) - 30;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 9, y + 24);
    }
    ctx.stroke();
  }

  const vignette = ctx.createRadialGradient(640, 360, 260, 640, 360, 760);
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.18)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

export function drawGame(ctx, state) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  const shakeX = state.shake ? (Math.random() - 0.5) * state.shake : 0;
  const shakeY = state.shake ? (Math.random() - 0.5) * state.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawGround(ctx, state);
  ctx.save();
  ctx.translate(-state.camera.x, -state.camera.y);
  for (const structure of state.world.structures) drawStructure(ctx, state, structure);
  for (const node of state.world.resources) drawResource(ctx, state, node);
  for (const pickup of state.world.pickups) drawPickup(ctx, state, pickup);
  drawBuildGhost(ctx, state);
  for (const enemy of state.enemies) drawEnemy(ctx, state, enemy);
  drawPlayer(ctx, state);
  for (const structure of state.world.structures) drawStructureLabel(ctx, state, structure);
  drawEffects(ctx, state);
  ctx.restore();
  drawNightAndWeather(ctx, state);
  ctx.restore();
  drawHud(ctx, state);
}

export function drawEndScreen(ctx, state) {
  ctx.fillStyle = "rgba(3, 8, 14, 0.72)";
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = "center";
  ctx.fillStyle = state.mode === "won" ? "#b8ff9e" : "#ffb3b3";
  ctx.font = "900 58px Arial, sans-serif";
  ctx.fillText(state.mode === "won" ? "SIGNAL SEEN" : "THE HOLLOW CLAIMS MIRA", 640, 300);
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 24px Arial, sans-serif";
  ctx.fillText(`Days survived ${state.day} · Gathered ${state.stats.gathered} · Crafted ${state.stats.crafted} · Beasts driven off ${state.stats.defeated}`, 640, 352);
  ctx.font = "700 20px Arial, sans-serif";
  ctx.fillText("Press Enter to play again", 640, 402);
}
