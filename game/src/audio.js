// Tiny WebAudio synth: no audio files, no network. Kick thump, whistle,
// goal cheer and UI clicks. Created lazily on the first user gesture.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, when = 0, filterFreq = 1200) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    click() {
      if (!ensure()) return;
      tone(660, 0.07, 'triangle', 0.25);
    },
    kick(power = 1) {
      if (!ensure()) return;
      tone(150, 0.12, 'sine', 0.5 * power, 0, 55);
      noise(0.05, 0.18 * power, 0, 900);
    },
    bounce() {
      if (!ensure()) return;
      tone(220, 0.05, 'sine', 0.12, 0, 140);
    },
    whistle(long = false) {
      if (!ensure()) return;
      const blasts = long ? [0, 0.35, 0.7] : [0];
      for (const w of blasts) tone(2350, long ? 0.3 : 0.22, 'square', 0.12, w);
      for (const w of blasts) tone(2470, long ? 0.3 : 0.22, 'square', 0.08, w);
    },
    goal() {
      if (!ensure()) return;
      noise(0.9, 0.3, 0, 2500);
      const notes = [523, 659, 784, 1047];
      notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.3, 0.08 + i * 0.09));
      tone(1319, 0.5, 'triangle', 0.22, 0.5);
    },
  };
}
