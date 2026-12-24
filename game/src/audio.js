// audio.js — a tiny procedural soundscape: wind, birdsong, footsteps in grass,
// cart wheels, beacon chimes. No audio files; the browser synthesises it all.

export class ValeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.windGain = null;
  }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startWind();
    this.birdTimer = setInterval(() => this.birdsong(), 4200);
  }

  startWind() {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.05;
    source.connect(filter).connect(this.windGain).connect(this.master);
    source.start();
  }

  setWind(strength) {
    if (this.windGain) this.windGain.gain.value = 0.03 + Math.min(0.14, strength * 0.12);
  }

  tone(freq, seconds, type = "sine", volume = 0.16, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    osc.connect(gain).connect(this.master);
    osc.start();
    osc.stop(ctx.currentTime + seconds + 0.02);
  }

  birdsong() {
    if (!this.ctx || this.muted || Math.random() < 0.35) return;
    const base = 2100 + Math.random() * 900;
    this.tone(base, 0.14, "sine", 0.035, base * 1.25);
    setTimeout(() => this.tone(base * 1.15, 0.11, "sine", 0.03, base * 0.9), 170);
  }

  step(onRoad) { this.tone(onRoad ? 140 : 95, 0.07, "triangle", 0.045); }
  wheel() { this.tone(180 + Math.random() * 40, 0.05, "triangle", 0.03); }
  shard() { this.tone(1320, 0.35, "sine", 0.14, 1980); }
  talk() { this.tone(660, 0.12, "triangle", 0.08, 880); }
  discover() { [523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.4, "triangle", 0.1), i * 110)); }
  beacon() { [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.9, "sine", 0.13), i * 150)); }
  festival() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => setTimeout(() => this.tone(f, 1.1, "triangle", 0.13), i * 190)); }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}

// A soft harbour bell when the player lingers near Lantern Harbor at dusk.
export function harborBell(audio) {
  audio.tone(494, 1.6, "sine", 0.07);
  setTimeout(() => audio.tone(370, 1.9, "sine", 0.05), 650);
}
