import type { FamilySpace, TrialRecord } from '../types/models';
import {
  formatSyncCode,
  isValidSyncCodeFormat,
  mergeFamilySpaces,
  normalizeSyncCode,
  stripSyncSecretsForCloud,
} from './merge';
import { reportClientError } from './observability';
import { importFamilyJson, registerCloudSyncAdapter } from './storage';

const PRODUCTION_API_ORIGIN = 'https://learnfun.cwmoriarty.com';
const SYNC_TIMEOUT_MS = 10_000;

export type SyncStatusKind = 'off' | 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface SyncStatusState {
  kind: SyncStatusKind;
  message?: string;
  lastSyncedAt?: number;
}

interface SyncApiPayload {
  ok: boolean;
  error?: string;
  reason?: string;
  syncCode?: string;
  familyPasscode?: string;
  claimedAt?: number;
  revision?: number;
  updatedAt?: number;
  family?: unknown;
  deleted?: boolean;
  mode?: 'child' | 'parent';
  profileId?: string;
}

export function resolveSyncApiBase(): string {
  if (typeof window === 'undefined') return PRODUCTION_API_ORIGIN;
  // iOS/iPadOS WKWebView serves local assets over learnfun://app/ and talks to production HTTPS API
  if (window.location.protocol === 'learnfun:') {
    return PRODUCTION_API_ORIGIN;
  }
  // Web app (learnfun.cwmoriarty.com or local cf dev) calls same-origin /api/*
  return '';
}

async function fetchSyncApi(
  path: string,
  options: {
    method: 'GET' | 'POST' | 'DELETE';
    syncCode?: string;
    body?: unknown;
  }
): Promise<{ ok: true; status: number; data: SyncApiPayload } | { ok: false; status: number; reason?: string; error: string; offline: boolean }> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), SYNC_TIMEOUT_MS);

  try {
    const headers: Record<string, string> = {};
    if (options.syncCode) {
      headers.Authorization = `Bearer ${normalizeSyncCode(options.syncCode)}`;
    }
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const resp = await fetch(`${resolveSyncApiBase()}${path}`, {
      method: options.method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: 'no-store',
      signal: controller.signal,
    });

    let data: SyncApiPayload = { ok: false };
    try {
      data = (await resp.json()) as SyncApiPayload;
    } catch {
      // Non-JSON error response
    }

    if (!resp.ok || !data.ok) {
      if (resp.status >= 500) {
        reportClientError('sync_error', `${options.method} ${path} HTTP ${resp.status}`, 'cloudSync');
      }
      return {
        ok: false,
        status: resp.status,
        reason: data.reason,
        error: data.error || `Sync failed (${resp.status}).`,
        offline: false,
      };
    }

    return { ok: true, status: resp.status, data };
  } catch (err) {
    const aborted = err instanceof DOMException && err.name === 'AbortError';
    return {
      ok: false,
      status: 0,
      error: aborted ? 'Sync timed out. Saved on this device.' : 'Offline. Saved on this device.',
      offline: true,
    };
  } finally {
    window.clearTimeout(timeout);
  }
}

function parseRemoteFamily(raw: unknown): FamilySpace | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = importFamilyJson(JSON.stringify(raw));
  return parsed.ok ? parsed.family : null;
}

/**
 * Creates a brand-new encrypted-key Family Space in Cloudflare D1 and returns
 * the formatted 16-character Family Sync Code (`XXXX-XXXX-XXXX-XXXX`).
 */
export async function createCloudFamily(localFamily: FamilySpace): Promise<
  | { ok: true; syncCode: string; revision: number; family: FamilySpace }
  | { ok: false; error: string; offline: boolean }
> {
  const payloadFamily = stripSyncSecretsForCloud({
    ...localFamily,
    updatedAt: Math.max(Date.now(), localFamily.updatedAt),
  });

  const res = await fetchSyncApi('/api/sync/create', {
    method: 'POST',
    body: { family: payloadFamily },
  });

  if (!res.ok) {
    return { ok: false, error: res.error, offline: res.offline };
  }

  const syncCode = res.data.syncCode ? formatSyncCode(res.data.syncCode) : '';
  const remote = parseRemoteFamily(res.data.family);
  if (!syncCode || !remote) {
    return { ok: false, error: 'Unexpected sync response from server.', offline: false };
  }

  const now = Date.now();
  const revision = res.data.revision ?? 1;
  const nextFamily: FamilySpace = {
    ...remote,
    syncCode,
    syncRevision: revision,
    lastSyncedAt: now,
  };
  return { ok: true, syncCode, revision, family: nextFamily };
}

/**
 * Links this device to an existing Family Sync Code in Cloudflare D1.
 * Pulls remote profiles/trials, merges with any local profiles/trials, and pushes back
 * if this device had local data so nothing is ever lost.
 */
export async function joinCloudFamily(
  rawCode: string,
  localFamily: FamilySpace
): Promise<
  | { ok: true; syncCode: string; revision: number; family: FamilySpace }
  | { ok: false; error: string; offline: boolean }
> {
  if (!isValidSyncCodeFormat(rawCode)) {
    return {
      ok: false,
      error: 'Enter the 16-character Family Sync Code (example: K7MP-4WQX-9RBN-2TVJ).',
      offline: false,
    };
  }

  const formattedCode = formatSyncCode(rawCode);
  const pullRes = await fetchSyncApi('/api/sync/pull', {
    method: 'GET',
    syncCode: formattedCode,
  });

  if (!pullRes.ok) {
    return { ok: false, error: pullRes.error, offline: pullRes.offline };
  }

  const remote = parseRemoteFamily(pullRes.data.family);
  if (!remote) {
    return { ok: false, error: 'Cloud backup could not be parsed.', offline: false };
  }

  const hasLocalData = localFamily.profiles.length > 0 || localFamily.trials.length > 0;
  if (!hasLocalData) {
    const now = Date.now();
    const revision = pullRes.data.revision ?? 1;
    return {
      ok: true,
      syncCode: formattedCode,
      revision,
      family: {
        ...remote,
        syncCode: formattedCode,
        syncRevision: revision,
        lastSyncedAt: now,
      },
    };
  }

  // Merge existing local device data with remote cloud family and push merged result
  const merged = mergeFamilySpaces(
    { ...localFamily, syncCode: formattedCode },
    remote
  );
  const pushRes = await pushCloudFamily(merged);
  if (!pushRes.ok) {
    // Still return the local+remote merged family so user sees everything immediately
    return {
      ok: true,
      syncCode: formattedCode,
      revision: pullRes.data.revision ?? 1,
      family: {
        ...merged,
        syncCode: formattedCode,
        syncRevision: pullRes.data.revision ?? 1,
        lastSyncedAt: Date.now(),
      },
    };
  }

  return {
    ok: true,
    syncCode: formattedCode,
    revision: pushRes.revision,
    family: pushRes.family,
  };
}

/** Pulls latest Family Space from Cloudflare D1 and merges with local state. */
export async function pullCloudFamily(localFamily: FamilySpace): Promise<
  | { ok: true; family: FamilySpace; revision: number; remoteWasNewer: boolean }
  | { ok: false; error: string; offline: boolean; notFound?: boolean }
> {
  if (!localFamily.syncCode) {
    return { ok: false, error: 'Cloud sync is not turned on.', offline: false };
  }

  const res = await fetchSyncApi('/api/sync/pull', {
    method: 'GET',
    syncCode: localFamily.syncCode,
  });

  if (!res.ok) {
    return {
      ok: false,
      error: res.error,
      offline: res.offline,
      notFound: res.status === 404,
    };
  }

  const remote = parseRemoteFamily(res.data.family);
  if (!remote) {
    return { ok: false, error: 'Cloud data was unreadable.', offline: false };
  }

  const revision = res.data.revision ?? localFamily.syncRevision ?? 1;
  const now = Date.now();
  const merged = mergeFamilySpaces(localFamily, remote);
  const nextFamily: FamilySpace = {
    ...merged,
    syncCode: localFamily.syncCode,
    familyPasscode: res.data.familyPasscode ?? merged.familyPasscode,
    claimedAt: res.data.claimedAt ?? merged.claimedAt,
    syncRevision: revision,
    lastSyncedAt: now,
  };

  // Detect if local had newer unpushed work (e.g. offline iPad play)
  const localHadUnpushedTrials = localFamily.trials.some(
    (lt) => !remote.trials.some((rt) => rt.id === lt.id)
  );
  const localHadNewerProfile = localFamily.profiles.some((lp) => {
    const rp = remote.profiles.find((p) => p.id === lp.id);
    return !rp || lp.updatedAt > rp.updatedAt || lp.marbleCount > rp.marbleCount;
  });

  if (localHadUnpushedTrials || localHadNewerProfile) {
    const pushed = await pushCloudFamily(nextFamily);
    if (pushed.ok) {
      return {
        ok: true,
        family: pushed.family,
        revision: pushed.revision,
        remoteWasNewer: true,
      };
    }
  }

  const remoteWasNewer =
    revision > (localFamily.syncRevision ?? 0) ||
    remote.trials.length !== localFamily.trials.length ||
    remote.profiles.length !== localFamily.profiles.length ||
    remote.updatedAt > localFamily.updatedAt;

  return {
    ok: true,
    family: nextFamily,
    revision,
    remoteWasNewer,
  };
}

/** Pushes local Family Space to Cloudflare D1; server merges and returns canonical snapshot. */
export async function pushCloudFamily(localFamily: FamilySpace): Promise<
  | { ok: true; family: FamilySpace; revision: number }
  | { ok: false; error: string; offline: boolean; notFound?: boolean }
> {
  if (!localFamily.syncCode) {
    return { ok: false, error: 'Cloud sync is not turned on.', offline: false };
  }

  const res = await fetchSyncApi('/api/sync/push', {
    method: 'POST',
    syncCode: localFamily.syncCode,
    body: { family: stripSyncSecretsForCloud(localFamily) },
  });

  if (!res.ok) {
    return {
      ok: false,
      error: res.error,
      offline: res.offline,
      notFound: res.status === 404,
    };
  }

  const remote = parseRemoteFamily(res.data.family);
  const revision = res.data.revision ?? (localFamily.syncRevision ?? 0) + 1;
  const now = Date.now();
  const base = remote ?? localFamily;
  const nextFamily: FamilySpace = {
    ...base,
    syncCode: localFamily.syncCode,
    syncRevision: revision,
    lastSyncedAt: now,
  };

  return { ok: true, family: nextFamily, revision };
}

/**
 * Registers a child's 4-picture passcode in the central Cloudflare D1 database
 * (creating a cloud Family Space automatically if this device isn't linked yet)
 * so the child or parent can sign in from any other device with those 4 pictures.
 */
export async function registerPasscodeInCloud(
  candidateFamily: FamilySpace,
  profileId: string,
  sequence: string[]
): Promise<
  | { ok: true; syncCode: string; revision: number; family: FamilySpace }
  | { ok: false; taken: boolean; error: string; offline: boolean }
> {
  const payloadFamily = stripSyncSecretsForCloud({
    ...candidateFamily,
    updatedAt: Math.max(Date.now(), candidateFamily.updatedAt),
  });

  const res = await fetchSyncApi('/api/passcode/register', {
    method: 'POST',
    syncCode: candidateFamily.syncCode,
    body: {
      family: payloadFamily,
      profileId,
      sequence,
    },
  });

  if (!res.ok) {
    return {
      ok: false,
      taken: res.status === 409 || res.reason === 'taken',
      error: res.error,
      offline: res.offline,
    };
  }

  const syncCode = res.data.syncCode ? formatSyncCode(res.data.syncCode) : candidateFamily.syncCode ?? '';
  const remote = parseRemoteFamily(res.data.family);
  if (!syncCode || !remote) {
    return { ok: false, taken: false, error: 'Unexpected response from server.', offline: false };
  }

  const now = Date.now();
  const revision = res.data.revision ?? 1;
  return {
    ok: true,
    syncCode,
    revision,
    family: {
      ...remote,
      syncCode,
      syncRevision: revision,
      lastSyncedAt: now,
    },
  };
}

/**
 * Looks up a 4-picture passcode in the central Cloudflare D1 database so a player
 * (forward) or parent (reverse) can log in directly on any device.
 */
export async function loginWithPasscodeInCloud(sequence: string[]): Promise<
  | {
      ok: true;
      mode: 'child' | 'parent';
      profileId: string;
      syncCode: string;
      revision: number;
      family: FamilySpace;
    }
  | {
      ok: false;
      notFound: boolean;
      rateLimited: boolean;
      error: string;
      offline: boolean;
    }
> {
  const res = await fetchSyncApi('/api/passcode/login', {
    method: 'POST',
    body: { sequence },
  });

  if (!res.ok) {
    return {
      ok: false,
      notFound: res.status === 404 || res.reason === 'not_found',
      rateLimited: res.status === 429 || res.reason === 'rate_limited',
      error: res.error,
      offline: res.offline,
    };
  }

  const mode = res.data.mode === 'parent' ? 'parent' : 'child';
  const profileId = res.data.profileId ?? '';
  const syncCode = res.data.syncCode ? formatSyncCode(res.data.syncCode) : '';
  const remote = parseRemoteFamily(res.data.family);
  if (!profileId || !syncCode || !remote) {
    return {
      ok: false,
      notFound: false,
      rateLimited: false,
      error: 'Cloud account could not be loaded.',
      offline: false,
    };
  }

  const revision = res.data.revision ?? 1;
  return {
    ok: true,
    mode,
    profileId,
    syncCode,
    revision,
    family: {
      ...remote,
      syncCode,
      familyPasscode: res.data.familyPasscode ?? remote.familyPasscode,
      claimedAt: res.data.claimedAt ?? remote.claimedAt,
      syncRevision: revision,
      lastSyncedAt: Date.now(),
    },
  };
}

/**
 * Claims an existing child's family or registers a brand-new family account in Cloudflare D1,
 * issuing a permanent 7-digit Grown-up Family Passcode (`200-0000`..`999-9999`) paired with
 * the grown-up's 4-digit Parent PIN.
 */
export async function claimCloudFamily(
  localFamily: FamilySpace,
  pin: string,
  familyLabel?: string
): Promise<
  | {
      ok: true;
      familyPasscode: string;
      syncCode: string;
      claimedAt: number;
      revision: number;
      family: FamilySpace;
    }
  | { ok: false; error: string; offline: boolean }
> {
  const payloadFamily = stripSyncSecretsForCloud({
    ...localFamily,
    updatedAt: Math.max(Date.now(), localFamily.updatedAt),
  });

  const res = await fetchSyncApi('/api/family/claim', {
    method: 'POST',
    syncCode: localFamily.syncCode,
    body: {
      family: payloadFamily,
      pin: pin.trim(),
      familyLabel: familyLabel?.trim() || undefined,
    },
  });

  if (!res.ok) {
    return { ok: false, error: res.error, offline: res.offline };
  }

  const familyPasscode = res.data.familyPasscode ?? '';
  const syncCode = res.data.syncCode ? formatSyncCode(res.data.syncCode) : localFamily.syncCode ?? '';
  const remote = parseRemoteFamily(res.data.family);
  if (!familyPasscode || !syncCode || !remote) {
    return { ok: false, error: 'Unexpected response from server.', offline: false };
  }

  const now = Date.now();
  const claimedAt = res.data.claimedAt ?? remote.claimedAt ?? now;
  const revision = res.data.revision ?? 1;
  return {
    ok: true,
    familyPasscode,
    syncCode,
    claimedAt,
    revision,
    family: {
      ...remote,
      syncCode,
      familyPasscode,
      claimedAt,
      syncRevision: revision,
      lastSyncedAt: now,
    },
  };
}

/**
 * Signs a grown-up into their Family Account from any device using their
 * 7-digit Family Passcode (`XXX-XXXX`) and 4-digit Parent PIN.
 */
export async function loginCloudFamily(
  passcode: string,
  pin: string
): Promise<
  | {
      ok: true;
      familyPasscode: string;
      syncCode: string;
      claimedAt: number;
      revision: number;
      family: FamilySpace;
    }
  | { ok: false; error: string; reason?: string; rateLimited: boolean; offline: boolean }
> {
  const res = await fetchSyncApi('/api/family/login', {
    method: 'POST',
    body: {
      passcode: passcode.trim(),
      pin: pin.trim(),
    },
  });

  if (!res.ok) {
    return {
      ok: false,
      error: res.error,
      reason: res.reason,
      rateLimited: res.status === 429 || res.reason === 'rate_limited',
      offline: res.offline,
    };
  }

  const familyPasscode = res.data.familyPasscode ?? '';
  const syncCode = res.data.syncCode ? formatSyncCode(res.data.syncCode) : '';
  const remote = parseRemoteFamily(res.data.family);
  if (!familyPasscode || !syncCode || !remote) {
    return {
      ok: false,
      error: 'Family account could not be loaded.',
      rateLimited: false,
      offline: false,
    };
  }

  const now = Date.now();
  const claimedAt = res.data.claimedAt ?? remote.claimedAt ?? now;
  const revision = res.data.revision ?? 1;
  return {
    ok: true,
    familyPasscode,
    syncCode,
    claimedAt,
    revision,
    family: {
      ...remote,
      syncCode,
      familyPasscode,
      claimedAt,
      syncRevision: revision,
      lastSyncedAt: now,
    },
  };
}

/** Syncs an updated 4-digit Parent PIN to Cloudflare D1 so all devices stay aligned. */
export async function updateCloudFamilyPin(
  syncCode: string | undefined,
  pin: string
): Promise<{ ok: boolean; error?: string; offline?: boolean }> {
  if (!syncCode) return { ok: false };
  const res = await fetchSyncApi('/api/family/pin', {
    method: 'POST',
    syncCode,
    body: { pin: pin.trim() },
  });
  return res.ok ? { ok: true } : { ok: false, error: res.error, offline: res.offline };
}

/** Permanently deletes the Family Space from Cloudflare D1 (local data remains on device). */
export async function deleteCloudFamily(syncCode: string): Promise<
  { ok: true } | { ok: false; error: string; offline: boolean }
> {
  const res = await fetchSyncApi('/api/sync/space', {
    method: 'DELETE',
    syncCode,
  });
  if (!res.ok) {
    // 404 means already deleted on cloud
    if (res.status === 404) return { ok: true };
    return { ok: false, error: res.error, offline: res.offline };
  }
  return { ok: true };
}

/**
 * Sends lightweight append-only trial deltas to D1 (`trial_events`) so individual puzzle completions
 * are durably persisted in ~350 bytes without waiting for or overwriting the full family blob.
 */
export async function pushTrialDelta(
  syncCode: string,
  trials: TrialRecord[]
): Promise<{ ok: boolean; accepted?: number }> {
  if (!syncCode || trials.length === 0) return { ok: false };
  const res = await fetchSyncApi('/api/sync/trials', {
    method: 'POST',
    syncCode,
    body: { trials: trials.slice(-50) },
  });
  return res.ok ? { ok: true, accepted: trials.length } : { ok: false };
}

/**
 * Coordinates debounced background pushes and pull-on-foreground without overlapping requests.
 */
class CloudSyncCoordinator {
  private debounceTimer: number | null = null;
  private inFlight = false;
  private inFlightPromise: Promise<void> | null = null;
  private pendingSpace: FamilySpace | null = null;
  private statusListeners = new Set<(state: SyncStatusState) => void>();
  private mergedListeners = new Set<(family: FamilySpace) => void>();
  private currentStatus: SyncStatusState = { kind: 'off' };

  getStatus(): SyncStatusState {
    return this.currentStatus;
  }

  private setStatus(next: SyncStatusState) {
    this.currentStatus = next;
    for (const fn of this.statusListeners) fn(next);
  }

  onStatus(listener: (state: SyncStatusState) => void): () => void {
    this.statusListeners.add(listener);
    listener(this.currentStatus);
    return () => this.statusListeners.delete(listener);
  }

  onMerged(listener: (family: FamilySpace) => void): () => void {
    this.mergedListeners.add(listener);
    return () => this.mergedListeners.delete(listener);
  }

  private emitMerged(family: FamilySpace) {
    for (const fn of this.mergedListeners) fn(family);
  }

  schedulePush(space: FamilySpace, immediate = false) {
    if (!space.syncCode) {
      this.setStatus({ kind: 'off' });
      return;
    }
    this.pendingSpace = space;
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
    }
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null;
      void this.flushPending();
    }, immediate ? 160 : 900);
  }

  async flushPending(): Promise<void> {
    if (this.inFlight || !this.pendingSpace) return;
    const target = this.pendingSpace;
    this.pendingSpace = null;

    if (!target.syncCode) {
      this.setStatus({ kind: 'off' });
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      // Preserve pendingSpace so reconnection flushes automatically
      if (!this.pendingSpace) this.pendingSpace = target;
      this.setStatus({
        kind: 'offline',
        message: 'Offline — saved on this device',
        lastSyncedAt: target.lastSyncedAt,
      });
      return;
    }

    this.inFlight = true;
    this.setStatus({ kind: 'syncing', message: 'Syncing…', lastSyncedAt: target.lastSyncedAt });

    let resolveInFlight!: () => void;
    this.inFlightPromise = new Promise<void>((r) => {
      resolveInFlight = r;
    });

    try {
      const res = await pushCloudFamily(target);
      if (res.ok) {
        this.setStatus({ kind: 'synced', lastSyncedAt: res.family.lastSyncedAt });
        this.emitMerged(res.family);
      } else if (res.offline) {
        if (!this.pendingSpace) this.pendingSpace = target;
        this.setStatus({
          kind: 'offline',
          message: 'Offline — saved on this device',
          lastSyncedAt: target.lastSyncedAt,
        });
      } else if (res.notFound) {
        this.setStatus({
          kind: 'error',
          message: 'Cloud copy was removed on another device',
          lastSyncedAt: target.lastSyncedAt,
        });
      } else {
        this.setStatus({
          kind: 'error',
          message: res.error,
          lastSyncedAt: target.lastSyncedAt,
        });
      }
    } finally {
      this.inFlight = false;
      this.inFlightPromise = null;
      resolveInFlight();
      if (this.pendingSpace && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        void this.flushPending();
      }
    }
  }

  async syncNow(localFamily: FamilySpace): Promise<
    { ok: true; family: FamilySpace } | { ok: false; error: string }
  > {
    if (!localFamily.syncCode) {
      this.setStatus({ kind: 'off' });
      return { ok: false, error: 'Cloud sync is off.' };
    }
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }

    // Serialize cleanly behind any active push/pull so requests never race
    if (this.inFlight && this.inFlightPromise) {
      await this.inFlightPromise;
    }

    const latestLocal = this.pendingSpace
      ? { ...mergeFamilySpaces(localFamily, this.pendingSpace), syncCode: localFamily.syncCode }
      : localFamily;
    this.pendingSpace = null;

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.pendingSpace = latestLocal;
      this.setStatus({
        kind: 'offline',
        message: 'Offline — saved on this device',
        lastSyncedAt: latestLocal.lastSyncedAt,
      });
      return { ok: false, error: 'Offline — saved on this device.' };
    }

    this.inFlight = true;
    this.setStatus({ kind: 'syncing', message: 'Syncing…', lastSyncedAt: latestLocal.lastSyncedAt });

    let resolveInFlight!: () => void;
    this.inFlightPromise = new Promise<void>((r) => {
      resolveInFlight = r;
    });

    try {
      const res = await pullCloudFamily(latestLocal);
      if (res.ok) {
        this.setStatus({ kind: 'synced', lastSyncedAt: res.family.lastSyncedAt });
        this.emitMerged(res.family);
        return { ok: true, family: res.family };
      }
      if (res.offline) {
        if (!this.pendingSpace) this.pendingSpace = latestLocal;
        this.setStatus({
          kind: 'offline',
          message: 'Offline — saved on this device',
          lastSyncedAt: latestLocal.lastSyncedAt,
        });
      } else {
        this.setStatus({
          kind: 'error',
          message: res.error,
          lastSyncedAt: latestLocal.lastSyncedAt,
        });
      }
      return { ok: false, error: res.error };
    } finally {
      this.inFlight = false;
      this.inFlightPromise = null;
      resolveInFlight();
      if (this.pendingSpace && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        void this.flushPending();
      }
    }
  }

  markLinked(family: FamilySpace) {
    this.setStatus({ kind: 'synced', lastSyncedAt: family.lastSyncedAt ?? Date.now() });
  }

  markOff() {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    this.pendingSpace = null;
    this.setStatus({ kind: 'off' });
  }
}

export const cloudSyncManager = new CloudSyncCoordinator();

// Wire the Cloudflare sync adapter cleanly into storage.ts
registerCloudSyncAdapter({
  isConfigured: () => true,
  pushFamilySpace: async (space, immediate) => {
    cloudSyncManager.schedulePush(space, immediate);
  },
  pullFamilySpace: async () => null,
});
