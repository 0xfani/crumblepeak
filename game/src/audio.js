// All sound is synthesised at runtime with WebAudio: no files, no network. A dig is a soft low thud,
// a place a short wooden click, the crumble a dry tick, a peakstone a rising chime that climbs with
// each stone, and a falling chunk a heavy two-part thud under a rubble wash. The context is created
// on the first key or click, as browsers require.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  const MASTER_GAIN = 0.33;

  function unlock() {
    if (muted) return null;
    try {
      if (ctx === null) {
        const Ctor = window.AudioContext ?? window.webkitAudioContext;
        if (!Ctor) return null;
        ctx = new Ctor();
        master = ctx.createGain();
        master.gain.value = MASTER_GAIN;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }

  /** A percussive envelope: near-silent, up over `attack`, then exponential decay to nothing. */
  function env(gainNode, t0, gain, dur, attack) {
    const g = gainNode.gain;
    g.setValueAtTime(0.0001, t0);
    g.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
    g.exponentialRampToValueAtTime(0.0001, t0 + dur);
  }

  function tone({ freq, to = freq, type = 'sine', dur = 0.18, gain = 0.2, delay = 0, attack = 0.008 }) {
    const audio = unlock();
    if (!audio) return;
    const t0 = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
    env(amp, t0, gain, dur, attack);
    osc.connect(amp).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise({ dur = 0.2, gain = 0.2, freq = 900, q = 1, type = 'bandpass', delay = 0, sweep = 0 }) {
    const audio = unlock();
    if (!audio) return;
    const t0 = audio.currentTime + delay;
    const frames = Math.max(1, Math.floor(audio.sampleRate * dur));
    const buffer = audio.createBuffer(1, frames, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;
    const src = audio.createBufferSource();
    src.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t0);
    if (sweep !== 0) filter.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t0 + dur);
    filter.Q.value = q;
    const amp = audio.createGain();
    env(amp, t0, gain, dur, 0.006);
    src.connect(filter).connect(amp).connect(master);
    src.start(t0);
  }

  return {
    unlock,
    dig() {
      tone({ freq: 150, to: 54, type: 'triangle', dur: 0.16, gain: 0.24 });
      noise({ dur: 0.1, gain: 0.07, freq: 420, q: 0.8 });
    },
    place() {
      tone({ freq: 330, to: 190, type: 'square', dur: 0.07, gain: 0.07 });
      noise({ dur: 0.06, gain: 0.05, freq: 1600, q: 1.4 });
    },
    crack() {
      noise({ dur: 0.09, gain: 0.1, freq: 2300, q: 2.2, delay: 0 });
      tone({ freq: 720, to: 500, type: 'triangle', dur: 0.06, gain: 0.04 });
    },
    /** A chunk leaving the island: a low body thud with a rubble wash over it. */
    pop() {
      tone({ freq: 96, to: 34, type: 'sine', dur: 0.34, gain: 0.2, attack: 0.006 });
      tone({ freq: 58, to: 26, type: 'triangle', dur: 0.42, gain: 0.12, delay: 0.015 });
      noise({ dur: 0.3, gain: 0.14, freq: 480, q: 0.55, sweep: 0.2 });
      noise({ dur: 0.16, gain: 0.06, freq: 110, q: 0.9, delay: 0.01, sweep: 0.4 });
    },
    /** A peakstone: a rising four-note chime, higher the more stones are already out. */
    gem(count = 1) {
      const base = 587 * Math.pow(2, Math.min(6, Math.max(0, count - 1)) / 12);
      [0, 4, 7, 12].forEach((semitone, i) => {
        const freq = base * Math.pow(2, semitone / 12);
        tone({ freq, type: 'sine', dur: 0.5 + i * 0.03, gain: 0.12, delay: i * 0.07 });
        tone({ freq: freq * 2, type: 'triangle', dur: 0.28, gain: 0.035, delay: i * 0.07 });
      });
      tone({ freq: base * 4, type: 'sine', dur: 0.8, gain: 0.045, delay: 0.22 });
    },
    craft() {
      tone({ freq: 240, to: 400, type: 'triangle', dur: 0.16, gain: 0.13 });
      tone({ freq: 480, to: 720, type: 'sine', dur: 0.22, gain: 0.09, delay: 0.07 });
    },
    anchor() {
      tone({ freq: 300, to: 150, type: 'triangle', dur: 0.22, gain: 0.18 });
      [900, 1200].forEach((freq, i) => tone({ freq, type: 'sine', dur: 0.35, gain: 0.06, delay: 0.04 + i * 0.06 }));
    },
    deny() {
      tone({ freq: 190, to: 140, type: 'sawtooth', dur: 0.12, gain: 0.07 });
    },
    fall() {
      noise({ dur: 0.9, gain: 0.16, freq: 900, q: 0.5, sweep: 0.12 });
      tone({ freq: 300, to: 60, type: 'sine', dur: 0.9, gain: 0.1 });
    },
    over() {
      tone({ freq: 220, to: 110, type: 'triangle', dur: 0.5, gain: 0.16 });
      tone({ freq: 146, to: 73, type: 'sine', dur: 1.1, gain: 0.15, delay: 0.18 });
      noise({ dur: 0.7, gain: 0.07, freq: 240, q: 0.7, sweep: 0.4, delay: 0.1 });
    },
    /** The island holds: a warm chord, a bell on top, and a shimmer that keeps going. */
    win() {
      [523, 659, 784, 1046].forEach((freq, i) => tone({ freq, type: 'triangle', dur: 0.7, gain: 0.11, delay: i * 0.1 }));
      [1319, 1568].forEach((freq, i) => tone({ freq, type: 'sine', dur: 1.2, gain: 0.06, delay: 0.5 + i * 0.14 }));
      tone({ freq: 262, type: 'sine', dur: 1.6, gain: 0.08, delay: 0.05 });
      noise({ dur: 1.1, gain: 0.035, freq: 5200, q: 0.7, delay: 0.3, sweep: 0.3 });
    },
    start() {
      tone({ freq: 392, to: 587, type: 'triangle', dur: 0.22, gain: 0.1 });
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : MASTER_GAIN;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
