class Sound {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  musicGain: GainNode | null = null;
  sfxGain: GainNode | null = null;
  musicOn = true;
  sfxOn = true;
  last: Record<string, number> = {};
  noiseBuf: AudioBuffer | null = null;
  musicT = 0;
  step = 0;
  intense = false;

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 16;
      comp.ratio.value = 8;
      comp.attack.value = 0.004;
      comp.release.value = 0.12;
      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -1.5;
      limiter.knee.value = 0;
      limiter.ratio.value = 20;
      limiter.attack.value = 0.001;
      limiter.release.value = 0.06;
      this.musicGain.connect(this.master);
      this.sfxGain.connect(this.master);
      this.master.connect(comp);
      comp.connect(limiter);
      limiter.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    this.apply();
    this.keepAlive();
  }

  apply() {
    if (this.master) this.master.gain.value = this.sfxOn || this.musicOn ? 1 : 0;
    if (this.musicGain) this.musicGain.gain.value = this.musicOn ? 1 : 0;
    if (this.sfxGain) this.sfxGain.gain.value = this.sfxOn ? 1 : 0;
  }

  suspend() { void this.ctx?.suspend(); }

  resume() { this.keepAlive(); }

  keepAlive() {
    if (!this.ctx || document.hidden) return;
    if (this.ctx.state !== "running" && this.ctx.state !== "closed") void this.ctx.resume();
  }

  ok(k: string, gap: number) {
    if (!this.ctx || !this.sfxOn) return false;
    const n = this.ctx.currentTime;
    if ((this.last[k] ?? -1) + gap > n) return false;
    this.last[k] = n;
    return true;
  }

  tone(f0: number, f1: number, dur: number, type: OscillatorType = "triangle", vol = 0.1, delay = 0, bus: "sfx" | "music" = "sfx") {
    if (!this.ctx || !this.master) return;
    const dest = bus === "music" ? this.musicGain : this.sfxGain;
    if (!dest) return;
    const c = this.ctx; const t = c.currentTime + delay;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.02);
  }

  noise(dur: number, f0: number, f1: number, vol = 0.12, delay = 0) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuf) return;
    const c = this.ctx; const t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = "bandpass";
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfxGain); s.start(t); s.stop(t + dur + 0.02);
  }

  play(name: string) {
    this.unlock();
    if (name === "click" && this.ok("click", 0.04)) this.tone(740, 1040, 0.06, "square", 0.12);
    if (name === "start" && this.ok("start", 0.4)) {
      this.tone(523, 523, 0.12, "triangle", 0.22);
      this.tone(659, 659, 0.12, "triangle", 0.2, 0.09);
      this.tone(784, 784, 0.18, "triangle", 0.24, 0.18);
    }
    if (name === "shot" && this.ok("shot", 0.06)) { this.tone(980, 280, 0.08, "square", 0.12); this.noise(0.06, 2600, 700, 0.14); }
    if (name === "hit" && this.ok("hit", 0.04)) this.tone(320, 140, 0.06, "triangle", 0.18);
    if (name === "ko" && this.ok("ko", 0.06)) { this.noise(0.14, 1900, 300, 0.24); this.tone(460, 110, 0.14, "sine", 0.22); }
    if (name === "capture" && this.ok("cap", 0.2)) [0, 4, 7, 12].forEach((s, i) => this.tone(523 * Math.pow(2, s / 12), 523 * Math.pow(2, s / 12), 0.16, "triangle", 0.2, i * 0.07));
    if (name === "merge" && this.ok("merge", 0.2)) {
      this.tone(392, 784, 0.18, "triangle", 0.28);
      this.tone(523, 1046, 0.2, "sine", 0.22, 0.08);
      this.tone(659, 1318, 0.24, "triangle", 0.2, 0.16);
      this.noise(0.16, 1800, 400, 0.12);
    }
    if (name === "jurus" && this.ok("jurus", 0.25)) { this.tone(220, 80, 0.4, "sine", 0.34); this.noise(0.35, 2800, 240, 0.3); this.tone(740, 1100, 0.22, "triangle", 0.2, 0.05); }
    if (name === "recruit" && this.ok("rec", 0.15)) { this.tone(560, 840, 0.13, "triangle", 0.22); this.tone(840, 1120, 0.15, "sine", 0.16, 0.08); }
    if (name === "warn" && this.ok("warn", 0.28)) { this.tone(700, 700, 0.1, "square", 0.16); this.tone(700, 700, 0.1, "square", 0.16, 0.14); }
    if (name === "stomp" && this.ok("stomp", 0.2)) { this.tone(140, 55, 0.28, "sine", 0.4); this.noise(0.2, 500, 90, 0.28); }
    if (name === "win") [0, 4, 7, 12, 16, 19].forEach((s, i) => this.tone(523 * Math.pow(2, s / 12), 523 * Math.pow(2, s / 12), 0.22, "triangle", 0.22, i * 0.09));
    if (name === "lose") [0, -3, -7, -12].forEach((s, i) => this.tone(494 * Math.pow(2, s / 12), 440 * Math.pow(2, s / 12), 0.24, "triangle", 0.22, i * 0.14));
    if (name === "open" && this.ok("open", 0.3)) { this.tone(240, 160, 0.2, "sine", 0.24); this.noise(0.18, 1000, 220, 0.18); }
  }

  music(dt: number) {
    this.keepAlive();
    if (!this.ctx || !this.musicOn) return;
    this.musicT -= dt;
    if (this.musicT > 0) return;
    this.musicT += this.intense ? 0.2 : 0.24;
    // Phone speakers reproduce this mid register more clearly than the old low pulse.
    const lead = [392, 494, 587, 494, 523, 659, 587, 494, 440, 523, 659, 523, 587, 494, 392, 330];
    const harmony = [330, 330, 392, 392, 349, 349, 392, 392, 349, 349, 330, 330, 294, 294, 330, 330];
    const bass = [196, 196, 247, 247, 220, 220, 196, 196, 175, 175, 196, 196, 220, 220, 196, 165];
    const i = this.step % 16;
    this.tone(lead[i], lead[i], 0.2, "triangle", this.intense ? 0.2 : 0.16, 0, "music");
    if (i % 2 === 0) this.tone(harmony[i], harmony[i], 0.22, "sine", 0.09, 0, "music");
    if (i % 4 === 0) this.tone(bass[i], bass[i], 0.28, "triangle", 0.12, 0, "music");
    this.step++;
  }
}

export const sound = new Sound();
