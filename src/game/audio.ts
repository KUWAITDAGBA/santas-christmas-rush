import assets from '../assets.json';
import { settings } from './settings';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmEl: HTMLAudioElement | null = null;
  private bellsEl: HTMLAudioElement | null = null;
  private bgmReady = false;
  private bellsReady = false;
  private musicLoopTimer: number | null = null;
  private musicNoteIdx = 0;
  private windGain: GainNode | null = null;
  private listeners = new Set<() => void>();

  isMuted(): boolean {
    return this.muted;
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    for (const fn of this.listeners) fn();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private ensureStreams() {
    if (typeof Audio === 'undefined') return;
    if (!this.bgmEl && assets.audio?.bgm?.url) {
      const a = new Audio(assets.audio.bgm.url);
      a.loop = true;
      a.volume = 0.34 * (settings.musicVolume / 100);
      a.preload = 'auto';
      a.addEventListener('canplaythrough', () => {
        this.bgmReady = true;
      });
      a.addEventListener('error', () => {
        this.bgmReady = false;
      });
      this.bgmEl = a;
    }
    if (!this.bellsEl && assets.audio?.sleighBells?.url) {
      const b = new Audio(assets.audio.sleighBells.url);
      b.loop = true;
      b.volume = 0.16;
      b.preload = 'auto';
      b.addEventListener('canplaythrough', () => {
        this.bellsReady = true;
      });
      b.addEventListener('error', () => {
        this.bellsReady = false;
      });
      this.bellsEl = b;
    }
  }

  /** Must be called from a user interaction (Start Game / How to Play / Toggle) to unlock Web Audio. */
  unlock() {
    this.ensureContext();
    this.ensureStreams();
    this.syncMusicPlayback();
  }

  toggleMute() {
    this.muted = !this.muted;
    this.ensureContext();
    this.ensureStreams();
    this.syncMusicPlayback();
    if (!this.muted) this.playButtonClick();
    this.emit();
  }

  setFlyingAmbience(active: boolean, speedRatio: number) {
    const sfxScale = settings.sfxVolume / 100;
    const musScale = settings.musicVolume / 100;
    if (this.bgmEl && this.bgmReady) {
      this.bgmEl.volume = 0.34 * musScale;
    }
    if (this.muted || !active) {
      if (this.bellsEl && !this.bellsEl.paused) this.bellsEl.pause();
      if (this.windGain && this.ctx) {
        this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }
    this.ensureStreams();
    if (this.bellsEl && this.bellsReady) {
      this.bellsEl.volume = (0.08 + Math.min(1, speedRatio) * 0.16) * musScale;
      if (this.bellsEl.paused) {
        void this.bellsEl.play().catch(() => {});
      }
    }
    const ctx = this.ctx;
    if (ctx && ctx.state === 'running') {
      if (!this.windGain) this.initWindNode(ctx);
      if (this.windGain) {
        this.windGain.gain.setTargetAtTime((0.012 + Math.min(1, speedRatio) * 0.025) * sfxScale, ctx.currentTime, 0.1);
      }
    }
  }

  private initWindNode(ctx: AudioContext) {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    filter.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    this.windGain = gain;
  }

  syncVolumes() {
    if (this.bgmEl) this.bgmEl.volume = 0.34 * (settings.musicVolume / 100);
    if (this.bellsEl) this.bellsEl.volume = 0.16 * (settings.musicVolume / 100);
  }

  syncMusicPlayback() {
    this.syncVolumes();
    if (this.muted || settings.musicVolume <= 0) {
      if (this.bgmEl && !this.bgmEl.paused) this.bgmEl.pause();
      if (this.bellsEl && !this.bellsEl.paused) this.bellsEl.pause();
      this.stopFallbackMusic();
      return;
    }
    if (this.bgmEl) {
      void this.bgmEl
        .play()
        .then(() => {
          this.bgmReady = true;
          this.stopFallbackMusic();
        })
        .catch(() => {
          this.startFallbackMusic();
        });
    } else {
      this.startFallbackMusic();
    }
  }

  private startFallbackMusic() {
    if (this.musicLoopTimer !== null || this.muted) return;
    // Cheerful original celesta holiday arpeggio fallback while streaming BGM buffers
    const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 698.46, 659.25, 783.99, 1046.5, 783.99];
    this.musicLoopTimer = window.setInterval(() => {
      if (this.muted || (this.bgmEl && !this.bgmEl.paused)) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running') return;
      const freq = melody[this.musicNoteIdx % melody.length];
      this.musicNoteIdx += 1;
      this.tone(freq, 0.18, 'triangle', 0.045);
    }, 320);
  }

  private stopFallbackMusic() {
    if (this.musicLoopTimer !== null) {
      clearInterval(this.musicLoopTimer);
      this.musicLoopTimer = null;
    }
  }

  private tone(freq: number, duration: number, type: OscillatorType, volume: number, endFreq?: number, delay = 0) {
    const sfxScale = settings.sfxVolume / 100;
    if (this.muted || sfxScale <= 0) return;
    const scaledVol = Math.max(0.0002, volume * sfxScale);
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledVol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playButtonClick() {
    this.tone(720, 0.08, 'sine', 0.12, 980);
  }

  playPresentDrop() {
    this.tone(620, 0.24, 'sine', 0.14, 240);
  }

  playPresentLand() {
    this.tone(240, 0.1, 'triangle', 0.16, 110);
  }

  playDeliverySuccess(special: boolean) {
    const notes = special ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this.tone(n, 0.18, 'triangle', 0.14, undefined, idx * 0.06));
  }

  playBirdChirp() {
    this.tone(1650, 0.07, 'sine', 0.06, 2200, 0);
    this.tone(1850, 0.08, 'sine', 0.05, 1400, 0.09);
  }

  playBirdCollision() {
    this.tone(480, 0.18, 'sawtooth', 0.18, 170, 0);
    this.tone(260, 0.2, 'square', 0.12, 95, 0.04);
  }

  playTimerWarning() {
    this.tone(880, 0.09, 'sine', 0.13);
  }

  playRockThrow() {
    this.tone(320, 0.14, 'triangle', 0.14, 140);
  }

  playGrinchShoot() {
    this.tone(240, 0.16, 'sawtooth', 0.11, 520);
  }

  playGrinchHit(knockedOut: boolean) {
    if (knockedOut) {
      this.tone(360, 0.18, 'square', 0.18, 120);
      this.tone(523.25, 0.16, 'triangle', 0.16, 784, 0.12);
    } else {
      this.tone(310, 0.16, 'square', 0.16, 150);
    }
  }

  playCrashStart() {
    this.tone(780, 0.95, 'sawtooth', 0.2, 120, 0);
    this.tone(540, 0.85, 'triangle', 0.14, 90, 0.08);
  }

  playCrashImpact() {
    this.tone(150, 0.45, 'sawtooth', 0.26, 38, 0);
    this.tone(95, 0.55, 'triangle', 0.24, 32, 0.04);
  }

  playGameOver() {
    [523.25, 493.88, 440, 392].forEach((n, idx) => this.tone(n, 0.24, 'triangle', 0.14, undefined, idx * 0.14));
  }
}

export const sound = new SoundEngine();
