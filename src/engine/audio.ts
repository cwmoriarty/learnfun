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

const NOVELTY_VOICE_RE =
  /albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|espeak|compact/i;
const PREMIUM_VOICE_RE = /premium|enhanced|natural|neural|siri/i;
const WARM_VOICE_RE = /ava|zoe|samantha|nicky|allison|google us english|aria|jenny|karen|moira|tessa/i;

function pickBestNaturalVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const english = voices.filter((v) => /^en([-_]|$)/i.test(v.lang));
  const pool = english.length > 0 ? english : voices;

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;

  for (const voice of pool) {
    let score = 0;
    const name = voice.name || '';
    if (NOVELTY_VOICE_RE.test(name)) score -= 120;
    if (PREMIUM_VOICE_RE.test(name)) score += 90;
    if (WARM_VOICE_RE.test(name)) score += 55;
    if (/^en[-_]US$/i.test(voice.lang)) score += 15;
    if (voice.localService) score += 8;
    if (voice.default) score += 4;
    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }
  return best;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private voiceEnabled = false;
  private theme: ThemeId = 'montessori';
  private chordTimers: number[] = [];
  private cachedVoice: SpeechSynthesisVoice | null = null;
  private voicesBound = false;

  private ensureVoiceListener() {
    if (this.voicesBound || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this.voicesBound = true;
    const refresh = () => {
      try {
        this.cachedVoice = pickBestNaturalVoice(window.speechSynthesis.getVoices());
      } catch {
        // Ignore
      }
    };
    refresh();
    window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
  }

  configure(opts: { enabled: boolean; voiceEnabled: boolean; theme: ThemeId }) {
    this.enabled = opts.enabled;
    this.voiceEnabled = opts.voiceEnabled;
    this.theme = opts.theme;
    this.ensureVoiceListener();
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

  /**
   * Public chime helper (used by Marble Chime Board & Toy Shelf).
   * Uses the metallic bell/chime "ching!" voice rather than a raw beep.
   */
  playTone(freq: number, durationSec = 0.36, gainPeak = 0.065) {
    this.playChing(freq, Math.max(0.24, durationSec), gainPeak);
  }

  /**
   * Acoustic bell / wind-chime "ching!" synthesized with layered metallic bell partials
   * (fundamental + 2.0× octave + 2.756× bell mode + 5.404× bright shimmer).
   */
  private playChing(freq: number, durationSec = 0.42, gainPeak = 0.068) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const partials: Array<[number, number, number]> = [
      [1.0, gainPeak, durationSec],
      [2.0, gainPeak * 0.34, durationSec * 0.72],
      [2.756, gainPeak * 0.22, durationSec * 0.48],
      [5.404, gainPeak * 0.09, Math.min(0.16, durationSec * 0.28)],
    ];

    for (const [ratio, peak, dur] of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  }

  /**
   * Warm acoustic wooden marimba / kalimba pluck with soft wooden bar overtone
   * (replaces harsh electronic sine/triangle beeps).
   */
  private playWoodPluck(freq: number, durationSec = 0.16, gainPeak = 0.07) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const fund = ctx.createOscillator();
    const fundGain = ctx.createGain();
    fund.type = 'sine';
    fund.frequency.setValueAtTime(freq, now);
    fund.frequency.exponentialRampToValueAtTime(freq * 0.992, now + durationSec);
    fundGain.gain.setValueAtTime(0.0001, now);
    fundGain.gain.linearRampToValueAtTime(gainPeak, now + 0.004);
    fundGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    fund.connect(fundGain);
    fundGain.connect(ctx.destination);
    fund.start(now);
    fund.stop(now + durationSec + 0.02);

    // Classic marimba 4× overtone for warm wooden click body
    const bar = ctx.createOscillator();
    const barGain = ctx.createGain();
    bar.type = 'sine';
    bar.frequency.setValueAtTime(freq * 3.98, now);
    barGain.gain.setValueAtTime(0.0001, now);
    barGain.gain.linearRampToValueAtTime(gainPeak * 0.24, now + 0.002);
    barGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
    bar.connect(barGain);
    barGain.connect(ctx.destination);
    bar.start(now);
    bar.stop(now + 0.05);
  }

  /** Plays a gentle pitched acoustic note for the Music Loom & Marble Chimes */
  playLoomNote(freq: number, timbre: LoomTimbre = 'marimba') {
    if (timbre === 'bells') {
      this.playChing(freq, 0.56, 0.062);
      return;
    }
    if (timbre === 'kalimba') {
      this.playChing(freq, 0.36, 0.055);
      return;
    }
    this.playWoodPluck(freq, 0.26, 0.075);
  }

  /** Tactile soft wooden tap + tiny glass-chime glint */
  playTap() {
    this.triggerHaptic('light');
    if (this.theme === 'kawaii70s') {
      this.playChing(987.77, 0.14, 0.042);
    } else if (this.theme === 'bauhaus') {
      this.playWoodPluck(523.25, 0.11, 0.058);
    } else {
      this.playWoodPluck(440, 0.12, 0.062);
    }
  }

  /** Ascending sparkling wind-chime "ching!" on picture / step taps */
  playStep(index: number) {
    const pentatonic = [587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
    this.triggerHaptic('light');
    this.playChing(pentatonic[index % pentatonic.length], 0.34, 0.056);
  }

  /** Warm celesta + sparkling brass bell "ching!" chord on solve */
  playSuccess() {
    this.triggerHaptic('success');
    const notes =
      this.theme === 'kawaii70s'
        ? [659.25, 783.99, 1046.5]
        : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const id = window.setTimeout(() => {
        this.chordTimers = this.chordTimers.filter((t) => t !== id);
        this.playChing(f, idx === notes.length - 1 ? 0.62 : 0.32, idx === notes.length - 1 ? 0.068 : 0.048);
      }, idx * 70);
      this.chordTimers.push(id);
    });
  }

  /** Neutral, non-punitive warm wooden marimba settle — never a harsh beep or buzzer */
  playNeutralTryAgain() {
    this.triggerHaptic('soft');
    this.playWoodPluck(261.63, 0.16, 0.058);
    const id = window.setTimeout(() => {
      this.chordTimers = this.chordTimers.filter((t) => t !== id);
      this.playWoodPluck(220.0, 0.19, 0.048);
    }, 85);
    this.chordTimers.push(id);
  }

  /** Soft meditative singing-bowl chime for breath pause */
  playBreathPause() {
    this.triggerHaptic('soft');
    this.playChing(392.0, 0.52, 0.042);
  }

  /** Bright ascending music-box chimes for Wonder Shelf reveal */
  playCapsuleReveal() {
    this.triggerHaptic('success');
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, idx) => {
      const id = window.setTimeout(() => {
        this.chordTimers = this.chordTimers.filter((t) => t !== id);
        this.playChing(f, idx === notes.length - 1 ? 0.72 : 0.36, 0.058);
      }, idx * 82);
      this.chordTimers.push(id);
    });
  }

  /** Speaks automatically only when BOTH audio is unmuted AND voiceNarration is enabled */
  speak(text: string) {
    if (!this.enabled || !this.voiceEnabled) return;
    this.speakNow(text);
  }

  /** Always speaks on explicit child tap (e.g. Listen button for pre-readers) using best natural voice */
  speakNow(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    this.ensureVoiceListener();
    try {
      window.speechSynthesis.cancel();
      const clean = text.replace(/\s*·\s*/g, ', ').trim();
      const utter = new SpeechSynthesisUtterance(clean);
      const voice = this.cachedVoice ?? pickBestNaturalVoice(window.speechSynthesis.getVoices());
      if (voice) {
        this.cachedVoice = voice;
        utter.voice = voice;
        utter.lang = voice.lang;
      } else {
        utter.lang = 'en-US';
      }
      utter.rate = 0.94;
      utter.pitch = 1.0;
      utter.volume = 0.9;
      window.speechSynthesis.speak(utter);
    } catch {
      // Speech synthesis optional
    }
  }
}

export const soundEngine = new SoundEngine();
