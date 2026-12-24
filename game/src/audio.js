// All sound is synthesised with WebAudio — no audio files, nothing to load.
// A soft scooter putter, delivery chimes, lighthouse chords and sea wash.

export class CourierAudio {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineGain = null;
  }

  unlockOnFirstGesture() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 52;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
    this.engineOsc.start();
    this.startSeaWash();
  }

  startSeaWash() {
    const seconds = 3;
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * seconds, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      data[i] = last * 2.4;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.045;
    const swell = this.ctx.createOscillator();
    swell.frequency.value = 0.09;
    const swellGain = this.ctx.createGain();
    swellGain.gain.value = 0.025;
    swell.connect(swellGain).connect(gain.gain);
    source.connect(filter).connect(gain).connect(this.ctx.destination);
    source.start();
    swell.start();
  }

  updateEngine(speedRatio, riding) {
    if (!this.ctx) return;
    const target = riding ? 0.02 + speedRatio * 0.055 : 0;
    this.engineGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
    this.engineOsc.frequency.setTargetAtTime(50 + speedRatio * 95, this.ctx.currentTime, 0.1);
  }

  playTone(freq, delay, length, type = 'sine', volume = 0.16) {
    if (!this.ctx) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }

  letterDeliveredChime() {
    this.playTone(880, 0, 0.35, 'triangle');
    this.playTone(1318, 0.12, 0.5, 'triangle');
  }

  lighthouseLitChord() {
    for (const [i, freq] of [392, 523, 659, 784].entries()) {
      this.playTone(freq, i * 0.14, 1.4, 'sine', 0.13);
    }
  }

  bottlePickupPlink() { this.playTone(1568, 0, 0.3, 'sine', 0.12); }

  routeCompleteFanfare() {
    for (const [i, freq] of [523, 659, 784, 1046, 784, 1046].entries()) {
      this.playTone(freq, i * 0.16, 0.7, 'triangle', 0.15);
    }
  }
}
