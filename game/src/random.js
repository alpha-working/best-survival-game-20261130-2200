export function makeRng(seed = 1) {
  let state = seed >>> 0 || 1;
  return {
    next() {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    },
    range(min, max) {
      return min + this.next() * (max - min);
    },
    int(min, max) {
      return Math.floor(this.range(min, max + 1));
    },
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}

export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const angleTo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

export function smoothDaylight(clock) {
  if (clock < 0.2) return 0.08;
  if (clock < 0.3) return lerp(0.08, 1, (clock - 0.2) / 0.1);
  if (clock < 0.62) return 1;
  if (clock < 0.76) return lerp(1, 0.08, (clock - 0.62) / 0.14);
  return 0.08;
}
