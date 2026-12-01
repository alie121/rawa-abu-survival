// audio.js — procedural WebAudio sound, no external files: footsteps,
// chops, swings, hits, pickups, fire crackle, shadow whispers and a low
// night drone. Everything starts only after the first user gesture.
export function createAudio() {
  return {
    ctx: null, muted: false, fireGain: null, droneGain: null,
    ensure() {
      if (this.ctx) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        // Fire crackle: looped filtered noise, gain tied to nearest fire.
        const len = this.ctx.sampleRate * 1.5;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
        const src = this.ctx.createBufferSource();
        src.buffer = buf; src.loop = true;
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass'; f.frequency.value = 420;
        this.fireGain = this.ctx.createGain(); this.fireGain.gain.value = 0;
        src.connect(f); f.connect(this.fireGain); this.fireGain.connect(this.ctx.destination);
        src.start();
        // Night drone: two detuned sines, very quiet.
        const o1 = this.ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = 55;
        const o2 = this.ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 55.7;
        this.droneGain = this.ctx.createGain(); this.droneGain.gain.value = 0;
        o1.connect(this.droneGain); o2.connect(this.droneGain); this.droneGain.connect(this.ctx.destination);
        o1.start(); o2.start();
      } catch { this.ctx = null; }
    },
    tone(freq, dur, type, vol, slide) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
      g.gain.setValueAtTime(vol || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t); o.stop(t + dur);
    },
    step(run) { this.tone(run ? 95 : 75, 0.07, 'triangle', run ? 0.05 : 0.035, 55); },
    chop() { this.tone(180, 0.09, 'square', 0.09, 70); this.tone(1200, 0.03, 'triangle', 0.04); },
    swing() { this.tone(320, 0.14, 'sawtooth', 0.06, 90); },
    hit() { this.tone(140, 0.16, 'square', 0.14, 50); },
    pickup() { this.tone(660, 0.09, 'sine', 0.1); this.tone(990, 0.12, 'sine', 0.09); },
    craft() { this.tone(520, 0.1, 'triangle', 0.1); this.tone(780, 0.14, 'triangle', 0.1); },
    build() { this.tone(220, 0.12, 'triangle', 0.11, 330); },
    eat() { this.tone(440, 0.08, 'sine', 0.09, 660); },
    deny() { this.tone(160, 0.16, 'square', 0.09, 110); },
    shadowNear() { this.tone(90, 0.7, 'sawtooth', 0.05, 45); },
    heartbeat() { this.tone(60, 0.12, 'sine', 0.16, 40); },
    death() { this.tone(220, 1.2, 'sawtooth', 0.12, 40); },
    // Per-frame ambience: fire loudness by distance, drone at night.
    ambience(fireDist, night) {
      if (!this.ctx || this.muted) return;
      if (this.fireGain) this.fireGain.gain.value = fireDist < 400 ? 0.05 * (1 - fireDist / 400) : 0;
      if (this.droneGain) this.droneGain.gain.value = night ? 0.028 : 0.006;
    },
  };
}
