export function createAudio() {
  let context = null;
  const notes = {
    gather: [420, 0.07, "triangle"],
    craft: [660, 0.12, "sine"],
    build: [240, 0.16, "square"],
    hit: [140, 0.1, "sawtooth"],
    hurt: [110, 0.18, "sawtooth"],
    eat: [520, 0.09, "sine"],
    dawn: [880, 0.22, "sine"],
  };

  return {
    unlock() {
      if (!context && window.AudioContext) context = new window.AudioContext();
      if (context?.state === "suspended") context.resume();
    },
    play(name) {
      if (!context) return;
      const [frequency, duration, type] = notes[name] || notes.gather;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.055, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + duration);
    },
  };
}
