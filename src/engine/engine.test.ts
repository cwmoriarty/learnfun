import { describe, expect, it } from 'vitest';
import {
  authenticatePictureSequence,
  getBlockedFinalChoices,
  isPalindromicSequence,
  sha256Hex,
  validateNewSequence,
} from './pictureAuth';
import {
  buildFlowWave,
  classifyResponseEffort,
  createInitialDomainSkills,
  updateDomainSkill,
} from './adaptive';
import { analyzeChildProfile, formatClinicianSummaryText } from './psychometrics';
import { createChildProfile } from './storage';
import type { TrialRecord } from '../types/models';

describe('Picture Password Auth (non-palindromic & collision-safe)', () => {
  const salt = 'fam_test_123';

  it('produces standard 64-char SHA-256 hex', () => {
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
  });

  it('rejects palindromes and blocks final picture that would form one', () => {
    expect(isPalindromicSequence(['fox', 'sun', 'sun', 'fox'])).toBe(true);
    expect(isPalindromicSequence(['fox', 'sun', 'moon', 'fox'])).toBe(false);

    const check = validateNewSequence(['fox', 'sun', 'sun', 'fox'], [], salt);
    expect(check.valid).toBe(false);
    expect(check.reason).toBe('palindrome');

    const blocked = getBlockedFinalChoices(['fox', 'sun', 'sun'], [], salt);
    expect(blocked.has('fox')).toBe(true);
    expect(blocked.has('leaf')).toBe(false);
  });

  it('authenticates forward as child and backwards as Parent Mode, and prevents reverse collisions', () => {
    const seq = ['fox', 'leaf', 'boat', 'star'];
    const child = createChildProfile({
      name: 'Milo',
      avatarId: 'fox',
      age: 6,
      pictureSequence: seq,
      familySalt: salt,
    });

    const fwd = authenticatePictureSequence(seq, [child], salt);
    expect(fwd.kind).toBe('child');
    if (fwd.kind === 'child') expect(fwd.profile.name).toBe('Milo');

    const rev = authenticatePictureSequence([...seq].reverse(), [child], salt);
    expect(rev.kind).toBe('parent');
    if (rev.kind === 'parent') expect(rev.profile.name).toBe('Milo');

    // Sibling cannot register either forward OR reverse of Milo's sequence
    expect(validateNewSequence(seq, [child], salt).reason).toBe('collision');
    expect(validateNewSequence([...seq].reverse(), [child], salt).reason).toBe('collision');

    // Blocked final choices prevents sibling from accidentally hitting Milo's reverse
    const blocked = getBlockedFinalChoices(['star', 'boat', 'leaf'], [child], salt);
    expect(blocked.has('fox')).toBe(true);
  });
});

describe('Adaptive 85% Engine & Guessing Detection', () => {
  it('flags rapid wrong clicks as rapid_guess and never advances skill rating', () => {
    const guessClass = classifyResponseEffort({
      rtMs: 320,
      firstMoveMs: 320,
      correct: false,
      attempts: 1,
      minPlausibleMs: 1100,
    });
    expect(guessClass).toBe('rapid_guess');

    const initial = createInitialDomainSkills(6).fluid_reasoning;
    const afterRapid = updateDomainSkill(initial, 4, false, 'rapid_guess', 0);
    expect(afterRapid.rating).toBe(initial.rating);
    expect(afterRapid.trials).toBe(0);
  });

  it('builds a 6-step Flow Wave with easy warm-up, mid-round anchor, and 6 distinct games', () => {
    const child = createChildProfile({
      name: 'Ada',
      avatarId: 'owl',
      age: 7,
      pictureSequence: ['owl', 'moon', 'kite', 'acorn'],
      familySalt: 'fam_wave',
    });
    for (let seed = 0; seed < 20; seed++) {
      const wave = buildFlowWave(child, seed);
      expect(wave).toHaveLength(6);
      expect(wave[0].waveSlot).toBe('warmup');
      expect(wave[3].waveSlot).toBe('anchor');
      expect(wave[4].waveSlot).toBe('peak');
      expect(wave[5].waveSlot).toBe('close');
      expect(new Set(wave.map((s) => s.gameId)).size).toBe(6);
    }
  });
});

describe('2e Psychometric Screening & Flags', () => {
  it('flags asynchronous 2e GAI vs CPI split and rapid guessing cleanly', () => {
    const child = createChildProfile({
      name: 'Nora',
      avatarId: 'turtle',
      age: 6,
      pictureSequence: ['turtle', 'sun', 'train', 'leaf'],
      familySalt: 'fam_psy',
    });
    // High reasoning & spatial, lower working memory & flexibility
    child.domainSkills.fluid_reasoning.rating = 72;
    child.domainSkills.visuospatial.rating = 70;
    child.domainSkills.executive_planning.rating = 60;
    child.domainSkills.working_memory.rating = 30;
    child.domainSkills.cognitive_flexibility.rating = 32;
    child.domainSkills.inhibitory_control.rating = 34;
    child.domainSkills.processing_speed.rating = 34;

    const trials: TrialRecord[] = [];
    for (let i = 0; i < 5; i++) {
      trials.push({
        id: `fr_${i}`,
        profileId: child.id,
        sessionId: 's1',
        sessionMinute: i,
        gameId: 'matrices',
        domain: 'fluid_reasoning',
        difficulty: 7,
        correct: true,
        rtMs: 4200,
        firstMoveMs: 4200,
        attempts: 1,
        hintsUsed: 0,
        guessClass: 'deliberate',
        errorType: 'none',
        timestamp: Date.now(),
      });
      trials.push({
        id: `wm_${i}`,
        profileId: child.id,
        sessionId: 's1',
        sessionMinute: i + 5,
        gameId: 'corsi',
        domain: 'working_memory',
        difficulty: 3,
        correct: i < 2,
        rtMs: 3100,
        firstMoveMs: 1200,
        attempts: 3,
        hintsUsed: 0,
        guessClass: i >= 3 ? 'rapid_guess' : 'deliberate',
        errorType: i >= 2 ? 'order_error' : 'none',
        timestamp: Date.now(),
      });
    }

    const report = analyzeChildProfile(child, trials);
    expect(report.gaiCpiGap).toBeGreaterThanOrEqual(25);
    expect(report.flags.some((f) => f.id === 'split_2e')).toBe(true);
    expect(report.flags.some((f) => f.id === 'gift_fluid')).toBe(true);

    const summary = formatClinicianSummaryText(child, report);
    expect(summary).toContain('Nora');
    expect(summary).toContain('Not a clinical diagnosis');
  });
});
