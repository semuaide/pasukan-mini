class Sound {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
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
      this.master.gain.value = 0.55;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp);
      comp.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }
  apply() {
    if (this.master) this.master.gain.value = this.sfxOn || this.musicOn ? 0.55 : 0;
  }
  suspend() { void this.ctx?.suspend(); }
  resume() { if (this.ctx?.state === "suspended") void this.ctx.resume(); }

  ok(k: string, gap: number) {
    if (!this.ctx || !this.sfxOn) return false;
    const n = this.ctx.currentTime;
    if ((this.last[k] ?? -1) + gap > n) return false;
    this.last[k] = n;
    return true;
  }
  tone(f0: number, f1: number, dur: number, type: OscillatorType = "triangle", vol = 0.1, delay = 0) {
    if (!this.ctx || !this.master) return;
    const c = this.ctx; const t = c.currentTime + delay;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  noise(dur: number, f0: number, f1: number, vol = 0.12, delay = 0) {
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const c = this.ctx; const t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = "bandpass";
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + dur + 0.02);
  }
  play(name: string) {
    if (name === "click" && this.ok("click", 0.04)) this.tone(720, 980, 0.05, "square", 0.04);
    if (name === "shot" && this.ok("shot", 0.06)) { this.tone(880, 240, 0.07, "square", 0.035); this.noise(0.05, 2400, 600, 0.05); }
    if (name === "hit" && this.ok("hit", 0.04)) this.tone(280, 120, 0.05, "triangle", 0.06);
    if (name === "ko" && this.ok("ko", 0.06)) { this.noise(0.12, 1800, 280, 0.1); this.tone(420, 90, 0.12, "sine", 0.08); }
    if (name === "capture" && this.ok("cap", 0.2)) [0, 4, 7, 12].forEach((s, i) => this.tone(392 * Math.pow(2, s / 12), 392 * Math.pow(2, s / 12), 0.14, "triangle", 0.07, i * 0.07));
    if (name === "merge" && this.ok("merge", 0.2)) { this.tone(300, 720, 0.22, "sine", 0.1); this.tone(600, 1200, 0.18, "triangle", 0.06, 0.08); }
    if (name === "jurus" && this.ok("jurus", 0.25)) { this.tone(180, 60, 0.4, "sine", 0.18); this.noise(0.35, 2800, 200, 0.16); this.tone(660, 990, 0.2, "triangle", 0.08, 0.05); }
    if (name === "recruit" && this.ok("rec", 0.15)) { this.tone(520, 780, 0.12, "triangle", 0.08); this.tone(780, 1040, 0.14, "sine", 0.06, 0.08); }
    if (name === "warn" && this.ok("warn", 0.28)) { this.tone(640, 640, 0.09, "square", 0.05); this.tone(640, 640, 0.09, "square", 0.05, 0.14); }
    if (name === "stomp" && this.ok("stomp", 0.2)) { this.tone(90, 40, 0.28, "sine", 0.22); this.noise(0.2, 400, 80, 0.16); }
    if (name === "win") [0, 4, 7, 12, 16, 19].forEach((s, i) => this.tone(392 * Math.pow(2, s / 12), 392 * Math.pow(2, s / 12), 0.2, "triangle", 0.07, i * 0.09));
    if (name === "lose") [0, -3, -7, -12].forEach((s, i) => this.tone(392 * Math.pow(2, s / 12), 360 * Math.pow(2, s / 12), 0.22, "triangle", 0.09, i * 0.14));
    if (name === "open" && this.ok("open", 0.3)) { this.tone(200, 140, 0.2, "sine", 0.1); this.noise(0.18, 900, 200, 0.08); }
  }
  music(dt: number) {
    if (!this.ctx || !this.musicOn) return;
    this.musicT -= dt;
    if (this.musicT > 0) return;
    this.musicT += this.intense ? 0.22 : 0.28;
    const roots = [196, 220, 174, 164];
    const root = roots[Math.floor(this.step / 8) % 4];
    const s = this.step % 8;
    if (s % 2 === 0) this.tone(root, root, 0.16, "triangle", 0.025);
    if (s === 0) this.tone(root / 2, root / 2, 0.2, "sine", 0.04);
    if (s === 4) this.tone(root * 1.5, root * 1.5, 0.12, "sine", 0.02);
    this.step++;
  }
}

export const sound = new Sound();
