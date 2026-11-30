// Saltwind Corsairs — sound, synthesized, no audio files.
// One clear job: every noise the game makes, built from oscillators
// and filtered noise at run time. Nothing is fetched, nothing is stored.

export function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch (e) {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // A short burst of filtered noise: the bones of booms and splashes.
  function noiseBurst(ac, seconds, filterFreq, gain) {
    const len = Math.floor(ac.sampleRate * seconds);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start();
  }

  function tone(ac, freq, seconds, type, gain, slideTo) {
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + seconds);
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
    osc.connect(g).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + seconds);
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
    boom() {
      const ac = ensure();
      if (!ac || muted) return;
      noiseBurst(ac, 0.5, 320, 0.5);
      tone(ac, 90, 0.4, 'sine', 0.5, 38);
    },
    splash() {
      const ac = ensure();
      if (!ac || muted) return;
      noiseBurst(ac, 0.25, 1200, 0.18);
    },
    hit() {
      const ac = ensure();
      if (!ac || muted) return;
      tone(ac, 160, 0.15, 'square', 0.16, 70);
      noiseBurst(ac, 0.15, 900, 0.25);
    },
    coin() {
      const ac = ensure();
      if (!ac || muted) return;
      tone(ac, 880, 0.12, 'sine', 0.2);
      setTimeout(() => {
        const ac2 = ensure();
        if (ac2 && !muted) tone(ac2, 1318, 0.18, 'sine', 0.2);
      }, 90);
    },
    pickup() {
      const ac = ensure();
      if (!ac || muted) return;
      tone(ac, 520, 0.1, 'triangle', 0.2, 780);
    },
    victory() {
      const ac = ensure();
      if (!ac || muted) return;
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => {
          const ac2 = ensure();
          if (ac2 && !muted) tone(ac2, f, 0.35, 'triangle', 0.22);
        }, i * 140);
      });
    },
  };
}
