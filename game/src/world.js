import { RESOURCE_TYPES, WORLD } from "./config.js";
import { clamp, distance, makeRng } from "./random.js";

export const CAMP = { x: 1200, y: 820 };

export function createWorld(seed = 7) {
  const rng = makeRng(seed);
  const resources = [];
  const decorations = [];
  let id = 1;

  const addResource = (type, x, y) => {
    const spec = RESOURCE_TYPES[type];
    resources.push({
      id: id++,
      type,
      x,
      y,
      hp: spec.hp,
      maxHp: spec.hp,
      radius: spec.radius,
      respawn: 0,
      wobble: rng.range(0, Math.PI * 2),
    });
  };

  // Hand-placed teaching nodes near camp: the first campfire is reachable in under a minute.
  addResource("pine", CAMP.x - 190, CAMP.y - 130);
  addResource("pine", CAMP.x + 210, CAMP.y - 150);
  addResource("pine", CAMP.x - 260, CAMP.y + 120);
  addResource("basalt", CAMP.x + 180, CAMP.y + 150);
  addResource("basalt", CAMP.x - 120, CAMP.y + 230);
  addResource("reed", CAMP.x + 300, CAMP.y + 40);
  addResource("berry", CAMP.x - 330, CAMP.y - 40);
  addResource("berry", CAMP.x + 80, CAMP.y - 270);

  const scatter = (type, count, minCampDistance) => {
    for (let i = 0; i < count; i++) {
      let x = 0;
      let y = 0;
      for (let tries = 0; tries < 30; tries++) {
        x = rng.range(90, WORLD.width - 90);
        y = rng.range(90, WORLD.height - 90);
        if (distance({ x, y }, CAMP) > minCampDistance) break;
      }
      addResource(type, x, y);
    }
  };

  scatter("pine", 34, 260);
  scatter("basalt", 24, 300);
  scatter("reed", 22, 240);
  scatter("berry", 18, 260);
  scatter("glowcap", 12, 520);

  for (let i = 0; i < 430; i++) {
    decorations.push({
      x: rng.range(30, WORLD.width - 30),
      y: rng.range(30, WORLD.height - 30),
      kind: rng.pick(["grass", "grass", "fern", "pebble", "mushroom"]),
      size: rng.range(5, 15),
      tone: rng.next(),
    });
  }

  for (let i = 0; i < 110; i++) {
    const angle = rng.range(0, Math.PI * 2);
    const radius = rng.range(170, 560);
    decorations.push({
      x: clamp(CAMP.x + Math.cos(angle) * radius, 30, WORLD.width - 30),
      y: clamp(CAMP.y + Math.sin(angle) * radius, 30, WORLD.height - 30),
      kind: rng.pick(["grass", "fern", "pebble", "grass", "mushroom"]),
      size: rng.range(6, 16),
      tone: rng.next(),
    });
  }

  return { resources, decorations, structures: [], pickups: [] };
}

export function nearestResource(state, point, maxDistance = 92) {
  let best = null;
  let bestDistance = maxDistance;
  for (const node of state.world.resources) {
    if (node.respawn > 0) continue;
    const d = distance(point, node);
    if (d < bestDistance) {
      best = node;
      bestDistance = d;
    }
  }
  return best;
}

export function nearestStructure(state, point, maxDistance = 96) {
  let best = null;
  let bestDistance = maxDistance;
  for (const structure of state.world.structures) {
    const d = distance(point, structure);
    if (d < bestDistance) {
      best = structure;
      bestDistance = d;
    }
  }
  return best;
}

export function collidesWithWorld(state, entity, next) {
  const r = entity.radius;
  if (next.x < r + 24 || next.y < r + 24 || next.x > WORLD.width - r - 24 || next.y > WORLD.height - r - 24) return true;
  for (const node of state.world.resources) {
    if (node.respawn > 0) continue;
    const block = node.type === "pine" ? 20 : node.type === "basalt" ? 24 : 8;
    if (distance(next, node) < r + block) return true;
  }
  for (const structure of state.world.structures) {
    if (structure.hp <= 0) continue;
    const block = structure.kind === "wall" ? 30 : structure.kind === "pyre" ? 28 : 18;
    if (distance(next, structure) < r + block) return true;
  }
  return false;
}

export function moveEntity(state, entity, dx, dy) {
  const nextX = { x: entity.x + dx, y: entity.y };
  if (!collidesWithWorld(state, entity, nextX)) entity.x = nextX.x;
  const nextY = { x: entity.x, y: entity.y + dy };
  if (!collidesWithWorld(state, entity, nextY)) entity.y = nextY.y;
  entity.x = clamp(entity.x, 30, WORLD.width - 30);
  entity.y = clamp(entity.y, 30, WORLD.height - 30);
}

export function updateWorldTimers(state, dt) {
  for (const node of state.world.resources) {
    if (node.respawn > 0) {
      node.respawn -= dt;
      if (node.respawn <= 0) node.hp = node.maxHp;
    }
  }
  state.world.structures = state.world.structures.filter((structure) => structure.hp > 0);
}
