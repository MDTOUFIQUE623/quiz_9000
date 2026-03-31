/**
 * PokeSound Engine — GameBoy Gen 1/2 Chiptune Sounds
 * Uses Web Audio API with square & triangle oscillators
 * Mimics the original DMG-01 GameBoy APU sound chip
 */

let ctx = null;
let masterGain = null;
let _muted = false;

function getCtx() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(_muted ? 0 : 0.18, ctx.currentTime);
    masterGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return { ctx, masterGain };
}

export function setMuted(muted) {
  _muted = muted;
  if (masterGain) {
    masterGain.gain.setValueAtTime(muted ? 0 : 0.18, ctx.currentTime);
  }
}

export function isMuted() {
  return _muted;
}

// ── Core tone builder ─────────────────────────────────────────────────────────
function playTone({ freq = 440, type = 'square', duration = 0.1, volume = 0.3, delay = 0, detune = 0 }) {
  const { ctx: c, masterGain: mg } = getCtx();
  if (_muted) return;

  const osc = c.createOscillator();
  const gain = c.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime + delay);
  osc.detune.setValueAtTime(detune, c.currentTime + delay);

  const startTime = c.currentTime + delay;
  const endTime = startTime + duration;

  // Attack + decay envelope (GameBoy style: punchy, fast)
  gain.gain.setValueAtTime(0, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.005); // 5ms attack
  gain.gain.linearRampToValueAtTime(volume * 0.7, startTime + duration * 0.3);
  gain.gain.exponentialRampToValueAtTime(0.001, endTime);

  osc.connect(gain);
  gain.connect(mg);
  osc.start(startTime);
  osc.stop(endTime + 0.01);
}

// ── Individual sounds ─────────────────────────────────────────────────────────

/** Short menu navigation blip — D5 square wave */
export function playMenuClick() {
  playTone({ freq: 587.3, type: 'square', duration: 0.06, volume: 0.25 });
}

/** Hover tick — tiny high blip */
export function playHover() {
  playTone({ freq: 880, type: 'square', duration: 0.03, volume: 0.08 });
}

/** Selecting answer — two-note confirm */
export function playSelect() {
  playTone({ freq: 523.25, type: 'square', duration: 0.07, volume: 0.28, delay: 0 });
  playTone({ freq: 783.99, type: 'square', duration: 0.09, volume: 0.28, delay: 0.07 });
}

/** Correct answer — 3-note ascending fanfare (C-E-G) */
export function playCorrect() {
  playTone({ freq: 523.25, type: 'square', duration: 0.1,  volume: 0.35, delay: 0 });
  playTone({ freq: 659.25, type: 'square', duration: 0.1,  volume: 0.35, delay: 0.1 });
  playTone({ freq: 783.99, type: 'square', duration: 0.18, volume: 0.4,  delay: 0.2 });
}

/** Wrong answer — descending buzz (E-C, low pitch) */
export function playWrong() {
  playTone({ freq: 330, type: 'square', duration: 0.08, volume: 0.35, delay: 0 });
  playTone({ freq: 220, type: 'square', duration: 0.15, volume: 0.35, delay: 0.08 });
  // Add noise-like detune for the classic "bonk"
  playTone({ freq: 110, type: 'square', duration: 0.12, volume: 0.2, delay: 0.1, detune: 50 });
}

/** Round start jingle — "A new encounter!" (4 notes) */
export function playRoundStart() {
  // Mimics the Pokémon wild encounter opening notes
  const notes = [
    { freq: 392,    delay: 0,    dur: 0.09 },
    { freq: 523.25, delay: 0.1,  dur: 0.09 },
    { freq: 659.25, delay: 0.2,  dur: 0.09 },
    { freq: 783.99, delay: 0.3,  dur: 0.18 },
  ];
  notes.forEach(({ freq, delay, dur }) =>
    playTone({ freq, type: 'square', duration: dur, volume: 0.32, delay })
  );
}

/** Tab switch sound */
export function playTab() {
  playTone({ freq: 440, type: 'square', duration: 0.05, volume: 0.2, delay: 0 });
  playTone({ freq: 550, type: 'square', duration: 0.05, volume: 0.2, delay: 0.05 });
}

/** Victory melody — full fanfare (Pokémon battle win style) */
export function playVictory() {
  // Classic ascending victory fanfare
  const melody = [
    { freq: 523.25, delay: 0,    dur: 0.1  },
    { freq: 659.25, delay: 0.11, dur: 0.1  },
    { freq: 783.99, delay: 0.22, dur: 0.1  },
    { freq: 1046.5, delay: 0.33, dur: 0.15 },
    { freq: 783.99, delay: 0.49, dur: 0.08 },
    { freq: 1046.5, delay: 0.58, dur: 0.3  },
  ];
  melody.forEach(({ freq, delay, dur }) =>
    playTone({ freq, type: 'square', duration: dur, volume: 0.38, delay })
  );
  // Harmony layer (triangle — gives it warmth like GameBoy channel 2)
  const harmony = [
    { freq: 392,   delay: 0,    dur: 0.1  },
    { freq: 523.25,delay: 0.22, dur: 0.1  },
    { freq: 659.25,delay: 0.49, dur: 0.35 },
  ];
  harmony.forEach(({ freq, delay, dur }) =>
    playTone({ freq, type: 'triangle', duration: dur, volume: 0.18, delay })
  );
}

/** Pokéball throw / upload start */
export function playPokeballThrow() {
  // Whoosh down then bounce
  playTone({ freq: 600, type: 'square', duration: 0.06, volume: 0.3, delay: 0 });
  playTone({ freq: 300, type: 'square', duration: 0.08, volume: 0.3, delay: 0.06 });
  playTone({ freq: 200, type: 'square', duration: 0.1,  volume: 0.25, delay: 0.14 });
}

/** Text scroll blip — for typewriter effect */
export function playTextBlip() {
  playTone({ freq: 1400, type: 'square', duration: 0.018, volume: 0.07 });
}

/** Error sound */
export function playError() {
  playTone({ freq: 200, type: 'square', duration: 0.15, volume: 0.3, delay: 0 });
  playTone({ freq: 150, type: 'square', duration: 0.2,  volume: 0.3, delay: 0.15 });
}
