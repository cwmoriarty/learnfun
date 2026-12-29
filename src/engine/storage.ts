import type {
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
} from '../types/models';
import { ALL_DOMAINS, createInitialDomainSkills } from './adaptive';
import {
  PASSWORD_LENGTH,
  PASSWORD_PICTURES,
  hashSequence,
  isPalindromicSequence,
  sha256Hex,
} from './pictureAuth';

const STORAGE_KEY = 'learnfun.familySpace.v1';
const DB_NAME = 'learnfun_offline_db';
const STORE_NAME = 'family';
const MAX_TRIALS_PER_PROFILE = 1200;
const MAX_TRIALS_GLOBAL = 4000;

const VALID_THEMES = new Set<ThemeId>(['montessori', 'bauhaus', 'kawaii70s']);
const VALID_PICTURE_IDS = new Set<string>(PASSWORD_PICTURES.map((p) => p.id));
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

export interface CloudSyncAdapter {
  isConfigured: () => boolean;
  pushFamilySpace: (space: FamilySpace) => Promise<void>;
  pullFamilySpace: (familyId: string) => Promise<FamilySpace | null>;
}

/**
 * Default local-only no-op adapter. When Firebase environment config is added,
 * a Firestore adapter plugs in cleanly without changing any app component.
 */
export const cloudSyncAdapter: CloudSyncAdapter = {
  isConfigured: () => false,
  pushFamilySpace: async () => {},
  pullFamilySpace: async () => null,
};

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

export function hashParentPin(pin: string, familySalt: string): string {
  return sha256Hex(`pin::${familySalt}::${pin.trim()}`);
}

export function verifyParentPin(
  pin: string,
  expectedHash: string | undefined,
  familySalt: string
): boolean {
  if (!expectedHash) return true;
  return hashParentPin(pin, familySalt) === expectedHash;
}

export function createChildProfile(params: {
  name: string;
  avatarId: string;
  age: number;
  pictureSequence: string[];
  familySalt: string;
  theme?: ThemeId;
}): ChildProfile {
  const now = Date.now();
  const id = `child_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const forward = params.pictureSequence;
  const reverse = [...forward].reverse();

  return {
    id,
    name: params.name.trim(),
    avatarId: params.avatarId,
    age: Math.max(4, Math.min(10, Math.round(params.age))),
    pictureSequence: forward,
    passwordHash: hashSequence(forward, params.familySalt),
    reversePasswordHash: hashSequence(reverse, params.familySalt),
    settings: createDefaultSettings(params.theme ?? 'montessori'),
    domainSkills: createInitialDomainSkills(params.age),
    marbleCount: 0,
    marblesTowardCapsule: 0,
    nextCapsuleThreshold: 5,
    wonderShelfIds: [],
    totalDeliberateSolves: 0,
    createdAt: now,
    updatedAt: now,
  };
}

export function updateChildProfileDetails(
  profile: ChildProfile,
  updates: {
    name?: string;
    avatarId?: string;
    age?: number;
    pictureSequence?: string[];
  },
  familySalt: string
): ChildProfile {
  const nextSeq = updates.pictureSequence ?? profile.pictureSequence;
  const nextAge =
    updates.age !== undefined ? Math.max(4, Math.min(10, Math.round(updates.age))) : profile.age;

  return {
    ...profile,
    name: updates.name !== undefined ? updates.name.trim() || profile.name : profile.name,
    avatarId: updates.avatarId ?? profile.avatarId,
    age: nextAge,
    pictureSequence: nextSeq,
    passwordHash: hashSequence(nextSeq, familySalt),
    reversePasswordHash: hashSequence([...nextSeq].reverse(), familySalt),
    updatedAt: Date.now(),
  };
}

/**
 * Caps trials fairly per child profile so an active sibling can never evict
 * another child's assessment history, while keeping total local storage bounded.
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

export function createInitialFamilySpace(unpersisted = false): FamilySpace {
  const now = Date.now();
  const id = `fam_${now.toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  return {
    id,
    label: 'Family Space',
    plan: 'free',
    defaultTheme: 'montessori',
    profiles: [],
    trials: [],
    createdAt: now,
    // updatedAt = 0 marks an unpersisted cold-start placeholder so IndexedDB hydration wins
    updatedAt: unpersisted ? 0 : now,
  };
}

// Single shared IndexedDB connection + serialized write queue (prevents handle leaks & out-of-order commits)
let cachedDbPromise: Promise<IDBDatabase | null> | null = null;
let idbWriteQueue: Promise<void> = Promise.resolve();

function openDbOnce(timeoutMs = 1400): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(db);
    };

    const timer = window.setTimeout(() => finish(null), timeoutMs);

    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          cachedDbPromise = null;
        };
        db.onclose = () => {
          cachedDbPromise = null;
        };
        finish(db);
      };
      req.onerror = () => finish(null);
      req.onblocked = () => finish(null);
    } catch {
      finish(null);
    }
  });
}

async function getDb(): Promise<IDBDatabase | null> {
  if (!cachedDbPromise) {
    cachedDbPromise = openDbOnce(1400).then((db) => {
      if (db) return db;
      // Single cold-start retry for iOS WKWebView IndexedDB warm-up
      return openDbOnce(1600).then((retryDb) => {
        if (!retryDb) cachedDbPromise = null;
        return retryDb;
      });
    });
  }
  return cachedDbPromise;
}

function parseNativeBackup(): FamilySpace | null {
  if (typeof window === 'undefined' || !window.__LEARNFUN_NATIVE_BACKUP__) return null;
  const res = importFamilyJson(window.__LEARNFUN_NATIVE_BACKUP__);
  return res.ok ? res.family : null;
}

/**
 * Loads the newest available FamilySpace synchronously from localStorage or
 * iOS native Application Support backup. Does NOT overwrite IndexedDB on empty
 * boot so `hydrateFamilySpaceFromIdb()` can recover after localStorage eviction.
 */
export function loadFamilySpaceSync(): FamilySpace {
  let localSpace: FamilySpace | null = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = importFamilyJson(raw);
      if (parsed.ok) {
        localSpace = parsed.family;
      }
    }
  } catch {
    // Fallback below
  }

  const nativeSpace = parseNativeBackup();
  if (nativeSpace && (!localSpace || nativeSpace.updatedAt > localSpace.updatedAt)) {
    return nativeSpace;
  }
  if (localSpace) {
    return localSpace;
  }

  // Return an unpersisted placeholder (updatedAt = 0) so async IDB recovery can hydrate cleanly
  return createInitialFamilySpace(true);
}

/**
 * Hydrates from IndexedDB and (on iOS custom scheme) checks the live native backup endpoint
 * so even post-reload recovery gets the freshest snapshot.
 */
export async function hydrateFamilySpaceFromIdb(): Promise<FamilySpace | null> {
  let best: FamilySpace | null = null;

  // On iOS WKWebView custom scheme, fetch the live native Application Support backup
  if (typeof window !== 'undefined' && window.location.protocol === 'learnfun:') {
    try {
      const resp = await fetch('/__native_backup__.json', { cache: 'no-store' });
      if (resp.ok) {
        const text = await resp.text();
        const parsed = importFamilyJson(text);
        if (parsed.ok) best = parsed.family;
      }
    } catch {
      // Optional native backup endpoint
    }
  }

  const db = await getDb();
  if (!db) return best;

  const fromIdb = await new Promise<FamilySpace | null>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get('current');
      req.onsuccess = () => {
        const res = req.result;
        if (!res) {
          resolve(null);
          return;
        }
        const validated = importFamilyJson(JSON.stringify(res));
        resolve(validated.ok ? validated.family : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  if (fromIdb && (!best || fromIdb.updatedAt > best.updatedAt)) {
    best = fromIdb;
  }
  return best;
}

export function saveFamilySpace(space: FamilySpace): void {
  const updated: FamilySpace = {
    ...space,
    trials: capTrialsFairly(space.trials),
    updatedAt: Math.max(Date.now(), space.updatedAt),
  };

  const serialized = JSON.stringify(updated);

  try {
    localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    // Handle QuotaExceededError gracefully by trimming localStorage copy while keeping full copy in IDB/native
    try {
      const compact: FamilySpace = {
        ...updated,
        trials: capTrialsFairly(updated.trials, 300, 1200),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Storage disabled or full
    }
  }

  // Mirror to native iOS Application Support file when running inside the iOS shell
  try {
    window.webkit?.messageHandlers?.learnfunStorage?.postMessage({
      action: 'save',
      json: serialized,
    });
  } catch {
    // Ignore outside iOS WKWebView
  }

  // Serialize IndexedDB writes to preserve strict ordering
  idbWriteQueue = idbWriteQueue
    .then(async () => {
      const db = await getDb();
      if (!db) return;
      await new Promise<void>((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(updated, 'current');
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
          tx.onabort = () => resolve();
        } catch {
          resolve();
        }
      });
    })
    .catch(() => {});

  if (cloudSyncAdapter.isConfigured()) {
    void cloudSyncAdapter.pushFamilySpace(updated).catch(() => {});
  }
}

export function appendTrial(space: FamilySpace, trial: TrialRecord): FamilySpace {
  return {
    ...space,
    trials: capTrialsFairly([...space.trials, trial]),
    updatedAt: Date.now(),
  };
}

export function exportFamilyJson(space: FamilySpace): string {
  return JSON.stringify(space, null, 2);
}

/**
 * Validates and sanitizes an imported FamilySpace JSON backup so corrupted or
 * malformed files can never crash the app or break picture password uniqueness.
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
      p.pictureSequence.length !== PASSWORD_LENGTH ||
      !p.pictureSequence.every((s) => typeof s === 'string' && VALID_PICTURE_IDS.has(s))
    ) {
      return { ok: false, error: 'A child profile in the backup has an invalid ID or picture key.' };
    }

    const seq = p.pictureSequence as string[];
    if (isPalindromicSequence(seq)) {
      return { ok: false, error: 'A child profile has a palindromic picture key.' };
    }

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
      wonderShelfIds: Array.isArray(p.wonderShelfIds)
        ? Array.from(new Set(p.wonderShelfIds.filter((id): id is string => typeof id === 'string')))
        : [],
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

  return {
    ok: true,
    family: {
      id: familyId,
      label: typeof obj.label === 'string' ? obj.label : 'Family Space',
      plan: obj.plan === 'family_monthly' ? 'family_monthly' : 'free',
      defaultTheme,
      profiles,
      trials: capTrialsFairly(trials),
      createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : Date.now(),
      updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : Date.now(),
    },
  };
}
