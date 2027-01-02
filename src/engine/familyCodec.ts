import type {
  AvatarJacketId,
  ChildProfile,
  ChildSettings,
  CognitiveDomain,
  DomainFocusMode,
  DomainSkillState,
  ErrorType,
  FamilySpace,
  GameId,
  GuessClass,
  ThemeId,
  TrialRecord,
  WorldId,
} from '../types/models';
import { ALL_DOMAINS, createInitialDomainSkills } from './adaptive';
import { VALID_WORLD_IDS } from './worlds';
import {
  hashSequence,
  isValidStoredProfileSequence,
} from './pictureAuth';

export const MAX_TRIALS_PER_PROFILE = 1200;
export const MAX_TRIALS_GLOBAL = 4000;

const VALID_THEMES = new Set<ThemeId>(['montessori', 'bauhaus', 'kawaii70s']);
const VALID_JACKETS = new Set<AvatarJacketId>([
  'none',
  'red',
  'blue',
  'yellow',
  'green',
  'purple',
  'pink',
  'stripe',
]);
const VALID_FOCUS_MODES = new Set<DomainFocusMode>([
  'balanced',
  'stretch_strengths',
  'support_working_memory',
  'support_flexibility',
  'support_attention',
]);
const VALID_GAME_IDS = new Set<GameId>([
  'matrices',
  'balance',
  'tower',
  'cardsort',
  'corsi',
  'flanker',
  'inhibition',
  'blocks',
  'sliding',
  'mastermind',
  'sudoku',
  'trails',
  'feelings',
  'perspective',
]);
const VALID_DOMAINS = new Set<CognitiveDomain>(ALL_DOMAINS);
const VALID_GUESS_CLASSES = new Set<GuessClass>([
  'deliberate',
  'uncertain',
  'rapid_guess',
  'lucky_fast',
]);
const VALID_ERROR_TYPES = new Set<ErrorType>([
  'none',
  'perseverative',
  'set_loss',
  'commission',
  'omission',
  'incongruent_interference',
  'excess_moves',
  'rule_violation',
  'distractor_perceptual',
  'constraint_conflict',
  'logical_inconsistency',
  'order_error',
  'incomplete',
]);

export function createDefaultSettings(theme: ThemeId = 'montessori'): ChildSettings {
  return {
    theme,
    allowChildThemeSwitch: true,
    soundEnabled: true,
    voiceNarration: false,
    tapToPlaceMode: true,
    shufflePasswordGrid: false,
    reducedMotion: false,
    sunsetMinutes: 15,
    domainFocus: 'balanced',
  };
}

/**
 * Caps trials fairly per child profile so an active sibling can never evict
 * another child's assessment history, while keeping total storage bounded.
 */
export function capTrialsFairly(
  trials: TrialRecord[],
  perProfileCap = MAX_TRIALS_PER_PROFILE,
  globalCap = MAX_TRIALS_GLOBAL
): TrialRecord[] {
  const counts = new Map<string, number>();
  const keptReversed: TrialRecord[] = [];
  for (let i = trials.length - 1; i >= 0; i--) {
    const t = trials[i];
    const c = counts.get(t.profileId) ?? 0;
    if (c < perProfileCap) {
      counts.set(t.profileId, c + 1);
      keptReversed.push(t);
      if (keptReversed.length >= globalCap) break;
    }
  }
  return keptReversed.reverse();
}

/**
 * Runtime-agnostic validator and sanitizer for FamilySpace JSON payloads.
 * Shared by both the browser/iOS client and the Cloudflare Worker API.
 */
export function importFamilyJson(
  raw: string
): { ok: true; family: FamilySpace } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'string' || raw.length > 5_000_000) {
    return { ok: false, error: 'Backup file is empty or too large.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Backup format not recognized.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !Array.isArray(obj.profiles) || !Array.isArray(obj.trials)) {
    return { ok: false, error: 'Backup is missing profiles or trial records.' };
  }

  const familyId = obj.id.trim() || `fam_${Date.now().toString(36)}`;
  const defaultTheme: ThemeId = VALID_THEMES.has(obj.defaultTheme as ThemeId)
    ? (obj.defaultTheme as ThemeId)
    : 'montessori';

  const profiles: ChildProfile[] = [];
  const seenProfileIds = new Set<string>();
  const reservedHashes = new Set<string>();

  for (const item of obj.profiles) {
    if (!item || typeof item !== 'object') continue;
    const p = item as Record<string, unknown>;
    if (
      typeof p.id !== 'string' ||
      !p.id.trim() ||
      seenProfileIds.has(p.id) ||
      typeof p.name !== 'string' ||
      !Array.isArray(p.pictureSequence) ||
      !p.pictureSequence.every((s): s is string => typeof s === 'string') ||
      !isValidStoredProfileSequence(p.pictureSequence)
    ) {
      return { ok: false, error: 'A child profile in the backup has an invalid ID or picture key.' };
    }

    const seq = p.pictureSequence as string[];

    const forwardHash = hashSequence(seq, familyId);
    const reverseHash = hashSequence([...seq].reverse(), familyId);
    if (reservedHashes.has(forwardHash) || reservedHashes.has(reverseHash)) {
      return { ok: false, error: 'Two profiles in the backup have colliding picture keys.' };
    }
    reservedHashes.add(forwardHash);
    reservedHashes.add(reverseHash);
    seenProfileIds.add(p.id);

    const age =
      typeof p.age === 'number' && Number.isFinite(p.age)
        ? Math.max(4, Math.min(10, Math.round(p.age)))
        : 6;
    const defaults = createDefaultSettings(defaultTheme);
    const rawSettings = (p.settings && typeof p.settings === 'object'
      ? p.settings
      : {}) as Record<string, unknown>;

    const settings: ChildSettings = {
      theme: VALID_THEMES.has(rawSettings.theme as ThemeId)
        ? (rawSettings.theme as ThemeId)
        : defaults.theme,
      allowChildThemeSwitch:
        typeof rawSettings.allowChildThemeSwitch === 'boolean'
          ? rawSettings.allowChildThemeSwitch
          : defaults.allowChildThemeSwitch,
      soundEnabled:
        typeof rawSettings.soundEnabled === 'boolean'
          ? rawSettings.soundEnabled
          : defaults.soundEnabled,
      voiceNarration:
        typeof rawSettings.voiceNarration === 'boolean'
          ? rawSettings.voiceNarration
          : defaults.voiceNarration,
      tapToPlaceMode:
        typeof rawSettings.tapToPlaceMode === 'boolean'
          ? rawSettings.tapToPlaceMode
          : defaults.tapToPlaceMode,
      shufflePasswordGrid:
        typeof rawSettings.shufflePasswordGrid === 'boolean'
          ? rawSettings.shufflePasswordGrid
          : defaults.shufflePasswordGrid,
      reducedMotion:
        typeof rawSettings.reducedMotion === 'boolean'
          ? rawSettings.reducedMotion
          : defaults.reducedMotion,
      sunsetMinutes:
        typeof rawSettings.sunsetMinutes === 'number' &&
        Number.isFinite(rawSettings.sunsetMinutes) &&
        rawSettings.sunsetMinutes >= 0 &&
        rawSettings.sunsetMinutes <= 120
          ? Math.round(rawSettings.sunsetMinutes)
          : defaults.sunsetMinutes,
      domainFocus: VALID_FOCUS_MODES.has(rawSettings.domainFocus as DomainFocusMode)
        ? (rawSettings.domainFocus as DomainFocusMode)
        : defaults.domainFocus,
      parentPinHash:
        typeof rawSettings.parentPinHash === 'string' && /^[a-f0-9]{64}$/.test(rawSettings.parentPinHash)
          ? rawSettings.parentPinHash
          : undefined,
    };

    const baseSkills = createInitialDomainSkills(age);
    const rawSkills = (p.domainSkills && typeof p.domainSkills === 'object'
      ? p.domainSkills
      : {}) as Partial<Record<CognitiveDomain, Partial<DomainSkillState>>>;

    const domainSkills = {} as Record<CognitiveDomain, DomainSkillState>;
    for (const d of ALL_DOMAINS) {
      const s = rawSkills[d];
      domainSkills[d] = {
        rating:
          typeof s?.rating === 'number' && Number.isFinite(s.rating)
            ? Math.max(0, Math.min(100, s.rating))
            : baseSkills[d].rating,
        trials: typeof s?.trials === 'number' && s.trials >= 0 ? Math.floor(s.trials) : 0,
        recentOutcomes: Array.isArray(s?.recentOutcomes)
          ? s.recentOutcomes.filter((x): x is number => x === 0 || x === 1).slice(-12)
          : [],
        missStreak:
          typeof s?.missStreak === 'number' && s.missStreak >= 0 ? Math.floor(s.missStreak) : 0,
        winStreak:
          typeof s?.winStreak === 'number' && s.winStreak >= 0 ? Math.floor(s.winStreak) : 0,
      };
    }

    profiles.push({
      id: p.id,
      name: p.name.trim().slice(0, 32) || 'Player',
      avatarId: typeof p.avatarId === 'string' ? p.avatarId : 'fox',
      jacketId: VALID_JACKETS.has(p.jacketId as AvatarJacketId)
        ? (p.jacketId as AvatarJacketId)
        : undefined,
      activeWorldId: VALID_WORLD_IDS.has(p.activeWorldId as WorldId)
        ? (p.activeWorldId as WorldId)
        : undefined,
      age,
      pictureSequence: seq,
      passwordHash: forwardHash,
      reversePasswordHash: reverseHash,
      settings,
      domainSkills,
      marbleCount:
        typeof p.marbleCount === 'number' && p.marbleCount >= 0 ? Math.floor(p.marbleCount) : 0,
      marblesTowardCapsule:
        typeof p.marblesTowardCapsule === 'number' && p.marblesTowardCapsule >= 0
          ? Math.floor(p.marblesTowardCapsule)
          : 0,
      nextCapsuleThreshold:
        typeof p.nextCapsuleThreshold === 'number' && p.nextCapsuleThreshold >= 3
          ? Math.floor(p.nextCapsuleThreshold)
          : 5,
      wonderShelfIds: (() => {
        const list = Array.isArray(p.wonderShelfIds)
          ? Array.from(new Set(p.wonderShelfIds.filter((id): id is string => typeof id === 'string')))
          : [];
        return list.length > 0 ? list : ['top'];
      })(),
      completedQuestIds: Array.isArray(p.completedQuestIds)
        ? Array.from(
            new Set(
              p.completedQuestIds.filter(
                (id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 48
              )
            )
          )
        : undefined,
      totalDeliberateSolves:
        typeof p.totalDeliberateSolves === 'number' && p.totalDeliberateSolves >= 0
          ? Math.floor(p.totalDeliberateSolves)
          : 0,
      createdAt: typeof p.createdAt === 'number' ? p.createdAt : Date.now(),
      updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : Date.now(),
    });
  }

  const profileIds = new Set(profiles.map((p) => p.id));
  const trials: TrialRecord[] = [];
  for (const item of obj.trials) {
    if (!item || typeof item !== 'object') continue;
    const t = item as Partial<TrialRecord>;
    if (
      typeof t.id === 'string' &&
      typeof t.profileId === 'string' &&
      profileIds.has(t.profileId) &&
      typeof t.gameId === 'string' &&
      VALID_GAME_IDS.has(t.gameId as GameId) &&
      typeof t.domain === 'string' &&
      VALID_DOMAINS.has(t.domain as CognitiveDomain) &&
      typeof t.correct === 'boolean' &&
      typeof t.rtMs === 'number' &&
      Number.isFinite(t.rtMs)
    ) {
      trials.push({
        id: t.id,
        profileId: t.profileId,
        sessionId: typeof t.sessionId === 'string' ? t.sessionId : 'imported',
        sessionMinute:
          typeof t.sessionMinute === 'number' && Number.isFinite(t.sessionMinute)
            ? Math.max(0, Math.floor(t.sessionMinute))
            : 0,
        gameId: t.gameId as GameId,
        domain: t.domain as CognitiveDomain,
        difficulty:
          typeof t.difficulty === 'number' && Number.isFinite(t.difficulty)
            ? Math.max(1, Math.min(10, Math.round(t.difficulty)))
            : 3,
        waveSlot: t.waveSlot,
        correct: t.correct,
        rtMs: Math.max(0, Math.round(t.rtMs)),
        firstMoveMs:
          typeof t.firstMoveMs === 'number' && Number.isFinite(t.firstMoveMs)
            ? Math.max(0, Math.round(t.firstMoveMs))
            : Math.max(0, Math.round(t.rtMs)),
        attempts:
          typeof t.attempts === 'number' && Number.isFinite(t.attempts)
            ? Math.max(1, Math.round(t.attempts))
            : 1,
        hintsUsed:
          typeof t.hintsUsed === 'number' && Number.isFinite(t.hintsUsed)
            ? Math.max(0, Math.round(t.hintsUsed))
            : 0,
        guessClass: VALID_GUESS_CLASSES.has(t.guessClass as GuessClass)
          ? (t.guessClass as GuessClass)
          : 'deliberate',
        errorType: VALID_ERROR_TYPES.has(t.errorType as ErrorType)
          ? (t.errorType as ErrorType)
          : 'none',
        meta: t.meta && typeof t.meta === 'object' && !Array.isArray(t.meta) ? t.meta : undefined,
        timestamp:
          typeof t.timestamp === 'number' && Number.isFinite(t.timestamp)
            ? t.timestamp
            : Date.now(),
      });
    }
  }

  let deletedProfileIds: Record<string, number> | undefined;
  if (obj.deletedProfileIds && typeof obj.deletedProfileIds === 'object' && !Array.isArray(obj.deletedProfileIds)) {
    const cleaned: Record<string, number> = {};
    for (const [k, v] of Object.entries(obj.deletedProfileIds as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0 && !profileIds.has(k)) {
        cleaned[k] = Math.floor(v);
      }
    }
    if (Object.keys(cleaned).length > 0) deletedProfileIds = cleaned;
  }

  const rawSyncCode =
    typeof obj.syncCode === 'string' &&
    /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}(-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}){3}$/.test(
      obj.syncCode.trim().toUpperCase()
    )
      ? obj.syncCode.trim().toUpperCase()
      : undefined;

  const rawFamilyPasscode =
    typeof obj.familyPasscode === 'string' && /^[2-9]\d{2}-\d{4}$/.test(obj.familyPasscode.trim())
      ? obj.familyPasscode.trim()
      : undefined;

  const claimedAt =
    typeof obj.claimedAt === 'number' && Number.isFinite(obj.claimedAt) && obj.claimedAt > 0
      ? Math.floor(obj.claimedAt)
      : undefined;

  const syncRevision =
    typeof obj.syncRevision === 'number' && Number.isFinite(obj.syncRevision) && obj.syncRevision >= 1
      ? Math.floor(obj.syncRevision)
      : undefined;

  const lastSyncedAt =
    typeof obj.lastSyncedAt === 'number' && Number.isFinite(obj.lastSyncedAt) && obj.lastSyncedAt > 0
      ? Math.floor(obj.lastSyncedAt)
      : undefined;

  return {
    ok: true,
    family: {
      id: familyId,
      label: typeof obj.label === 'string' ? obj.label : 'Family Space',
      plan: obj.plan === 'family_monthly' ? 'family_monthly' : 'free',
      defaultTheme,
      profiles,
      trials: capTrialsFairly(trials),
      deletedProfileIds,
      syncCode: rawSyncCode,
      familyPasscode: rawFamilyPasscode,
      claimedAt,
      syncRevision,
      lastSyncedAt,
      createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : Date.now(),
      updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
    },
  };
}
