import type { ThemeId } from '../types/models';

export type LoomTimbre = 'marimba' | 'kalimba' | 'bells';

declare global {
  interface Window {
    __LEARNFUN_NATIVE_BACKUP__?: string;
    webkit?: {
      messageHandlers?: {
        learnfunHaptics?: {
          postMessage: (payload: { style: 'light' | 'medium' | 'soft' | 'success' }) => void;
        };
        learnfunStorage?: {
          postMessage: (payload: { action: 'save'; json: string }) => void;
        };
        learnfunShare?: {
          postMessage: (payload: { filename: string; content: string; mimeType: string }) => void;
        };
        learnfunPrint?: {
          postMessage: (payload: { title: string }) => void;
        };
      };
    };
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private voiceEnabled = false;
  private theme: ThemeId = 'montessori';
  private chordTimers: number[] = [];

  configure(opts: { enabled: boolean; voiceEnabled: boolean; theme: ThemeId }) {
    this.enabled = opts.enabled;
    this.voiceEnabled = opts.voiceEnabled;
    this.theme = opts.theme;
    if (!opts.enabled) {
      this.cancelScheduled();
      this.stopSpeaking();
    }
  }

  cancelScheduled() {
    this.chordTimers.forEach((id) => window.clearTimeout(id));
    this.chordTimers = [];
  }

  stopSpeaking() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  triggerHaptic(style: 'light' | 'medium' | 'soft' | 'success') {
    try {
      window.webkit?.messageHandlers?.learnfunHaptics?.postMessage({ style });
    } catch {
      // Ignore outside iOS WKWebView
    }
  }

  playTone(freq: number, durationSec = 0.14, gainPeak = 0.08, waveOverride?: OscillatorType) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const wave: OscillatorType =
      waveOverride ??
      (this.theme === 'bauhaus' ? 'sine' : this.theme === 'kawaii70s' ? 'triangle' : 'triangle');

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  /** Plays a gentle pitched instrument note for the Music Loom */
  playLoomNote(freq: number, timbre: LoomTimbre = 'marimba') {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (timbre === 'marimba') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.075, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (timbre === 'kalimba') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.08, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      const over = ctx.createOscillator();
      const overGain = ctx.createGain();
      over.type = 'sine';
      over.frequency.setValueAtTime(freq * 2.95, now);
      overGain.gain.setValueAtTime(0.0001, now);
      overGain.gain.exponentialRampToValueAtTime(0.018, now + 0.005);
      overGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(gain);
      over.connect(overGain);
      gain.connect(ctx.destination);
      overGain.connect(ctx.destination);
      osc.start(now);
      over.start(now);
      osc.stop(now + 0.44);
      over.stop(now + 0.14);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.065, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
      const harmonic = ctx.createOscillator();
      const hGain = ctx.createGain();
      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(freq * 2, now);
      hGain.gain.setValueAtTime(0.0001, now);
      hGain.gain.exponentialRampToValueAtTime(0.022, now + 0.012);
      hGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      osc.connect(gain);
      harmonic.connect(hGain);
      gain.connect(ctx.destination);
      hGain.connect(ctx.destination);
      osc.start(now);
      harmonic.start(now);
      osc.stop(now + 0.6);
      harmonic.stop(now + 0.38);
    }
  }

  playTap() {
    this.triggerHaptic('light');
    if (this.theme === 'bauhaus') {
      this.playTone(420, 0.06, 0.05, 'sine');
    } else if (this.theme === 'kawaii70s') {
      this.playTone(540, 0.08, 0.055, 'triangle');
    } else {
      this.playTone(310, 0.075, 0.06, 'triangle');
    }
  }

  playStep(index: number) {
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    this.triggerHaptic('light');
    this.playTone(pentatonic[index % pentatonic.length], 0.16, 0.07);
  }

  playSuccess() {
    this.triggerHaptic('success');
    const notes =
      this.theme === 'kawaii70s' ? [523.25, 659.25, 783.99] : [440, 554.37, 659.25];
    notes.forEach((f, idx) => {
      const id = window.setTimeout(() => {
        this.chordTimers = this.chordTimers.filter((t) => t !== id);
        this.playTone(f, 0.22, 0.065);
      }, idx * 75);
      this.chordTimers.push(id);
    });
  }

  /** Neutral, non-punitive wooden settle tone — NEVER a harsh buzzer */
  playNeutralTryAgain() {
    this.triggerHaptic('soft');
    this.playTone(230, 0.12, 0.05, 'sine');
  }

  playBreathPause() {
    this.triggerHaptic('soft');
    this.playTone(293.66, 0.35, 0.045, 'sine');
  }

  playCapsuleReveal() {
    this.triggerHaptic('success');
    const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const id = window.setTimeout(() => {
        this.chordTimers = this.chordTimers.filter((t) => t !== id);
        this.playTone(f, 0.28, 0.06);
      }, idx * 90);
      this.chordTimers.push(id);
    });
  }

  /** Speaks automatically only when BOTH audio is unmuted AND voiceNarration is enabled */
  speak(text: string) {
    if (!this.enabled || !this.voiceEnabled) return;
    this.speakNow(text);
  }

  /** Always speaks on explicit child tap (e.g. Listen button for pre-readers) */
  speakNow(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.9;
      utter.pitch = 1.02;
      utter.volume = 0.88;
      window.speechSynthesis.speak(utter);
    } catch {
      // Speech synthesis optional
    }
  }
}

export const soundEngine = new SoundEngine();
