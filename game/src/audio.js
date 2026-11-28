// All sound is synthesised at runtime with WebAudio: no files, no network. A dig is a soft low thud,
// a place a short wooden click, the crumble a dry tick, a peakstone a rising chime, and the void a
// falling whoosh. The context is created on the first key or click, as browsers require.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function unlock() {
    if (muted) return null;
    try {
      if (ctx === null) {
        const Ctor = window.AudioContext ?? window.webkitAudioContext;
        if (!Ctor) return null;
        ctx = new Ctor();
        master = ctx.createGain();
        master.gain.value = 0.33;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }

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
    pop() {
      noise({ dur: 0.28, gain: 0.13, freq: 500, q: 0.6, sweep: 0.25 });
      tone({ freq: 110, to: 48, type: 'sine', dur: 0.26, gain: 0.16 });
    },
    gem() {
      [660, 880, 1320].forEach((freq, i) => tone({ freq, type: 'sine', dur: 0.5, gain: 0.15, delay: i * 0.075 }));
      tone({ freq: 1760, type: 'triangle', dur: 0.7, gain: 0.06, delay: 0.16 });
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
    win() {
      [523, 659, 784, 1046].forEach((freq, i) => tone({ freq, type: 'triangle', dur: 0.6, gain: 0.13, delay: i * 0.11 }));
      tone({ freq: 1568, type: 'sine', dur: 0.9, gain: 0.05, delay: 0.44 });
    },
    start() {
      tone({ freq: 392, to: 587, type: 'triangle', dur: 0.22, gain: 0.1 });
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.33;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
