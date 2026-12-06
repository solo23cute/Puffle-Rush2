/** Tiny WebAudio SFX player with a synth fallback if a file will not decode. */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.master = null;
    this.ready = false;
  }

  async init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);

    const load = async (name, url) => {
      try {
        const res = await fetch(url);
        const data = await res.arrayBuffer();
        this.buffers[name] = await this.ctx.decodeAudioData(data);
      } catch {
        /* fall back to synth */
      }
    };
    await Promise.all([
      load('coin', '/assets/coin-chime.mp3'),
      load('jump', '/assets/jump-boing.mp3'),
    ]);
    this.ready = true;
  }

  resume() {
    this.ctx?.resume?.();
  }

  play(name, { rate = 1, gain = 1 } = {}) {
    if (!this.ctx) return;
    const buffer = this.buffers[name];
    if (!buffer) {
      this.synth(name, rate);
      return;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(g).connect(this.master);
    src.start();
  }

  synth(name, rate = 1) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.connect(g).connect(this.master);
    const base = name === 'coin' ? 880 : 320;
    osc.type = name === 'coin' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(base * rate, now);
    osc.frequency.exponentialRampToValueAtTime(base * rate * (name === 'coin' ? 2.2 : 0.45), now + 0.16);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.25, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.start(now);
    osc.stop(now + 0.26);
  }
}
