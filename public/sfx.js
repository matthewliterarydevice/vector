export const SFX_KINDS = Object.freeze([
  "tick",
  "tickUrgent",
  "vs",
  "countdown",
  "countdownGo",
  "question",
  "tiebreaker",
  "suddenDeath",
  "graceStart",
  "answerSubmit",
  "answerCorrect",
  "answerIncorrect",
  "opponentCorrect",
  "opponentIncorrect",
  "warning",
  "timeout",
  "roundTransition",
  "win",
  "streak",
  "loss",
  "draw",
  "laugh",
  "chatSend",
  "chatReceive",
  "queueJoin",
  "queueCancel",
  "rematchRequest",
  "uiClick",
  "copyLink",
  "shopPurchase",
  "shopEquip",
]);

function clampFrequency(freq) {
  return Math.max(20, Number.isFinite(freq) ? freq : 440);
}

function scheduleTone(audioContext, output, {
  type = "sine",
  freq = 440,
  endFreq = null,
  onset = audioContext.currentTime,
  duration = 0.14,
  attack = 0.015,
  peak = 0.1,
}) {
  const safeDuration = Math.max(0.02, duration);
  const safeAttack = Math.min(safeDuration * 0.45, Math.max(0.002, attack));
  const safePeak = Math.max(0.0005, peak);
  const startFreq = clampFrequency(freq);

  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, onset);
  if (endFreq !== null && Number.isFinite(endFreq) && Math.abs(endFreq - startFreq) > 0.5) {
    osc.frequency.exponentialRampToValueAtTime(clampFrequency(endFreq), onset + safeDuration);
  }

  gain.gain.setValueAtTime(0.0001, onset);
  gain.gain.exponentialRampToValueAtTime(safePeak, onset + safeAttack);
  gain.gain.exponentialRampToValueAtTime(0.0001, onset + safeDuration);

  osc.connect(gain);
  gain.connect(output);
  osc.start(onset);
  osc.stop(onset + safeDuration + 0.02);
}

function scheduleNoiseBurst(audioContext, output, {
  onset = audioContext.currentTime,
  duration = 0.25,
  startFreq = 600,
  peakFreq = 2200,
  endFreq = 700,
  q = 0.9,
  attack = 0.04,
  peak = 0.08,
}) {
  const sampleRate = Math.max(8000, Number(audioContext.sampleRate) || 44100);
  const safeDuration = Math.max(0.04, duration);
  const frameCount = Math.max(1, Math.floor(sampleRate * safeDuration));
  const buffer = audioContext.createBuffer(1, frameCount, sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) samples[i] = Math.random() * 2 - 1;

  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();
  source.buffer = buffer;
  filter.type = "bandpass";
  filter.Q.value = q;
  filter.frequency.setValueAtTime(clampFrequency(startFreq), onset);
  filter.frequency.exponentialRampToValueAtTime(clampFrequency(peakFreq), onset + safeDuration * 0.35);
  filter.frequency.exponentialRampToValueAtTime(clampFrequency(endFreq), onset + safeDuration);

  gain.gain.setValueAtTime(0.0001, onset);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0005, peak), onset + Math.min(safeDuration * 0.4, attack));
  gain.gain.exponentialRampToValueAtTime(0.0001, onset + safeDuration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(output);
  source.start(onset);
  source.stop(onset + safeDuration + 0.02);
}

function scheduleSequence(audioContext, output, onsetBase, stepSec, notes) {
  notes.forEach((note, index) => {
    const spec = typeof note === "number" ? { freq: note } : note;
    scheduleTone(audioContext, output, {
      ...spec,
      onset: onsetBase + (spec.delay ?? index * stepSec),
    });
  });
}

export function playSfx(audioContext, kind, outputNode = null, options = {}) {
  if (!audioContext || !kind) return false;
  if (audioContext.state === "suspended") {
    void audioContext.resume?.().catch?.(() => {});
  }

  const now = audioContext.currentTime || 0;
  const output = outputNode || audioContext.destination;

  switch (kind) {
    case "tick":
      scheduleTone(audioContext, output, {
        type: "sine", freq: 1046.5, onset: now, duration: 0.045, attack: 0.003, peak: 0.035,
      });
      return true;

    case "tickUrgent":
      scheduleTone(audioContext, output, {
        type: "triangle", freq: 1318.5, onset: now, duration: 0.055, attack: 0.003, peak: 0.048,
      });
      scheduleTone(audioContext, output, {
        type: "sine", freq: 1975.5, onset: now, duration: 0.045, attack: 0.003, peak: 0.022,
      });
      return true;

    case "vs":
      scheduleNoiseBurst(audioContext, output, {
        onset: now, duration: 0.65, startFreq: 500, peakFreq: 3200, endFreq: 650, q: 0.8, attack: 0.08, peak: 0.12,
      });
      scheduleTone(audioContext, output, {
        type: "sine", freq: 120, endFreq: 48, onset: now, duration: 0.26, attack: 0.015, peak: 0.11,
      });
      return true;

    case "countdown": {
      const stepFreq = { 3: 659.25, 2: 783.99, 1: 987.77 }[options.step] || 880;
      scheduleTone(audioContext, output, {
        type: "triangle", freq: stepFreq, onset: now, duration: 0.13, attack: 0.008, peak: 0.11,
      });
      return true;
    }

    case "countdownGo":
      scheduleSequence(audioContext, output, now, 0.035, [
        { type: "triangle", freq: 523.25, duration: 0.24, peak: 0.1 },
        { type: "triangle", freq: 659.25, duration: 0.24, peak: 0.09 },
        { type: "triangle", freq: 783.99, duration: 0.24, peak: 0.09 },
        { type: "sine", freq: 1046.5, duration: 0.3, peak: 0.11 },
      ]);
      return true;

    case "question":
      scheduleNoiseBurst(audioContext, output, {
        onset: now, duration: 0.09, startFreq: 900, peakFreq: 2600, endFreq: 1400, q: 1.1, attack: 0.01, peak: 0.045,
      });
      scheduleSequence(audioContext, output, now + 0.02, 0.06, [
        { type: "sine", freq: 523.25, duration: 0.14, peak: 0.09 },
        { type: "sine", freq: 659.25, duration: 0.18, peak: 0.1 },
      ]);
      return true;

    case "tiebreaker":
      scheduleSequence(audioContext, output, now, 0.07, [
        { type: "triangle", freq: 587.33, duration: 0.22, peak: 0.11 },
        { type: "sawtooth", freq: 880, duration: 0.22, peak: 0.055 },
        { type: "triangle", freq: 1174.66, duration: 0.32, peak: 0.11 },
      ]);
      return true;

    case "suddenDeath":
      scheduleSequence(audioContext, output, now, 0.09, [
        { type: "sawtooth", freq: 220, duration: 0.08, peak: 0.07 },
        { type: "triangle", freq: 440, duration: 0.09, peak: 0.11 },
        { type: "sawtooth", freq: 220, duration: 0.08, peak: 0.07 },
        { type: "triangle", freq: 440, duration: 0.14, peak: 0.12 },
      ]);
      return true;

    case "graceStart":
      scheduleSequence(audioContext, output, now, 0.08, [
        { type: "triangle", freq: 783.99, duration: 0.08, peak: 0.075 },
        { type: "sine", freq: 987.77, duration: 0.11, peak: 0.075 },
      ]);
      return true;

    case "answerSubmit":
      scheduleTone(audioContext, output, {
        type: "triangle", freq: 620, endFreq: 880, onset: now, duration: 0.065, attack: 0.005, peak: 0.085,
      });
      return true;

    case "answerCorrect":
      scheduleSequence(audioContext, output, now, 0.09, [
        { type: "sine", freq: 740, duration: 0.16, peak: 0.12 },
        { type: "sine", freq: 988, duration: 0.2, peak: 0.12 },
      ]);
      return true;

    case "answerIncorrect":
      scheduleTone(audioContext, output, {
        type: "triangle", freq: 290, endFreq: 220, onset: now, duration: 0.14, attack: 0.01, peak: 0.11,
      });
      scheduleTone(audioContext, output, {
        type: "triangle", freq: 220, endFreq: 155, onset: now + 0.1, duration: 0.18, attack: 0.01, peak: 0.1,
      });
      return true;

    case "opponentCorrect":
      scheduleSequence(audioContext, output, now, 0.09, [
        { type: "sine", freq: 587, duration: 0.15, peak: 0.065 },
        { type: "sine", freq: 784, duration: 0.18, peak: 0.065 },
      ]);
      return true;

    case "opponentIncorrect":
      scheduleSequence(audioContext, output, now, 0.08, [
        { type: "triangle", freq: 260, duration: 0.11, peak: 0.055 },
        { type: "triangle", freq: 196, duration: 0.14, peak: 0.055 },
      ]);
      return true;

    case "warning":
      scheduleSequence(audioContext, output, now, 0.085, [
        { type: "triangle", freq: 880, duration: 0.09, peak: 0.095 },
        { type: "triangle", freq: 659.25, duration: 0.09, peak: 0.085 },
        { type: "triangle", freq: 880, duration: 0.12, peak: 0.1 },
      ]);
      return true;

    case "timeout":
      scheduleTone(audioContext, output, {
        type: "triangle", freq: 440, endFreq: 165, onset: now, duration: 0.36, attack: 0.015, peak: 0.12,
      });
      scheduleTone(audioContext, output, {
        type: "sine", freq: 330, endFreq: 130, onset: now + 0.04, duration: 0.32, attack: 0.015, peak: 0.07,
      });
      return true;

    case "roundTransition":
      scheduleNoiseBurst(audioContext, output, {
        onset: now, duration: 0.18, startFreq: 420, peakFreq: 1900, endFreq: 850, q: 1.0, attack: 0.03, peak: 0.05,
      });
      scheduleSequence(audioContext, output, now + 0.03, 0.075, [
        { type: "sine", freq: 523.25, duration: 0.14, peak: 0.09 },
        { type: "sine", freq: 659.25, duration: 0.14, peak: 0.09 },
        { type: "sine", freq: 783.99, duration: 0.18, peak: 0.1 },
      ]);
      return true;

    case "win":
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, index) => {
        const onset = now + index * 0.11;
        scheduleTone(audioContext, output, {
          type: "triangle", freq, onset, duration: index === 4 ? 0.42 : 0.24, peak: 0.11,
        });
        scheduleTone(audioContext, output, {
          type: "sine", freq: freq * 2, onset, duration: index === 4 ? 0.36 : 0.18, peak: 0.045,
        });
      });
      return true;

    case "streak":
      scheduleSequence(audioContext, output, now, 0.065, [
        { type: "triangle", freq: 1046.5, duration: 0.18, peak: 0.085 },
        { type: "triangle", freq: 1174.66, duration: 0.18, peak: 0.085 },
        { type: "triangle", freq: 1318.51, duration: 0.18, peak: 0.09 },
        { type: "triangle", freq: 1567.98, duration: 0.22, peak: 0.095 },
        { type: "sine", freq: 2093.0, duration: 0.3, peak: 0.08 },
      ]);
      return true;

    case "loss":
      scheduleSequence(audioContext, output, now, 0.13, [
        { type: "triangle", freq: 392.0, duration: 0.22, peak: 0.1 },
        { type: "triangle", freq: 349.23, duration: 0.22, peak: 0.095 },
        { type: "triangle", freq: 311.13, duration: 0.22, peak: 0.09 },
        { type: "sine", freq: 261.63, duration: 0.32, peak: 0.09 },
      ]);
      return true;

    case "draw":
      scheduleSequence(audioContext, output, now, 0.1, [
        { type: "sine", freq: 440, duration: 0.16, peak: 0.09 },
        { type: "sine", freq: 523.25, duration: 0.16, peak: 0.09 },
        { type: "sine", freq: 493.88, duration: 0.16, peak: 0.085 },
        { type: "sine", freq: 523.25, duration: 0.24, peak: 0.095 },
      ]);
      return true;

    case "laugh":
      scheduleSequence(audioContext, output, now, 0.085, [
        { type: "triangle", freq: 520, endFreq: 680, duration: 0.08, peak: 0.08 },
        { type: "triangle", freq: 560, endFreq: 740, duration: 0.08, peak: 0.085 },
        { type: "triangle", freq: 620, endFreq: 820, duration: 0.1, peak: 0.09 },
      ]);
      return true;

    case "chatSend":
      scheduleTone(audioContext, output, {
        type: "sine", freq: 540, endFreq: 760, onset: now, duration: 0.055, attack: 0.005, peak: 0.05,
      });
      return true;

    case "chatReceive":
      scheduleSequence(audioContext, output, now, 0.055, [
        { type: "sine", freq: 480, duration: 0.065, attack: 0.006, peak: 0.055 },
        { type: "sine", freq: 640, duration: 0.085, attack: 0.006, peak: 0.055 },
      ]);
      return true;

    case "queueJoin":
      scheduleSequence(audioContext, output, now, 0.07, [
        { type: "sine", freq: 523.25, duration: 0.11, peak: 0.075 },
        { type: "sine", freq: 783.99, duration: 0.16, peak: 0.08 },
      ]);
      return true;

    case "queueCancel":
      scheduleSequence(audioContext, output, now, 0.06, [
        { type: "sine", freq: 587.33, duration: 0.08, peak: 0.07 },
        { type: "sine", freq: 440, duration: 0.11, peak: 0.065 },
      ]);
      return true;

    case "rematchRequest":
      scheduleSequence(audioContext, output, now, 0.075, [
        { type: "triangle", freq: 659.25, duration: 0.11, peak: 0.08 },
        { type: "triangle", freq: 880, duration: 0.12, peak: 0.085 },
        { type: "sine", freq: 1046.5, duration: 0.18, peak: 0.085 },
      ]);
      return true;

    case "uiClick":
      scheduleTone(audioContext, output, {
        type: "sine", freq: 680, endFreq: 420, onset: now, duration: 0.028, attack: 0.003, peak: 0.03,
      });
      return true;

    case "copyLink":
      scheduleSequence(audioContext, output, now, 0.055, [
        { type: "sine", freq: 1046.5, duration: 0.075, attack: 0.005, peak: 0.055 },
        { type: "sine", freq: 1567.98, duration: 0.11, attack: 0.005, peak: 0.055 },
      ]);
      return true;

    case "shopPurchase":
      [783.99, 987.77, 1174.66, 1567.98, 2093.0].forEach((freq, index) => {
        const onset = now + index * 0.055;
        scheduleTone(audioContext, output, {
          type: "triangle", freq, onset, duration: 0.24, peak: 0.095,
        });
        scheduleTone(audioContext, output, {
          type: "sine", freq: freq * 1.5, onset, duration: 0.18, peak: 0.035,
        });
      });
      return true;

    case "shopEquip":
      scheduleSequence(audioContext, output, now, 0.055, [
        { type: "triangle", freq: 659.25, duration: 0.09, attack: 0.005, peak: 0.075 },
        { type: "sine", freq: 1318.51, duration: 0.14, attack: 0.005, peak: 0.08 },
      ]);
      return true;

    default:
      return false;
  }
}
