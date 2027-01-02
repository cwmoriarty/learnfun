import type { ThemeId, WorldId } from '../types/models';

export type LoomTimbre =
  | 'marimba'
  | 'kalimba'
  | 'bells'
  | 'musicbox'
  | 'harp'
  | 'flute'
  | 'synth'
  | 'steeldrum'
  | 'sk1';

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
  private world: WorldId = 'meadow';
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

  configure(opts: { enabled: boolean; voiceEnabled: boolean; theme: ThemeId; world?: WorldId }) {
    this.enabled = opts.enabled;
    this.voiceEnabled = opts.voiceEnabled;
    this.theme = opts.theme;
    if (opts.world) this.world = opts.world;
    this.ensureVoiceListener();
    if (!opts.enabled) {
      this.cancelScheduled();
      this.stopSpeaking();
    }
  }

  setWorld(world: WorldId) {
    this.world = world;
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

  /** Decodes a recorded audio blob into a trimmed AudioBuffer for SK-1 sampler mode */
  async decodeSampleBlob(blob: Blob): Promise<AudioBuffer | null> {
    const ctx = this.getContext();
    if (!ctx) return null;
    try {
      const arrayBuf = await blob.arrayBuffer();
      const raw = await ctx.decodeAudioData(arrayBuf.slice(0));
      // Trim leading silence so SK-1 hits land tightly on the beat
      const chan = raw.getChannelData(0);
      const threshold = 0.018;
      let startIdx = 0;
      while (startIdx < chan.length - 1 && Math.abs(chan[startIdx]) < threshold) {
        startIdx++;
      }
      // Keep a tiny 8ms pre-roll if possible
      startIdx = Math.max(0, startIdx - Math.floor(raw.sampleRate * 0.008));
      const maxLen = Math.min(chan.length - startIdx, Math.floor(raw.sampleRate * 1.4));
      if (maxLen <= 128) return raw;

      const trimmed = ctx.createBuffer(raw.numberOfChannels, maxLen, raw.sampleRate);
      for (let ch = 0; ch < raw.numberOfChannels; ch++) {
        const src = raw.getChannelData(ch);
        const dst = trimmed.getChannelData(ch);
        for (let i = 0; i < maxLen; i++) {
          dst[i] = src[startIdx + i];
        }
      }
      return trimmed;
    } catch {
      return null;
    }
  }

  /** Plays an SK-1 recorded AudioBuffer with optional Casio SK-1 pitch-shift rate */
  playSampleBuffer(buffer: AudioBuffer, playbackRate = 1.0, gainPeak = 0.85) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.setValueAtTime(Math.max(0.35, Math.min(2.6, playbackRate)), now);

    const gain = ctx.createGain();
    const playDur = Math.min(1.3, buffer.duration / Math.max(0.35, playbackRate));
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.setValueAtTime(gainPeak, now + Math.max(0.02, playDur - 0.04));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + playDur + 0.02);

    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + playDur + 0.04);
  }

  /** 1. Music Box — crisp sparkling steel comb tines */
  private playMusicBox(freq: number) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const partials: Array<[number, number, number]> = [
      [1.0, 0.055, 0.78],
      [2.0, 0.032, 0.52],
      [3.01, 0.016, 0.28],
      [6.02, 0.008, 0.09],
    ];
    for (const [ratio, peak, dur] of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  }

  /** 2. Pluck Harp — warm nylon string with low-pass pluck envelope */
  private playHarp(freq: number) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(8000, freq * 4.5), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.3), now + 0.52);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.64);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.68);
  }

  /** 3. Wooden Flute — soft breathy attack with gentle vibrato */
  private playFlute(freq: number) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.44;

    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.2, now);
    lfoGain.gain.setValueAtTime(freq * 0.008, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.068, now + 0.048);
    gain.gain.setValueAtTime(0.06, now + dur * 0.62);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.03);
    lfo.stop(now + dur + 0.03);

    // Subtle breath harmonic (2nd partial)
    const air = ctx.createOscillator();
    const airGain = ctx.createGain();
    air.type = 'triangle';
    air.frequency.setValueAtTime(freq * 2, now);
    airGain.gain.setValueAtTime(0.0001, now);
    airGain.gain.linearRampToValueAtTime(0.012, now + 0.04);
    airGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.85);
    air.connect(airGain);
    airGain.connect(ctx.destination);
    air.start(now);
    air.stop(now + dur);
  }

  /** 4. Warm Retro Synth — cozy detuned dual-oscillator analog pad */
  private playWarmSynth(freq: number) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.42;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5500, freq * 3.8), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(450, freq * 1.4), now + dur);
    filter.Q.setValueAtTime(2.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    for (const detune of [-7, 7]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime(detune, now);
      osc.connect(filter);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }

    filter.connect(gain);
    gain.connect(ctx.destination);
  }

  /** 5. Steel Drum — sunny Caribbean steelpan with playful pitch shimmer */
  private playSteelDrum(freq: number) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const partials: Array<[number, number, number]> = [
      [1.0, 0.068, 0.42],
      [2.0, 0.038, 0.3],
      [2.98, 0.018, 0.16],
    ];
    for (const [ratio, peak, dur] of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * ratio * 0.985, now);
      osc.frequency.exponentialRampToValueAtTime(freq * ratio, now + 0.025);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }
  }

  /** Plays a gentle pitched acoustic or synth note for the Music Loom & Marble Chimes */
  playLoomNote(freq: number, timbre: LoomTimbre = 'marimba') {
    switch (timbre) {
      case 'bells':
        this.playChing(freq, 0.56, 0.062);
        return;
      case 'kalimba':
        this.playChing(freq, 0.36, 0.055);
        return;
      case 'musicbox':
        this.playMusicBox(freq);
        return;
      case 'harp':
        this.playHarp(freq);
        return;
      case 'flute':
        this.playFlute(freq);
        return;
      case 'synth':
        this.playWarmSynth(freq);
        return;
      case 'steeldrum':
        this.playSteelDrum(freq);
        return;
      case 'sk1':
        // Retro lo-fi fallback when no voice sample has been recorded yet
        this.playWarmSynth(freq);
        return;
      case 'marimba':
      default:
        this.playWoodPluck(freq, 0.26, 0.075);
    }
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

  /** Ascending world-tuned acoustic chime on picture / step taps */
  playStep(index: number) {
    const pentatonic = [587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98];
    const freq = pentatonic[index % pentatonic.length];
    this.triggerHaptic('light');
    switch (this.world) {
      case 'island':
        this.playSteelDrum(freq * 0.85);
        return;
      case 'ice_cave':
        this.playMusicBox(freq * 1.12);
        return;
      case 'observatory':
        this.playHarp(freq * 0.9);
        return;
      case 'coral_reef':
        this.playFlute(freq * 0.92);
        return;
      case 'starlight':
        this.playChing(freq, 0.44, 0.052);
        return;
      case 'meadow':
      default:
        this.playChing(freq, 0.34, 0.056);
    }
  }

  /** Warm world-voiced acoustic chord on solve (zero harsh beeps) */
  playSuccess() {
    this.triggerHaptic('success');
    const notes =
      this.theme === 'kawaii70s'
        ? [659.25, 783.99, 1046.5]
        : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const id = window.setTimeout(() => {
        this.chordTimers = this.chordTimers.filter((t) => t !== id);
        if (this.world === 'island') {
          this.playSteelDrum(f);
        } else if (this.world === 'ice_cave') {
          this.playMusicBox(f * 1.15);
        } else if (this.world === 'observatory') {
          this.playHarp(f);
        } else if (this.world === 'coral_reef') {
          this.playFlute(f);
        } else {
          this.playChing(
            f,
            idx === notes.length - 1 ? 0.62 : 0.32,
            idx === notes.length - 1 ? 0.068 : 0.048
          );
        }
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
