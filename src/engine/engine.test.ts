import { describe, expect, it } from 'vitest';
import {
  PASSCODE_CATEGORIES,
  PASSWORD_PICTURES,
  authenticatePictureSequence,
  decodePasscodeNumber,
  encodePasscodeNumber,
  formatPasscodeNumberInput,
  generateRandomSequence,
  getBlockedFinalChoices,
  isPalindromicSequence,
  isValidLoginSequence,
  isValidStoredProfileSequence,
  sha256Hex,
  validateNewSequence,
} from './pictureAuth';
import {
  GAME_PRIMARY_DOMAIN,
  buildFlowWave,
  classifyResponseEffort,
  createInitialDomainSkills,
  updateDomainSkill,
} from './adaptive';
import {
  analyzeChildProfile,
  computeHomogeneousExGaussian,
  estimateExGaussianProxy,
  formatClinicianEvaluationReport,
  formatClinicianSummaryText,
} from './psychometrics';
import { WONDER_ITEMS, pickNextWonderItem } from './wonderShelf';
import { generateMatrixPuzzle } from '../games/generators/matricesGen';
import { scrubErrorMessage } from './observability';
import {
  ADVENTURE_WORLDS,
  getHighestUnlockedWorld,
  getUnlockedWorlds,
  resolveActiveWorld,
} from './worlds';
import {
  capTrialsFairly,
  createChildProfile,
  createInitialFamilySpace,
  exportFamilyJson,
  hashParentPin,
  importFamilyJson,
  updateChildProfileDetails,
  verifyParentPin,
} from './storage';
import {
  SYNC_CODE_ALPHABET,
  formatSyncCode,
  isValidSyncCodeFormat,
  mergeFamilySpaces,
  normalizeSyncCode,
  stripSyncSecretsForCloud,
} from './merge';
import {
  formatFamilyPasscode,
  isLegacyChildNumberRange,
  isValidFamilyPasscodeFormat,
  normalizeFamilyPasscode,
} from './familyPasscode';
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

    expect(validateNewSequence(seq, [child], salt).reason).toBe('collision');
    expect(validateNewSequence([...seq].reverse(), [child], salt).reason).toBe('collision');

    const blocked = getBlockedFinalChoices(['star', 'boat', 'leaf'], [child], salt);
    expect(blocked.has('fox')).toBe(true);
  });

  it('edits child profile details and resets picture key while preserving history and hashes', () => {
    const child = createChildProfile({
      name: 'Milo',
      avatarId: 'fox',
      age: 5,
      pictureSequence: ['fox', 'leaf', 'boat', 'star'],
      familySalt: salt,
    });
    child.marbleCount = 14;
    child.wonderShelfIds = ['top', 'abacus'];

    const updated = updateChildProfileDetails(
      child,
      { name: 'Milo B', age: 6, avatarId: 'owl', pictureSequence: ['owl', 'sun', 'kite', 'moon'] },
      salt
    );
    expect(updated.name).toBe('Milo B');
    expect(updated.age).toBe(6);
    expect(updated.marbleCount).toBe(14);
    expect(updated.wonderShelfIds).toEqual(['top', 'abacus']);
    expect(authenticatePictureSequence(['owl', 'sun', 'kite', 'moon'], [updated], salt).kind).toBe('child');
    expect(authenticatePictureSequence(['moon', 'kite', 'sun', 'owl'], [updated], salt).kind).toBe('parent');
    expect(authenticatePictureSequence(['fox', 'leaf', 'boat', 'star'], [updated], salt).kind).toBe('none');
  });

  it('hashes and verifies 4-digit Parent PINs securely', () => {
    const hash = hashParentPin('4829', salt);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(verifyParentPin('4829', hash, salt)).toBe(true);
    expect(verifyParentPin('4828', hash, salt)).toBe(false);
    expect(verifyParentPin('0000', undefined, salt)).toBe(true);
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

  it('caps warmup/anchor easy wins so below-tier items do not inflate skill rating', () => {
    const skill = {
      rating: 60,
      trials: 5,
      recentOutcomes: [1, 1, 1, 1, 1],
      missStreak: 0,
      winStreak: 3,
    };
    const afterEasy = updateDomainSkill(skill, 4, true, 'deliberate', 0); // tier 4 = current 6 - 2
    expect(afterEasy.rating - skill.rating).toBeLessThanOrEqual(1.1);
  });

  it('builds a 6-step Flow Wave with 6 distinct games and exact matching domains', () => {
    const child = createChildProfile({
      name: 'Ada',
      avatarId: 'owl',
      age: 7,
      pictureSequence: ['owl', 'moon', 'kite', 'acorn'],
      familySalt: 'fam_wave',
    });
    for (let seed = 0; seed < 40; seed++) {
      const wave = buildFlowWave(child, seed);
      expect(wave).toHaveLength(6);
      expect(wave[0].waveSlot).toBe('warmup');
      expect(wave[3].waveSlot).toBe('anchor');
      expect(wave[4].waveSlot).toBe('peak');
      expect(wave[5].waveSlot).toBe('close');
      expect(new Set(wave.map((s) => s.gameId)).size).toBe(6);
      for (const step of wave) {
        // Every step's domain matches the chosen game's true cognitive domain (or visuospatial for sliding)
        const expectedDomain = GAME_PRIMARY_DOMAIN[step.gameId];
        const validDomain =
          step.domain === expectedDomain ||
          (step.gameId === 'sliding' && step.domain === 'visuospatial');
        expect(validDomain).toBe(true);
      }
    }
  });
});

describe('Backup Import Validation & Fair Per-Sibling Trial Capping', () => {
  it('round-trips a valid family backup and rejects malformed or colliding backups', () => {
    const fam = createInitialFamilySpace();
    const child = createChildProfile({
      name: 'Leo',
      avatarId: 'whale',
      age: 8,
      pictureSequence: ['whale', 'sun', 'train', 'acorn'],
      familySalt: fam.id,
    });
    fam.profiles.push(child);

    const exported = exportFamilyJson(fam);
    const restored = importFamilyJson(exported);
    expect(restored.ok).toBe(true);
    if (restored.ok) {
      expect(restored.family.profiles).toHaveLength(1);
      expect(restored.family.profiles[0].name).toBe('Leo');
    }

    // Reject invalid JSON
    expect(importFamilyJson('{bad json').ok).toBe(false);

    // Reject palindrome picture key
    const badPal = JSON.parse(exported);
    badPal.profiles[0].pictureSequence = ['sun', 'leaf', 'leaf', 'sun'];
    expect(importFamilyJson(JSON.stringify(badPal)).ok).toBe(false);

    // Reject unknown picture ID
    const badPic = JSON.parse(exported);
    badPic.profiles[0].pictureSequence = ['unicorn', 'leaf', 'boat', 'star'];
    expect(importFamilyJson(JSON.stringify(badPic)).ok).toBe(false);

    // Reject reverse collision between two siblings
    const badCollision = JSON.parse(exported);
    badCollision.profiles.push({
      ...badCollision.profiles[0],
      id: 'child_sibling',
      name: 'Sam',
      pictureSequence: ['acorn', 'train', 'sun', 'whale'],
    });
    expect(importFamilyJson(JSON.stringify(badCollision)).ok).toBe(false);
  });

  it('caps trials fairly per child profile so an active sibling cannot evict another child', () => {
    const makeTrial = (profileId: string, i: number): TrialRecord => ({
      id: `${profileId}_${i}`,
      profileId,
      sessionId: 's1',
      sessionMinute: 1,
      gameId: 'matrices',
      domain: 'fluid_reasoning',
      difficulty: 3,
      correct: true,
      rtMs: 3000,
      firstMoveMs: 3000,
      attempts: 1,
      hintsUsed: 0,
      guessClass: 'deliberate',
      errorType: 'none',
      timestamp: i,
    });
    const trials: TrialRecord[] = [
      ...Array.from({ length: 10 }, (_, i) => makeTrial('child_quiet', i)),
      ...Array.from({ length: 200 }, (_, i) => makeTrial('child_active', i + 10)),
    ];
    const capped = capTrialsFairly(trials, 50, 100);
    expect(capped.filter((t) => t.profileId === 'child_quiet')).toHaveLength(10);
    expect(capped.filter((t) => t.profileId === 'child_active')).toHaveLength(50);
  });
});

describe('2e Psychometric Screening, Clinical Metrics & Flags', () => {
  it('flags asynchronous 2e GAI vs CPI split, extracts clinical task metrics, and formats summary', () => {
    const child = createChildProfile({
      name: 'Nora',
      avatarId: 'turtle',
      age: 6,
      pictureSequence: ['turtle', 'sun', 'train', 'leaf'],
      familySalt: 'fam_psy',
    });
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
        sessionId: i < 2 ? 's1' : 's2',
        sessionMinute: i,
        gameId: 'balance',
        domain: 'fluid_reasoning',
        difficulty: 7,
        correct: true,
        rtMs: 4200,
        firstMoveMs: 4200,
        attempts: 1,
        hintsUsed: 0,
        guessClass: 'deliberate',
        errorType: 'none',
        meta: { sieglerStage: 'rule_3_conflict' },
        timestamp: 1000 + i * 100,
      });
      trials.push({
        id: `wm_${i}`,
        profileId: child.id,
        sessionId: i < 2 ? 's1' : 's2',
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
        meta: { span: i === 0 ? 4 : 3, backward: i === 1 },
        timestamp: 2000 + i * 100,
      });
    }

    const report = analyzeChildProfile(child, trials);
    expect(report.gaiCpiGap).toBeGreaterThanOrEqual(25);
    expect(report.flags.some((f) => f.id === 'split_2e')).toBe(true);
    expect(report.flags.some((f) => f.id === 'gift_fluid')).toBe(true);
    expect(report.clinicalMetrics.corsiForwardMax).toBe(4);
    expect(report.clinicalMetrics.corsiBackwardMax).toBe(3);
    expect(report.clinicalMetrics.sieglerHighestStage).toBe('Rule III (Conflict)');
    expect(report.sessionTrend).toHaveLength(2);

    const summary = formatClinicianSummaryText(child, report);
    expect(summary).toContain('Nora');
    expect(summary).toContain('Corsi Forward max span: 4');
    expect(summary).toContain('Not a clinical diagnosis');
  });
});

describe('Cloudflare D1 Family Sync & Conflict-Free Merge', () => {
  it('validates, normalizes, and formats 16-character Family Sync Codes and strips secrets for cloud', () => {
    expect(isValidSyncCodeFormat('K7MP-4WQX-9RBN-2TVJ')).toBe(true);
    expect(isValidSyncCodeFormat('k7mp4wqx9rbn2tvj')).toBe(true);
    expect(formatSyncCode('k7mp4wqx9rbn2tvj')).toBe('K7MP-4WQX-9RBN-2TVJ');
    expect(normalizeSyncCode('k7mp-4wqx-9rbn-2tvj')).toBe('K7MP4WQX9RBN2TVJ');
    // Rejects ambiguous 0/O/1/I and wrong lengths
    expect(isValidSyncCodeFormat('0000-1111-OOOO-IIII')).toBe(false);
    expect(isValidSyncCodeFormat('SHORT')).toBe(false);

    const fam = createInitialFamilySpace();
    fam.syncCode = 'K7MP-4WQX-9RBN-2TVJ';
    fam.syncRevision = 3;
    fam.lastSyncedAt = 123456;
    const stripped = stripSyncSecretsForCloud(fam);
    expect(stripped.syncCode).toBeUndefined();
    expect(stripped.syncRevision).toBeUndefined();
    expect(stripped.lastSyncedAt).toBeUndefined();
  });

  it('merges offline iPad + Web trials, monotonic progress, profile tombstones, and re-salts picture keys', () => {
    const ipad = createInitialFamilySpace();
    ipad.id = 'fam_ipad';
    ipad.updatedAt = 2000;
    const miloIpad = createChildProfile({
      name: 'Milo',
      avatarId: 'dragon',
      age: 6,
      pictureSequence: ['fox', 'sun', 'train', 'star'],
      familySalt: ipad.id,
    });
    miloIpad.id = 'child_milo';
    miloIpad.marbleCount = 8;
    miloIpad.wonderShelfIds = ['top', 'abacus'];
    miloIpad.updatedAt = 2000;
    miloIpad.domainSkills.fluid_reasoning.trials = 4;
    miloIpad.domainSkills.fluid_reasoning.rating = 58;

    const deletedChild = createChildProfile({
      name: 'Temp',
      avatarId: 'owl',
      age: 5,
      pictureSequence: ['owl', 'leaf', 'boat', 'moon'],
      familySalt: ipad.id,
    });
    deletedChild.id = 'child_deleted';
    deletedChild.updatedAt = 1500;

    ipad.profiles = [miloIpad, deletedChild];
    ipad.trials = [
      {
        id: 'trial_ipad_1',
        profileId: 'child_milo',
        sessionId: 's_ipad',
        sessionMinute: 1,
        gameId: 'matrices',
        domain: 'fluid_reasoning',
        difficulty: 4,
        correct: true,
        rtMs: 3200,
        firstMoveMs: 3200,
        attempts: 1,
        hintsUsed: 0,
        guessClass: 'deliberate',
        errorType: 'none',
        timestamp: 2001,
      },
    ];

    const web = createInitialFamilySpace();
    web.id = 'fam_web_canonical';
    web.updatedAt = 2500;
    const miloWeb = createChildProfile({
      name: 'Milo',
      avatarId: 'dragon',
      age: 6,
      pictureSequence: ['fox', 'sun', 'train', 'star'],
      familySalt: web.id,
    });
    miloWeb.id = 'child_milo';
    miloWeb.settings.theme = 'kawaii70s';
    miloWeb.marbleCount = 5;
    miloWeb.wonderShelfIds = ['top', 'bell'];
    miloWeb.updatedAt = 2500;
    miloWeb.domainSkills.fluid_reasoning.trials = 2;
    miloWeb.domainSkills.fluid_reasoning.rating = 50;

    const hanaWeb = createChildProfile({
      name: 'Hana',
      avatarId: 'fox',
      age: 7,
      pictureSequence: ['acorn', 'tulip', 'kite', 'whale'],
      familySalt: web.id,
    });
    hanaWeb.id = 'child_hana';
    hanaWeb.updatedAt = 2400;

    web.profiles = [miloWeb, hanaWeb];
    web.deletedProfileIds = { child_deleted: 2600 };
    web.trials = [
      {
        id: 'trial_web_1',
        profileId: 'child_milo',
        sessionId: 's_web',
        sessionMinute: 1,
        gameId: 'balance',
        domain: 'fluid_reasoning',
        difficulty: 4,
        correct: true,
        rtMs: 4100,
        firstMoveMs: 4100,
        attempts: 1,
        hintsUsed: 0,
        guessClass: 'deliberate',
        errorType: 'none',
        timestamp: 2501,
      },
    ];

    const merged = mergeFamilySpaces(ipad, web);
    expect(merged.id).toBe('fam_web_canonical');
    // Tombstone respected: child_deleted stays removed
    expect(merged.profiles.map((p) => p.id).sort()).toEqual(['child_hana', 'child_milo']);
    // Both offline trials preserved
    expect(merged.trials.map((t) => t.id)).toEqual(['trial_ipad_1', 'trial_web_1']);

    const mergedMilo = merged.profiles.find((p) => p.id === 'child_milo')!;
    // Newer web settings kept, higher iPad marbles/skill kept, Wonder Shelf unioned
    expect(mergedMilo.settings.theme).toBe('kawaii70s');
    expect(mergedMilo.marbleCount).toBe(8);
    expect(mergedMilo.domainSkills.fluid_reasoning.rating).toBe(58);
    expect(mergedMilo.wonderShelfIds.sort()).toEqual(['abacus', 'bell', 'top']);

    // Picture passwords authenticate cleanly under canonical family salt
    expect(
      authenticatePictureSequence(['fox', 'sun', 'train', 'star'], merged.profiles, merged.id).kind
    ).toBe('child');
    expect(
      authenticatePictureSequence(['star', 'train', 'sun', 'fox'], merged.profiles, merged.id).kind
    ).toBe('parent');
  });

  it('validates every character in SYNC_CODE_ALPHABET including L and generates valid random picture keys', () => {
    expect(SYNC_CODE_ALPHABET).toHaveLength(32);
    const firstHalf = SYNC_CODE_ALPHABET.slice(0, 16);
    const secondHalf = SYNC_CODE_ALPHABET.slice(16, 32);
    expect(isValidSyncCodeFormat(formatSyncCode(firstHalf))).toBe(true);
    expect(isValidSyncCodeFormat(formatSyncCode(secondHalf))).toBe(true);
    expect(normalizeSyncCode(formatSyncCode(secondHalf))).toBe(secondHalf);

    const fam = createInitialFamilySpace();
    for (let i = 0; i < 20; i++) {
      const seq = generateRandomSequence(fam.profiles, fam.id);
      expect(seq).toHaveLength(5);
      expect(validateNewSequence(seq, fam.profiles, fam.id).valid).toBe(true);
    }
  });

  it('supports 5-step ST Math category passcodes (16^5) and preserves legacy 4-picture accounts', () => {
    expect(PASSCODE_CATEGORIES).toHaveLength(5);
    for (const cat of PASSCODE_CATEGORIES) {
      expect(cat.items).toHaveLength(16);
    }

    const fam = createInitialFamilySpace();
    const v2Seq = ['an_fox', 'fd_pizza', 'vh_rocket', 'lt_m', 'cl_crown'];
    const v1Seq = ['acorn', 'fox', 'boat', 'star'];

    expect(isValidStoredProfileSequence(v2Seq)).toBe(true);
    expect(isValidStoredProfileSequence(v1Seq)).toBe(true);
    expect(isValidLoginSequence([...v2Seq].reverse())).toBe(true);
    // Out-of-order categories rejected
    expect(isValidStoredProfileSequence(['fd_pizza', 'an_fox', 'vh_rocket', 'lt_m', 'cl_crown'])).toBe(false);

    const v2Child = createChildProfile({
      name: 'Kiko',
      avatarId: 'fox',
      age: 7,
      pictureSequence: v2Seq,
      familySalt: fam.id,
    });
    const v1Child = createChildProfile({
      name: 'Milo',
      avatarId: 'raccoon',
      age: 6,
      pictureSequence: v1Seq,
      familySalt: fam.id,
    });
    fam.profiles.push(v1Child, v2Child);

    // Both v1 and v2 round-trip through JSON backup & authenticate forward + reverse
    const restored = importFamilyJson(exportFamilyJson(fam));
    expect(restored.ok).toBe(true);
    if (restored.ok) {
      expect(restored.family.profiles).toHaveLength(2);
      expect(authenticatePictureSequence(v2Seq, restored.family.profiles, restored.family.id)).toMatchObject({
        kind: 'child',
        profile: { name: 'Kiko' },
      });
      expect(authenticatePictureSequence([...v2Seq].reverse(), restored.family.profiles, restored.family.id)).toMatchObject({
        kind: 'parent',
        profile: { name: 'Kiko' },
      });
      expect(authenticatePictureSequence(v1Seq, restored.family.profiles, restored.family.id)).toMatchObject({
        kind: 'child',
        profile: { name: 'Milo' },
      });
      expect(authenticatePictureSequence([...v1Seq].reverse(), restored.family.profiles, restored.family.id)).toMatchObject({
        kind: 'parent',
        profile: { name: 'Milo' },
      });
    }
  });

  it('bijectively encodes and decodes 7-digit passcode numbers across the full 16^5 space', () => {
    const first = PASSCODE_CATEGORIES.map((c) => c.items[0].id);
    const last = PASSCODE_CATEGORIES.map((c) => c.items[15].id);
    expect(encodePasscodeNumber(first)).toBe('000-0000');
    expect(encodePasscodeNumber(last)).toBe('104-8575');
    expect(decodePasscodeNumber('000-0000')).toEqual(first);
    expect(decodePasscodeNumber('1048575')).toEqual(last);
    expect(decodePasscodeNumber('104-8576')).toBeNull();
    expect(formatPasscodeNumberInput('0428195')).toBe('042-8195');

    const sample = ['an_fox', 'fd_pizza', 'vh_rocket', 'lt_m', 'cl_crown'];
    const num = encodePasscodeNumber(sample)!;
    expect(num).toMatch(/^\d{3}-\d{4}$/);
    expect(decodePasscodeNumber(num)).toEqual(sample);
  });

  it('freezes production passcode IDs, index order, and golden encodings for forward compatibility', () => {
    // Frozen legacy v1 IDs (never rename or remove)
    expect(PASSWORD_PICTURES.map((p) => p.id)).toEqual([
      'acorn', 'leaf', 'tulip', 'mushroom',
      'fox', 'owl', 'turtle', 'whale',
      'boat', 'kite', 'train', 'lantern',
      'sun', 'moon', 'cloud', 'star',
    ]);

    // Frozen production v2 5-category IDs & indices (7-digit passcode numbers depend on exact order)
    expect(PASSCODE_CATEGORIES.map((c) => c.id)).toEqual([
      'animal', 'food', 'vehicle', 'letter', 'clothing',
    ]);
    expect(PASSCODE_CATEGORIES[0].items.map((i) => i.id)).toEqual([
      'an_fox', 'an_cat', 'an_dog', 'an_bear', 'an_rabbit', 'an_owl', 'an_frog', 'an_whale',
      'an_penguin', 'an_turtle', 'an_lion', 'an_panda', 'an_duck', 'an_bee', 'an_octopus', 'an_dino',
    ]);
    expect(PASSCODE_CATEGORIES[1].items.map((i) => i.id)).toEqual([
      'fd_apple', 'fd_banana', 'fd_berry', 'fd_pizza', 'fd_cake', 'fd_donut', 'fd_icecream', 'fd_cookie',
      'fd_carrot', 'fd_cheese', 'fd_egg', 'fd_bread', 'fd_corn', 'fd_melon', 'fd_pretzel', 'fd_cherry',
    ]);
    expect(PASSCODE_CATEGORIES[2].items.map((i) => i.id)).toEqual([
      'vh_car', 'vh_bus', 'vh_train', 'vh_boat', 'vh_plane', 'vh_rocket', 'vh_bike', 'vh_truck',
      'vh_heli', 'vh_sub', 'vh_balloon', 'vh_tractor', 'vh_scooter', 'vh_ship', 'vh_blimp', 'vh_sled',
    ]);
    expect(PASSCODE_CATEGORIES[3].items.map((i) => i.id)).toEqual([
      'lt_a', 'lt_b', 'lt_c', 'lt_d', 'lt_e', 'lt_f', 'lt_g', 'lt_h',
      'lt_k', 'lt_m', 'lt_n', 'lt_p', 'lt_r', 'lt_s', 'lt_t', 'lt_w',
    ]);
    expect(PASSCODE_CATEGORIES[4].items.map((i) => i.id)).toEqual([
      'cl_hat', 'cl_crown', 'cl_boot', 'cl_sock', 'cl_coat', 'cl_shirt', 'cl_dress', 'cl_scarf',
      'cl_mitten', 'cl_glasses', 'cl_cap', 'cl_shorts', 'cl_bow', 'cl_bag', 'cl_cape', 'cl_beanie',
    ]);

    // Frozen golden 7-digit encoding & SHA-256 hash stability
    const goldenSeq = ['an_fox', 'fd_pizza', 'vh_rocket', 'lt_m', 'cl_crown'];
    expect(encodePasscodeNumber(goldenSeq)).toBe('001-3713');
    expect(decodePasscodeNumber('001-3713')).toEqual(goldenSeq);
    expect(sha256Hex(`learnfun-global-passcode-v1::${goldenSeq.join('>')}`)).toBe(
      '6e30b5cfe322fe7f5076f08961638b9b5a1daffbb73eecd43a16014b88857c3a'
    );
  });

  it('computes Ex-Gaussian IIV parameters, clinical review packets, world unlocks, and zero-PII scrubbing', () => {
    const steady = estimateExGaussianProxy([1800, 1950, 2050, 1900, 2100, 1850, 2000, 1920, 2020, 1880, 1960, 2040]);
    expect(steady.sampleSize).toBe(12);
    expect(steady.interpretation).toBe('steady');

    const variable = estimateExGaussianProxy([1200, 1300, 1250, 1400, 1350, 1280, 5800, 7200, 1320, 6400, 1290, 8100]);
    expect(variable.tauMs).toBeGreaterThan(1000);
    expect(variable.interpretation).toBe('elevated_tail_lapses');

    expect(ADVENTURE_WORLDS).toHaveLength(6);
    expect(getHighestUnlockedWorld(0).id).toBe('meadow');
    expect(getHighestUnlockedWorld(14).id).toBe('island');
    expect(getHighestUnlockedWorld(30).id).toBe('ice_cave');
    expect(getHighestUnlockedWorld(74).id).toBe('observatory');
    expect(getUnlockedWorlds(140)).toHaveLength(6);
    expect(resolveActiveWorld('ice_cave', 74).id).toBe('ice_cave');
    expect(resolveActiveWorld('starlight', 14).id).toBe('island');

    const scrubbed = scrubErrorMessage(
      'Sync failed for parent@example.com code ABCD-EFGH-2345-6789 pin 042-8195 Bearer SECRET123'
    );
    expect(scrubbed).not.toContain('parent@example.com');
    expect(scrubbed).not.toContain('ABCD-EFGH-2345-6789');
    expect(scrubbed).not.toContain('042-8195');
    expect(scrubbed).not.toContain('SECRET123');

    const salt = 'fam_clinical_test';
    const child = createChildProfile({
      name: 'Aoife',
      avatarId: 'dragon',
      jacketId: 'purple',
      age: 7,
      pictureSequence: ['an_fox', 'fd_pizza', 'vh_rocket', 'lt_m', 'cl_crown'],
      familySalt: salt,
    });
    expect(child.wonderShelfIds).toEqual(['top']);
    const report = analyzeChildProfile(child, []);
    expect(report.domains).toHaveLength(8);
    expect(report.domains.some((d) => d.domain === 'social_emotional')).toBe(true);
    const md = formatClinicianEvaluationReport(child, report);
    expect(md).toContain('Normative Scope & Limitation Disclosure');
    expect(md).toContain('Expert Reviewer Evaluation Rubric');
    expect(md).toContain('Feelings & Perspective');
  });

  it('prevents cross-game RT pooling bias in Ex-Gaussian IIV, tracks SEL metrics, preserves 30 toys & Co-Play quests', () => {
    const fam = createInitialFamilySpace();
    const youngChild = createChildProfile({
      name: 'Rowan',
      avatarId: 'dragon',
      age: 5,
      pictureSequence: ['an_dino', 'fd_pizza', 'vh_rocket', 'lt_r', 'cl_cape'],
      familySalt: fam.id,
    });
    // Pre-readers (ages 4-6) start with calm voice cues enabled by default
    expect(youngChild.settings.voiceNarration).toBe(true);
    youngChild.completedQuestIds = ['meadow:0'];
    fam.profiles.push(youngChild);

    // Steady ~650ms Flanker trials mixed with steady ~24,000ms Sudoku trials MUST NOT trigger false ADHD lapse flag!
    const mixedSteadyTrials: TrialRecord[] = [];
    for (let i = 0; i < 6; i++) {
      mixedSteadyTrials.push({
        id: `fl_${i}`,
        profileId: youngChild.id,
        sessionId: 's_mix',
        sessionMinute: 1,
        gameId: 'flanker',
        domain: 'inhibitory_control',
        difficulty: 3,
        correct: true,
        rtMs: 620 + (i % 3) * 35,
        firstMoveMs: 620 + (i % 3) * 35,
        attempts: 1,
        hintsUsed: 0,
        guessClass: 'deliberate',
        errorType: 'none',
        timestamp: 1000 + i * 10,
      });
      mixedSteadyTrials.push({
        id: `su_${i}`,
        profileId: youngChild.id,
        sessionId: 's_mix',
        sessionMinute: 3,
        gameId: 'sudoku',
        domain: 'fluid_reasoning',
        difficulty: 4,
        correct: true,
        rtMs: 23_000 + (i % 3) * 900,
        firstMoveMs: 3200,
        attempts: 1,
        hintsUsed: 0,
        guessClass: 'deliberate',
        errorType: 'none',
        timestamp: 2000 + i * 10,
      });
    }
    // Add SEL trials (interoception + regulation + ToM)
    mixedSteadyTrials.push(
      {
        id: 'sel_1',
        profileId: youngChild.id,
        sessionId: 's_mix',
        sessionMinute: 4,
        gameId: 'feelings',
        domain: 'social_emotional',
        difficulty: 3,
        correct: true,
        rtMs: 4200,
        firstMoveMs: 4200,
        attempts: 1,
        hintsUsed: 0,
        guessClass: 'deliberate',
        errorType: 'none',
        meta: { category: 'interoception' },
        timestamp: 3000,
      },
      {
        id: 'sel_2',
        profileId: youngChild.id,
        sessionId: 's_mix',
        sessionMinute: 5,
        gameId: 'perspective',
        domain: 'social_emotional',
        difficulty: 5,
        correct: true,
        rtMs: 5100,
        firstMoveMs: 5100,
        attempts: 1,
        hintsUsed: 0,
        guessClass: 'deliberate',
        errorType: 'none',
        meta: { tomStage: 'false_belief' },
        timestamp: 3100,
      }
    );

    const eg = computeHomogeneousExGaussian(mixedSteadyTrials);
    expect(eg.basis).toBe('normalized_effortful');
    expect(eg.interpretation).toBe('steady');
    expect(eg.iivCvPct).toBeLessThan(20);

    const report = analyzeChildProfile(youngChild, mixedSteadyTrials);
    expect(report.flags.some((f) => f.id === 'rt_variability')).toBe(false);
    expect(report.clinicalMetrics.selInteroceptionPct).toBe(100);
    expect(report.clinicalMetrics.selTheoryOfMindPct).toBe(100);
    expect(report.clinicalMetrics.selHighestToMStage).toBe('False Belief');

    // Wonder Shelf expanded cleanly to 30 toys while keeping all 18 original IDs intact
    expect(WONDER_ITEMS).toHaveLength(30);
    expect(WONDER_ITEMS.slice(0, 3).map((w) => w.id)).toEqual(['top', 'crane', 'pendulum']);
    expect(pickNextWonderItem(WONDER_ITEMS.map((w) => w.id), 42)).toBeNull();

    // completedQuestIds survives backup export/import & merge union
    const restored = importFamilyJson(exportFamilyJson(fam));
    expect(restored.ok).toBe(true);
    if (restored.ok) {
      expect(restored.family.profiles[0].completedQuestIds).toEqual(['meadow:0']);
      const secondCopy = {
        ...restored.family,
        profiles: [
          { ...restored.family.profiles[0], completedQuestIds: ['meadow:1'], updatedAt: Date.now() + 10 },
        ],
      };
      const merged = mergeFamilySpaces(restored.family, secondCopy);
      expect(merged.profiles[0].completedQuestIds?.sort()).toEqual(['meadow:0', 'meadow:1']);
    }

    // Matrix difficulty progression is strictly monotonic: 2x2 for tiers 1-4, 3x3 for tiers 5-10
    expect(generateMatrixPuzzle(4, 17).size).toBe(2);
    expect(generateMatrixPuzzle(5, 17).size).toBe(3);
    expect(generateMatrixPuzzle(10, 17).size).toBe(3);
  });

  it('validates grown-up 7-digit Family Passcodes (200-0000..999-9999) disjoint from child numbers and preserves claimedAt in codec/merge', () => {
    expect(formatFamilyPasscode('4829104')).toBe('482-9104');
    expect(normalizeFamilyPasscode('482-9104')).toBe('4829104');
    expect(isValidFamilyPasscodeFormat('200-0000')).toBe(true);
    expect(isValidFamilyPasscodeFormat('999-9999')).toBe(true);
    expect(isValidFamilyPasscodeFormat('104-8575')).toBe(false);
    expect(isValidFamilyPasscodeFormat('000-0000')).toBe(false);
    expect(isLegacyChildNumberRange('001-3713')).toBe(true);
    expect(isLegacyChildNumberRange('104-8575')).toBe(true);
    expect(isLegacyChildNumberRange('200-0000')).toBe(false);

    const fam = createInitialFamilySpace();
    fam.familyPasscode = '583-4219';
    fam.claimedAt = 1798850000000;
    const stripped = stripSyncSecretsForCloud(fam);
    expect(stripped.familyPasscode).toBeUndefined();
    expect(stripped.claimedAt).toBe(1798850000000);

    const roundTripped = importFamilyJson(exportFamilyJson(fam));
    expect(roundTripped.ok).toBe(true);
    if (roundTripped.ok) {
      expect(roundTripped.family.familyPasscode).toBe('583-4219');
      expect(roundTripped.family.claimedAt).toBe(1798850000000);
    }
  });
});
