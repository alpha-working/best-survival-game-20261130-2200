import { RESOURCE_TYPES, WORLD } from "./config.js";
import { angleTo, clamp, distance } from "./random.js";
import { addItem, damagePlayer, lightAt } from "./survival.js";
import { moveEntity, nearestResource } from "./world.js";

export function createPlayer() {
  return {
    x: 1200,
    y: 820,
    radius: 19,
    health: 100,
    hunger: 82,
    stamina: 100,
    warmth: 100,
    facing: -0.4,
    hasAxe: false,
    torchTime: 0,
    invulnerable: 0,
    hurtFlash: 0,
    swing: 0,
    dashCooldown: 0,
    walkCycle: 0,
  };
}

export function spawnEnemy(state, kind, x, y) {
  const hound = kind === "hound";
  const enemy = {
    id: state.nextEnemyId++,
    kind,
    x: clamp(x, 60, WORLD.width - 60),
    y: clamp(y, 60, WORLD.height - 60),
    radius: hound ? 24 : 17,
    hp: hound ? 7 : 3,
    maxHp: hound ? 7 : 3,
    speed: hound ? 128 : 76,
    damage: hound ? 12 : 6,
    attackCooldown: 0,
    hitFlash: 0,
    recoil: 0,
    lunge: 0,
    wanderAngle: state.rng.range(0, Math.PI * 2),
    wanderTime: state.rng.range(1, 3),
  };
  state.enemies.push(enemy);
  return enemy;
}

export function updatePlayer(state, dt) {
  const player = state.player;
  const input = state.input;
  const length = Math.hypot(input.moveX, input.moveY) || 1;
  const sprinting = input.sprint && player.stamina > 1;
  let speed = sprinting ? 285 : 198;

  if (input.dash && player.dashCooldown <= 0 && player.stamina >= 18) {
    speed = 620;
    player.stamina -= 18;
    player.dashCooldown = 0.9;
    state.particles.push({ x: player.x, y: player.y, vx: 0, vy: 0, life: 0.28, maxLife: 0.28, color: "#9be7ff", size: 28, ring: true });
  }
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.swing = Math.max(0, player.swing - dt * 5);

  if (input.moveX || input.moveY) {
    moveEntity(state, player, (input.moveX / length) * speed * dt, (input.moveY / length) * speed * dt);
    player.walkCycle += dt * (sprinting ? 13 : 9);
  }

  const mouseWorld = screenToWorld(state, input.mouse.x, input.mouse.y);
  player.facing = angleTo(player, mouseWorld);
}

export function screenToWorld(state, x, y) {
  return { x: x + state.camera.x, y: y + state.camera.y };
}

export function updateCamera(state, dt) {
  const player = state.player;
  const lookX = (state.input.mouse.x - 640) * 0.13;
  const lookY = (state.input.mouse.y - 360) * 0.1;
  const threat = nearestEnemy(state, player, 460);
  const threatBiasX = threat ? (threat.x - player.x) * 0.12 : 0;
  const threatBiasY = threat ? (threat.y - player.y) * 0.12 : 0;
  const targetX = clamp(player.x + lookX + threatBiasX - 640, 0, WORLD.width - 1280);
  const targetY = clamp(player.y + lookY + threatBiasY - 360, 0, WORLD.height - 720);
  const blend = 1 - Math.pow(0.001, dt);
  state.camera.x += (targetX - state.camera.x) * blend;
  state.camera.y += (targetY - state.camera.y) * blend;
  state.shake = Math.max(0, state.shake - dt * 18);
}

export function nearestEnemy(state, point, maxDistance = 96) {
  let best = null;
  let bestDistance = maxDistance;
  for (const enemy of state.enemies) {
    const d = distance(point, enemy);
    if (d < bestDistance) {
      best = enemy;
      bestDistance = d;
    }
  }
  return best;
}

export function interact(state) {
  const player = state.player;
  player.swing = 1;

  const enemy = nearestEnemy(state, player, player.hasAxe ? 104 : 88);
  if (enemy) {
    enemy.hp -= player.hasAxe ? 2 : 1;
    enemy.hitFlash = 0.22;
    enemy.recoil = 0.22;
    const angle = angleTo(player, enemy);
    const impactX = enemy.x - Math.cos(angle) * enemy.radius * 0.55;
    const impactY = enemy.y - Math.sin(angle) * enemy.radius * 0.55;
    spawnImpactBurst(state, impactX, impactY, "#ffd166");
    enemy.x += Math.cos(angle) * 26;
    enemy.y += Math.sin(angle) * 26;
    state.hitStop = Math.max(state.hitStop || 0, 0.045);
    state.shake = Math.max(state.shake, 3.5);
    addFloatingText(state, enemy.x, enemy.y - 44, player.hasAxe ? "-2" : "-1", "#fff3b0");
    state.audio.play("hit");
    if (enemy.hp <= 0) defeatEnemy(state, enemy);
    return enemy.kind === "hound" ? "Struck a Gloomhound" : "Struck a Thorn Mite";
  }

  const node = nearestResource(state, player, 104);
  if (node) {
    const spec = RESOURCE_TYPES[node.type];
    node.hp -= player.hasAxe ? 2 : 1;
    node.wobble += 1.8;
    addItem(state, spec.item, spec.yield);
    addFloatingText(state, node.x, node.y - 48, `+1 ${spec.item.toUpperCase()}`, "#b8ff9e");
    spawnBurst(state, node.x, node.y, "#d7ff8a", 11);
    state.audio.play("gather");
    if (node.hp <= 0) node.respawn = node.type === "berry" ? 42 : 55;
    if (state.objectiveStage === 0 && (state.inventory.wood || 0) >= 3 && (state.inventory.stone || 0) >= 2) {
      state.objectiveStage = 1;
    }
    if (state.objectiveStage === 3 && (state.inventory.resin || 0) >= 2) state.objectiveStage = 4;
    return `Gathered ${spec.label}`;
  }

  return "Nothing in reach";
}

export function defeatEnemy(state, enemy) {
  state.enemies = state.enemies.filter((candidate) => candidate !== enemy);
  state.stats.defeated += 1;
  spawnImpactBurst(state, enemy.x, enemy.y, enemy.kind === "hound" ? "#b388ff" : "#ffb703");
  if (enemy.kind === "hound" || state.rng.next() < 0.45) {
    state.world.pickups.push({ x: enemy.x, y: enemy.y, item: enemy.kind === "hound" ? "berry" : "fiber", bob: 0 });
  }
  addFloatingText(state, enemy.x, enemy.y - 42, "DRIVEN OFF", "#ffffff");
}

export function updateEnemies(state, dt) {
  const player = state.player;
  for (const enemy of [...state.enemies]) {
    enemy.attackCooldown = Math.max(0, enemy.attackCooldown - dt);
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    enemy.recoil = Math.max(0, (enemy.recoil || 0) - dt);
    enemy.lunge = Math.max(0, (enemy.lunge || 0) - dt);
    const playerDistance = distance(enemy, player);
    const light = lightAt(state, enemy);
    let target = null;
    let speed = enemy.speed;

    if (enemy.kind === "hound") {
      if (light > 0.62 && playerDistance > 92) {
        target = { x: enemy.x + (enemy.x - player.x), y: enemy.y + (enemy.y - player.y) };
        speed *= 0.72;
      } else if (playerDistance < 620) {
        target = player;
        speed *= state.daylight < 0.25 ? 1.12 : 0.82;
      }
    } else if (playerDistance < 260) {
      target = player;
    }

    const blockingWall = state.world.structures.find(
      (structure) => structure.kind === "wall" && distance(enemy, structure) < 74 && distance(structure, player) < playerDistance,
    );
    if (blockingWall) target = blockingWall;

    if (!target) {
      enemy.wanderTime -= dt;
      if (enemy.wanderTime <= 0) {
        enemy.wanderAngle = state.rng.range(0, Math.PI * 2);
        enemy.wanderTime = state.rng.range(1.5, 3.5);
      }
      target = { x: enemy.x + Math.cos(enemy.wanderAngle) * 80, y: enemy.y + Math.sin(enemy.wanderAngle) * 80 };
      speed *= 0.35;
    }

    const angle = angleTo(enemy, target);
    const targetDistance = distance(enemy, target);
    const attackRange = blockingWall ? enemy.radius + 40 : enemy.radius + 24;
    if (targetDistance > attackRange) {
      moveEntity(state, enemy, Math.cos(angle) * speed * dt, Math.sin(angle) * speed * dt);
    } else if (enemy.attackCooldown <= 0) {
      enemy.lunge = 0.22;
      if (blockingWall) {
        blockingWall.hp -= enemy.damage;
        blockingWall.hp = Math.max(0, blockingWall.hp);
        addFloatingText(state, blockingWall.x, blockingWall.y - 42, "WALL HIT", "#ffb3b3");
      } else if (target === player) {
        damagePlayer(state, enemy.damage, enemy.kind === "hound" ? "Gloomhound" : "Thorn Mite");
        state.audio.play("hurt");
      }
      enemy.attackCooldown = enemy.kind === "hound" ? 0.85 : 1.05;
    }
  }
}

export function updatePickups(state, dt) {
  for (const pickup of [...state.world.pickups]) {
    pickup.bob += dt * 4;
    if (distance(pickup, state.player) < 42) {
      addItem(state, pickup.item, 1);
      addFloatingText(state, pickup.x, pickup.y - 26, `+1 ${pickup.item.toUpperCase()}`, "#b8ff9e");
      state.world.pickups = state.world.pickups.filter((candidate) => candidate !== pickup);
      state.audio.play("gather");
    }
  }
}

export function addFloatingText(state, x, y, text, color = "#ffffff") {
  state.floatingTexts.push({ x, y, text, color, life: 1.15, maxLife: 1.15 });
}

export function spawnBurst(state, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = state.rng.range(0, Math.PI * 2);
    const speed = state.rng.range(30, 130);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 25,
      life: state.rng.range(0.3, 0.75),
      maxLife: 0.75,
      color,
      size: state.rng.range(3, 7),
    });
  }
}

export function spawnImpactBurst(state, x, y, color) {
  state.particles.push({ x, y, vx: 0, vy: 0, life: 0.32, maxLife: 0.32, color, size: 34, ring: true });
  for (let i = 0; i < 16; i++) {
    const angle = state.rng.range(0, Math.PI * 2);
    const speed = state.rng.range(70, 220);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 35,
      life: state.rng.range(0.3, 0.7),
      maxLife: 0.7,
      color,
      size: state.rng.range(5, 10),
    });
  }
}

export function updateEffects(state, dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 90 * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
  for (const text of state.floatingTexts) {
    text.y -= dt * 34;
    text.life -= dt;
  }
  state.floatingTexts = state.floatingTexts.filter((text) => text.life > 0);
}
