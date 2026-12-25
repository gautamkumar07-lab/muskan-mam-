/**
 * Zero-dependency Web Audio synthesizer for romantic birthday music-box waltz
 * and interactive celebration sound effects (no external audio 404s).
 */

type NoteEvent = {
  freq: number;
  beat: number;
  dur: number;
  vel?: number;
};

// Gentle romantic celesta / music-box arrangement of the classic birthday melody in F major
const MELODY_NOTES: NoteEvent[] = [
  // Phrase 1
  { freq: 261.63, beat: 0.0, dur: 0.65, vel: 0.55 }, // C4
  { freq: 261.63, beat: 0.75, dur: 0.35, vel: 0.5 }, // C4
  { freq: 293.66, beat: 1.0, dur: 0.95, vel: 0.65 }, // D4
  { freq: 261.63, beat: 2.0, dur: 0.95, vel: 0.65 }, // C4
  { freq: 349.23, beat: 3.0, dur: 0.95, vel: 0.75 }, // F4
  { freq: 329.63, beat: 4.0, dur: 1.85, vel: 0.7 },  // E4
  // Phrase 2
  { freq: 261.63, beat: 6.0, dur: 0.65, vel: 0.55 }, // C4
  { freq: 261.63, beat: 6.75, dur: 0.35, vel: 0.5 }, // C4
  { freq: 293.66, beat: 7.0, dur: 0.95, vel: 0.65 }, // D4
  { freq: 261.63, beat: 8.0, dur: 0.95, vel: 0.65 }, // C4
  { freq: 392.0, beat: 9.0, dur: 0.95, vel: 0.78 },  // G4
  { freq: 349.23, beat: 10.0, dur: 1.85, vel: 0.72 },// F4
  // Phrase 3
  { freq: 261.63, beat: 12.0, dur: 0.65, vel: 0.58 }, // C4
  { freq: 261.63, beat: 12.75, dur: 0.35, vel: 0.52 },// C4
  { freq: 523.25, beat: 13.0, dur: 0.95, vel: 0.8 },  // C5
  { freq: 440.0, beat: 14.0, dur: 0.95, vel: 0.74 },  // A4
  { freq: 349.23, beat: 15.0, dur: 0.95, vel: 0.7 },  // F4
  { freq: 329.63, beat: 16.0, dur: 0.95, vel: 0.66 }, // E4
  { freq: 293.66, beat: 17.0, dur: 1.65, vel: 0.66 }, // D4
  // Phrase 4
  { freq: 466.16, beat: 19.0, dur: 0.65, vel: 0.68 }, // Bb4
  { freq: 466.16, beat: 19.75, dur: 0.35, vel: 0.58 },// Bb4
  { freq: 440.0, beat: 20.0, dur: 0.95, vel: 0.74 },  // A4
  { freq: 349.23, beat: 21.0, dur: 0.95, vel: 0.72 }, // F4
  { freq: 392.0, beat: 22.0, dur: 0.95, vel: 0.75 },  // G4
  { freq: 349.23, beat: 23.0, dur: 2.6, vel: 0.8 },   // F4
];

const PAD_CHORDS: { freqs: number[]; beat: number; dur: number }[] = [
  { freqs: [174.61, 220.0, 261.63], beat: 0, dur: 6 },   // F
  { freqs: [130.81, 196.0, 261.63], beat: 6, dur: 6 },   // C
  { freqs: [174.61, 220.0, 261.63], beat: 12, dur: 3 },  // F
  { freqs: [146.83, 174.61, 220.0], beat: 15, dur: 4 },  // Dm
  { freqs: [116.54, 174.61, 233.08], beat: 19, dur: 3 }, // Bb
  { freqs: [174.61, 220.0, 261.63], beat: 22, dur: 4.5 },// F
];

class BirthdayAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbDelay: DelayNode | null = null;
  private isPlaying = false;
  private loopTimer: number | null = null;
  private volume = 0.5;
  private beatSeconds = 0.58; // dreamy slow waltz ~103 BPM

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.42;

      // Soft algorithmic hall reverb via feedback delay + lowpass filter
      const delay = this.ctx.createDelay(1.0);
      delay.delayTime.value = 0.28;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.34;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2200;

      this.masterGain.connect(this.ctx.destination);
      this.masterGain.connect(delay);
      delay.connect(lp);
      lp.connect(fb);
      fb.connect(delay);
      lp.connect(this.ctx.destination);

      this.reverbDelay = delay;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.42, this.ctx.currentTime, 0.05);
    }
  }

  public getVolume() {
    return this.volume;
  }

  public getIsPlaying() {
    return this.isPlaying;
  }

  public startMusic() {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (this.isPlaying) return true;
    this.isPlaying = true;
    this.scheduleLoop();
    return true;
  }

  public stopMusic() {
    this.isPlaying = false;
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  }

  public toggleMusic(): boolean {
    if (this.isPlaying) {
      this.stopMusic();
      return false;
    }
    return this.startMusic();
  }

  private scheduleLoop() {
    if (!this.isPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime + 0.06;
    const bs = this.beatSeconds;

    // Schedule romantic celesta / music-box notes
    for (const n of MELODY_NOTES) {
      const start = now + n.beat * bs;
      this.playCelestaNote(ctx, n.freq * 2, start, n.dur * bs, (n.vel ?? 0.6) * 0.38);
      // Soft octave-lower harmonic bell
      this.playCelestaNote(ctx, n.freq, start + 0.015, n.dur * bs * 1.15, (n.vel ?? 0.6) * 0.14);
    }

    // Schedule warm ambient pad chords
    for (const ch of PAD_CHORDS) {
      const start = now + ch.beat * bs;
      this.playPadChord(ctx, ch.freqs, start, ch.dur * bs, 0.11);
    }

    const totalMs = (27.5 * bs) * 1000;
    this.loopTimer = window.setTimeout(() => {
      if (this.isPlaying) this.scheduleLoop();
    }, totalMs);
  }

  private playCelestaNote(ctx: AudioContext, freq: number, start: number, dur: number, amp: number) {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, start);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(amp * 0.18, start);
    g2.gain.exponentialRampToValueAtTime(0.0001, start + dur * 0.55);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(amp, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur * 1.55);

    osc.connect(gain);
    osc2.connect(g2);
    g2.connect(this.masterGain);
    gain.connect(this.masterGain);

    osc.start(start);
    osc2.start(start);
    osc.stop(start + dur * 1.6);
    osc2.stop(start + dur * 0.6);
  }

  private playPadChord(ctx: AudioContext, freqs: number[], start: number, dur: number, amp: number) {
    if (!this.masterGain) return;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 650;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(amp, start + 0.9);
    gain.gain.linearRampToValueAtTime(amp * 0.72, start + dur - 0.8);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur + 0.8);

    lp.connect(gain);
    gain.connect(this.masterGain);

    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      osc.connect(lp);
      osc.start(start);
      osc.stop(start + dur + 0.9);
    }
  }

  /** Soft sparkle shimmer when gift box opens */
  public playGiftOpenSfx() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((f, idx) => {
      this.playCelestaNote(ctx, f, now + idx * 0.08, 0.9, 0.35);
    });
  }

  /** Gentle whoosh + wish bell when candles are blown out */
  public playBlowCandleSfx(allOut: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Soft filtered breath noise
    const bufferSize = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.28);
    filter.Q.value = 1.6;

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.18, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    noise.connect(filter);
    filter.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);

    if (allOut) {
      const chord = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
      chord.forEach((f, i) => {
        this.playCelestaNote(ctx, f, now + 0.14 + i * 0.07, 1.4, 0.32);
      });
    } else {
      this.playCelestaNote(ctx, 880, now + 0.05, 0.35, 0.15);
    }
  }

  /** Delicate harp pluck when clicking a photo */
  public playPhotoChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const choices = [659.25, 783.99, 880, 1046.5, 1174.66];
    const f = choices[Math.floor(Math.random() * choices.length)];
    this.playCelestaNote(ctx, f, now, 0.75, 0.22);
  }

  /** Soft firework bloom sound */
  public playFireworkBloomSfx() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.35);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(1 - i / bufferSize, 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1400, now);
    lp.frequency.exponentialRampToValueAtTime(180, now + 0.34);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(now);

    // Subtle sparkle ping
    this.playCelestaNote(ctx, 1318.5 + Math.random() * 400, now + 0.04, 0.5, 0.14);
  }

  public dispose() {
    this.stopMusic();
    if (this.reverbDelay) {
      this.reverbDelay.disconnect();
      this.reverbDelay = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const birthdayAudio = new BirthdayAudioEngine();
