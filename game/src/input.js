import { VIEW } from "./config.js";

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    moveX: 0,
    moveY: 0,
    sprint: false,
    mouse: { x: VIEW.width / 2, y: VIEW.height / 2, down: false },
    clicked: false,
    interact: false,
    eat: false,
    bandage: false,
    feedFire: false,
    restart: false,
    craftIndex: -1,
    buildToggle: false,
    dash: false,
  };

  const setMouse = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
  };

  canvas.addEventListener("mousemove", setMouse);
  canvas.addEventListener("mousedown", (event) => {
    setMouse(event);
    input.mouse.down = true;
    input.clicked = true;
  });
  window.addEventListener("mouseup", () => {
    input.mouse.down = false;
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    input.keys.add(key);
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (key === "e") input.interact = true;
    if (key === "q") input.eat = true;
    if (key === "f") input.bandage = true;
    if (key === "r") input.feedFire = true;
    if (key === " ") input.dash = true;
    if (key === "b") input.buildToggle = true;
    if (key === "enter") input.restart = true;
    if (/^[1-7]$/.test(key)) input.craftIndex = Number(key) - 1;
  });
  window.addEventListener("keyup", (event) => input.keys.delete(event.key.toLowerCase()));

  input.update = () => {
    const left = input.keys.has("a") || input.keys.has("arrowleft");
    const right = input.keys.has("d") || input.keys.has("arrowright");
    const up = input.keys.has("w") || input.keys.has("arrowup");
    const down = input.keys.has("s") || input.keys.has("arrowdown");
    input.moveX = Number(right) - Number(left);
    input.moveY = Number(down) - Number(up);
    input.sprint = input.keys.has("shift");
  };

  input.consumeFrame = () => {
    input.clicked = false;
    input.interact = false;
    input.eat = false;
    input.bandage = false;
    input.feedFire = false;
    input.restart = false;
    input.craftIndex = -1;
    input.buildToggle = false;
    input.dash = false;
  };

  return input;
}
