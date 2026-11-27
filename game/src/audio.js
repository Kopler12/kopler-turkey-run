// All sound is synthesized with the Web Audio API: short oscillator blips and a little
// filtered noise, so the game needs no audio files and no network request. Every effect
// is guarded: with no AudioContext (or before the first user gesture) the game is silent
// instead of crashing.
export function createSound() {
  let context = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
      const length = Math.floor(context.sampleRate * 0.25);
      noiseBuffer = context.createBuffer(1, length, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    } catch {
      context = null;
    }
    return context;
  }

  function tone({ frequency, endFrequency, duration, type, volume, delay = 0 }) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null) return;
    try {
      const start = ctx.currentTime + delay;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      if (endFrequency !== undefined) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.05);
    } catch {
      // Sound is garnish: a failure here must never stop the game.
    }
  }

  function noise({ duration, volume, frequency, delay = 0 }) {
    if (muted) return;
    const ctx = ensure();
    if (ctx === null || noiseBuffer === null) return;
    try {
      const start = ctx.currentTime + delay;
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = frequency;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start(start);
      source.stop(start + duration + 0.05);
    } catch {
      // Sound is garnish: a failure here must never stop the game.
    }
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    /** Called on the first user gesture so later sounds are allowed to play. */
    unlock() {
      const ctx = ensure();
      if (ctx !== null && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    jump() {
      tone({ frequency: 320, endFrequency: 660, duration: 0.14, type: 'sine', volume: 0.22 });
    },
    doubleJump() {
      tone({ frequency: 420, endFrequency: 880, duration: 0.14, type: 'sine', volume: 0.2 });
    },
    corn() {
      tone({ frequency: 880, duration: 0.08, type: 'triangle', volume: 0.2 });
      tone({ frequency: 1320, duration: 0.1, type: 'triangle', volume: 0.18, delay: 0.07 });
    },
    pie() {
      tone({ frequency: 660, duration: 0.09, type: 'triangle', volume: 0.2 });
      tone({ frequency: 880, duration: 0.09, type: 'triangle', volume: 0.2, delay: 0.08 });
      tone({ frequency: 1100, duration: 0.14, type: 'triangle', volume: 0.2, delay: 0.16 });
    },
    feather() {
      tone({ frequency: 990, duration: 0.1, type: 'sine', volume: 0.22 });
      tone({ frequency: 1480, duration: 0.16, type: 'sine', volume: 0.2, delay: 0.09 });
    },
    hit() {
      noise({ duration: 0.22, volume: 0.4, frequency: 700 });
      tone({ frequency: 180, endFrequency: 60, duration: 0.25, type: 'sawtooth', volume: 0.25 });
    },
    gobble() {
      // Three descending clucks: the turkey announcing itself.
      tone({ frequency: 300, endFrequency: 210, duration: 0.09, type: 'square', volume: 0.12 });
      tone({ frequency: 280, endFrequency: 190, duration: 0.09, type: 'square', volume: 0.12, delay: 0.1 });
      tone({ frequency: 260, endFrequency: 170, duration: 0.12, type: 'square', volume: 0.12, delay: 0.2 });
    },
    escape() {
      [523, 659, 784, 1047].forEach((frequency, index) => {
        tone({ frequency, duration: 0.22, type: 'triangle', volume: 0.22, delay: index * 0.13 });
      });
    },
    caught() {
      [392, 370, 349, 311].forEach((frequency, index) => {
        tone({ frequency, duration: 0.3, type: 'sawtooth', volume: 0.14, delay: index * 0.18 });
      });
    },
  };
}
