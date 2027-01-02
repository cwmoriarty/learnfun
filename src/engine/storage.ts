import type {
  AvatarJacketId,
  ChildProfile,
  FamilySpace,
  ThemeId,
  TrialRecord,
} from '../types/models';
import { createInitialDomainSkills } from './adaptive';
import { hashSequence, sha256Hex } from './pictureAuth';
import {
  capTrialsFairly,
  createDefaultSettings,
  importFamilyJson,
} from './familyCodec';

export { capTrialsFairly, createDefaultSettings, importFamilyJson };

const STORAGE_KEY = 'learnfun.familySpace.v1';
const DB_NAME = 'learnfun_offline_db';
const STORE_NAME = 'family';

export interface CloudSyncAdapter {
  isConfigured: () => boolean;
  pushFamilySpace: (space: FamilySpace, immediate?: boolean) => Promise<void>;
  pullFamilySpace: (familyId: string) => Promise<FamilySpace | null>;
}

/**
 * Pluggable cloud sync hook registered at runtime by `src/engine/cloudSync.ts`
 * (Cloudflare Workers + D1). Defaults to local-only no-op until configured.
 */
export let cloudSyncAdapter: CloudSyncAdapter = {
  isConfigured: () => false,
  pushFamilySpace: async () => {},
  pullFamilySpace: async () => null,
};

export function registerCloudSyncAdapter(adapter: CloudSyncAdapter): void {
  cloudSyncAdapter = adapter;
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
  jacketId?: AvatarJacketId;
  age: number;
  pictureSequence: string[];
  familySalt: string;
  theme?: ThemeId;
}): ChildProfile {
  const now = Date.now();
  const id = `child_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const forward = params.pictureSequence;
  const reverse = [...forward].reverse();

  const clampedAge = Math.max(4, Math.min(10, Math.round(params.age)));

  return {
    id,
    name: params.name.trim(),
    avatarId: params.avatarId,
    jacketId: params.jacketId,
    age: clampedAge,
    pictureSequence: forward,
    passwordHash: hashSequence(forward, params.familySalt),
    reversePasswordHash: hashSequence(reverse, params.familySalt),
    settings: {
      ...createDefaultSettings(params.theme ?? 'montessori'),
      // Pre-readers and emerging readers (ages 4-6) start with calm audio read-aloud enabled
      voiceNarration: clampedAge <= 6,
    },
    domainSkills: createInitialDomainSkills(params.age),
    marbleCount: 0,
    marblesTowardCapsule: 0,
    nextCapsuleThreshold: 5,
    wonderShelfIds: ['top'],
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
    jacketId?: AvatarJacketId;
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
    jacketId: updates.jacketId !== undefined ? updates.jacketId : profile.jacketId,
    age: nextAge,
    pictureSequence: nextSeq,
    passwordHash: hashSequence(nextSeq, familySalt),
    reversePasswordHash: hashSequence([...nextSeq].reverse(), familySalt),
    updatedAt: Date.now(),
  };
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

export function saveFamilySpace(
  space: FamilySpace,
  options?: { skipCloud?: boolean; immediateCloud?: boolean }
): void {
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

  if (!options?.skipCloud && updated.syncCode && cloudSyncAdapter.isConfigured()) {
    void cloudSyncAdapter.pushFamilySpace(updated, options?.immediateCloud).catch(() => {});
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
