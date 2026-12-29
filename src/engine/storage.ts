import type { ChildProfile, ChildSettings, FamilySpace, ThemeId, TrialRecord } from '../types/models';
import { createInitialDomainSkills } from './adaptive';
import { hashSequence } from './pictureAuth';

const STORAGE_KEY = 'learnfun.familySpace.v1';
const DB_NAME = 'learnfun_offline_db';
const STORE_NAME = 'family';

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

export function createInitialFamilySpace(): FamilySpace {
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
    updatedAt: now,
  };
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function loadFamilySpaceSync(): FamilySpace {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FamilySpace;
      if (parsed && Array.isArray(parsed.profiles) && Array.isArray(parsed.trials)) {
        return parsed;
      }
    }
  } catch {
    // Fallback below
  }
  const fresh = createInitialFamilySpace();
  saveFamilySpace(fresh);
  return fresh;
}

export async function hydrateFamilySpaceFromIdb(): Promise<FamilySpace | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get('current');
      req.onsuccess = () => {
        const res = req.result as FamilySpace | undefined;
        resolve(res && Array.isArray(res.profiles) ? res : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function saveFamilySpace(space: FamilySpace): void {
  const updated: FamilySpace = {
    ...space,
    // Cap stored trials locally to 4000 most recent for fast load
    trials: space.trials.slice(-4000),
    updatedAt: Date.now(),
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota warning
  }

  void openDb().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(updated, 'current');
    } catch {
      // Ignore IDB errors
    }
  });

  if (cloudSyncAdapter.isConfigured()) {
    void cloudSyncAdapter.pushFamilySpace(updated).catch(() => {});
  }
}

export function appendTrial(space: FamilySpace, trial: TrialRecord): FamilySpace {
  return {
    ...space,
    trials: [...space.trials, trial],
    updatedAt: Date.now(),
  };
}

export function exportFamilyJson(space: FamilySpace): string {
  return JSON.stringify(space, null, 2);
}
