import type { ThemeId } from '../types/models';

declare global {
  interface Window {
    webkit?: {
      messageHandlers?: {
        learnfunHaptics?: {
          postMessage: (payload: { style: 'light' | 'medium' | 'soft' | 'success' }) => void;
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

  configure(opts: { enabled: boolean; voiceEnabled: boolean; theme: ThemeId }) {
    this.enabled = opts.enabled;
    this.voiceEnabled = opts.voiceEnabled;
    this.theme = opts.theme;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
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

  playTap() {
    this.triggerHaptic('light');
    if (this.theme === 'bauhaus') {
      this.playTone(420, 0.06, 0.05, 'sine');
    } else if (this.theme === 'kawaii70s') {
      this.playTone(540, 0.08, 0.055, 'triangle');
    } else {
      // Montessori soft wood knock
      this.playTone(310, 0.075, 0.06, 'triangle');
    }
  }

  playStep(index: number) {
    // Calm pentatonic scale (C5, D5, E5, G5, A5, C6, D6, E6)
    const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    this.triggerHaptic('light');
    this.playTone(pentatonic[index % pentatonic.length], 0.16, 0.07);
  }

  playSuccess() {
    this.triggerHaptic('success');
    const notes =
      this.theme === 'kawaii70s' ? [523.25, 659.25, 783.99] : [440, 554.37, 659.25];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.22, 0.065), idx * 75);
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
      setTimeout(() => this.playTone(f, 0.28, 0.06), idx * 90);
    });
  }

  speak(text: string) {
    if (!this.voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.92;
      utter.pitch = 1.02;
      utter.volume = 0.85;
      window.speechSynthesis.speak(utter);
    } catch {
      // Speech synthesis optional
    }
  }
}

export const soundEngine = new SoundEngine();
