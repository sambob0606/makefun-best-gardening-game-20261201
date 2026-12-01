let audioContext = null;

function ensureContext() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
  }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function tone(frequency, start, duration, type, gainValue) {
  const context = ensureContext();
  if (!context) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, context.currentTime + start);
  gain.gain.setValueAtTime(0.0001, context.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(gainValue, context.currentTime + start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(context.currentTime + start);
  oscillator.stop(context.currentTime + start + duration + 0.03);
}

export function playGardenSound(kind) {
  if (kind === "plant") {
    tone(330, 0, 0.12, "triangle", 0.05);
    tone(494, 0.07, 0.12, "triangle", 0.04);
  } else if (kind === "water") {
    tone(740, 0, 0.09, "sine", 0.035);
    tone(587, 0.06, 0.1, "sine", 0.03);
    tone(880, 0.12, 0.08, "sine", 0.025);
  } else if (kind === "harvest") {
    tone(523, 0, 0.11, "triangle", 0.05);
    tone(659, 0.08, 0.11, "triangle", 0.05);
    tone(784, 0.16, 0.16, "triangle", 0.045);
  } else if (kind === "day") {
    tone(392, 0, 0.18, "sine", 0.04);
    tone(523, 0.12, 0.22, "sine", 0.035);
  } else if (kind === "coin") {
    tone(988, 0, 0.08, "square", 0.025);
    tone(1319, 0.06, 0.12, "square", 0.02);
  }
}
