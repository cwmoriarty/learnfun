import type {
  ChildProfile,
  CognitiveDomain,
  DomainSkillState,
  FamilySpace,
  TrialRecord,
} from '../types/models';
import { ALL_DOMAINS } from './adaptive';
import { hashSequence } from './pictureAuth';
import { capTrialsFairly } from './familyCodec';

/** Unambiguous 32-character alphabet (no 0/O/1/I) for 80-bit Family Sync Codes */
export const SYNC_CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const SYNC_CODE_LENGTH = 16;

export function normalizeSyncCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function isValidSyncCodeFormat(raw: string): boolean {
  const clean = normalizeSyncCode(raw);
  if (clean.length !== SYNC_CODE_LENGTH) return false;
  for (let i = 0; i < clean.length; i++) {
    if (!SYNC_CODE_ALPHABET.includes(clean[i])) return false;
  }
  return true;
}

export function formatSyncCode(raw: string): string {
  const clean = normalizeSyncCode(raw).slice(0, SYNC_CODE_LENGTH);
  return clean.match(/.{1,4}/g)?.join('-') ?? clean;
}

/**
 * Removes device-local sync credentials before writing payload_json to Cloudflare D1
 * so the database only ever holds one-way SHA-256 sync_id and auth_hash values.
 */
export function stripSyncSecretsForCloud(space: FamilySpace): FamilySpace {
  const {
    syncCode: _omitCode,
    familyPasscode: _omitPasscode,
    syncRevision: _omitRev,
    lastSyncedAt: _omitSync,
    ...rest
  } = space;
  return rest;
}

function mergeDomainSkill(
  a: DomainSkillState,
  b: DomainSkillState,
  aUpdatedAt: number,
  bUpdatedAt: number
): DomainSkillState {
  if (a.trials !== b.trials) {
    return a.trials > b.trials ? a : b;
  }
  return bUpdatedAt > aUpdatedAt ? b : a;
}

function mergeProfile(local: ChildProfile, remote: ChildProfile): ChildProfile {
  const newer = remote.updatedAt > local.updatedAt ? remote : local;
  const domainSkills = {} as Record<CognitiveDomain, DomainSkillState>;
  for (const d of ALL_DOMAINS) {
    domainSkills[d] = mergeDomainSkill(
      local.domainSkills[d],
      remote.domainSkills[d],
      local.updatedAt,
      remote.updatedAt
    );
  }

  const wonderShelfIds = Array.from(
    new Set([...local.wonderShelfIds, ...remote.wonderShelfIds])
  );
  const completedQuestIds = Array.from(
    new Set([...(local.completedQuestIds ?? []), ...(remote.completedQuestIds ?? [])])
  );

  // Preserve monotonic marble and solve counts across offline devices
  const marbleCount = Math.max(local.marbleCount, remote.marbleCount);
  const totalDeliberateSolves = Math.max(
    local.totalDeliberateSolves,
    remote.totalDeliberateSolves
  );

  // Take capsule progress from whichever side has more total marbles (or newer timestamp on tie)
  const progressOwner =
    remote.marbleCount > local.marbleCount
      ? remote
      : local.marbleCount > remote.marbleCount
        ? local
        : newer;

  return {
    ...newer,
    domainSkills,
    marbleCount,
    marblesTowardCapsule: progressOwner.marblesTowardCapsule,
    nextCapsuleThreshold: progressOwner.nextCapsuleThreshold,
    wonderShelfIds,
    completedQuestIds: completedQuestIds.length > 0 ? completedQuestIds : undefined,
    totalDeliberateSolves,
    createdAt: Math.min(local.createdAt, remote.createdAt),
    updatedAt: Math.max(local.updatedAt, remote.updatedAt),
  };
}

/**
 * Deterministic, conflict-free merge of two FamilySpace snapshots (e.g. offline iPad + Web).
 * - Respects explicit profile deletion tombstones (`deletedProfileIds`).
 * - Unions trials by `trial.id` sorted chronologically, never losing completed puzzles.
 * - Preserves picture-password uniqueness (newer profile wins if two devices created colliding keys).
 */
export function mergeFamilySpaces(local: FamilySpace, remote: FamilySpace): FamilySpace {
  // If one side is an empty unpersisted cold-start placeholder, prefer the populated side
  if (local.updatedAt === 0 && local.profiles.length === 0 && local.trials.length === 0) {
    return {
      ...remote,
      syncCode: local.syncCode ?? remote.syncCode,
      familyPasscode: local.familyPasscode ?? remote.familyPasscode,
      claimedAt: local.claimedAt ?? remote.claimedAt,
    };
  }
  if (remote.updatedAt === 0 && remote.profiles.length === 0 && remote.trials.length === 0) {
    return {
      ...local,
      syncCode: local.syncCode ?? remote.syncCode,
      familyPasscode: local.familyPasscode ?? remote.familyPasscode,
      claimedAt: local.claimedAt ?? remote.claimedAt,
    };
  }

  // Merge deletion tombstones (keep latest deletion timestamp per profile ID)
  const deletedProfileIds: Record<string, number> = {
    ...(local.deletedProfileIds ?? {}),
  };
  for (const [pid, ts] of Object.entries(remote.deletedProfileIds ?? {})) {
    deletedProfileIds[pid] = Math.max(deletedProfileIds[pid] ?? 0, ts);
  }

  // Merge profiles by ID
  const profileMap = new Map<string, ChildProfile>();
  for (const p of local.profiles) {
    const deletedAt = deletedProfileIds[p.id];
    if (!deletedAt || p.updatedAt > deletedAt) {
      profileMap.set(p.id, p);
    }
  }
  for (const p of remote.profiles) {
    const deletedAt = deletedProfileIds[p.id];
    if (deletedAt && p.updatedAt <= deletedAt) continue;
    const existing = profileMap.get(p.id);
    if (existing) {
      profileMap.set(p.id, mergeProfile(existing, p));
    } else {
      profileMap.set(p.id, p);
    }
  }

  const canonicalId = remote.id || local.id;

  // Enforce picture-password collision safety across devices created independently offline,
  // re-salting forward/reverse hashes under canonicalId so every child key stays valid after merge.
  const sortedProfiles = Array.from(profileMap.values()).sort(
    (a, b) => b.updatedAt - a.updatedAt
  );
  const usedHashes = new Set<string>();
  const safeProfiles: ChildProfile[] = [];
  for (const p of sortedProfiles) {
    const forwardHash = hashSequence(p.pictureSequence, canonicalId);
    const reverseHash = hashSequence([...p.pictureSequence].reverse(), canonicalId);
    if (usedHashes.has(forwardHash) || usedHashes.has(reverseHash)) {
      continue;
    }
    usedHashes.add(forwardHash);
    usedHashes.add(reverseHash);
    safeProfiles.push({
      ...p,
      passwordHash: forwardHash,
      reversePasswordHash: reverseHash,
    });
  }
  // Restore stable creation order for clean UI display
  safeProfiles.sort((a, b) => a.createdAt - b.createdAt);
  const aliveProfileIds = new Set(safeProfiles.map((p) => p.id));

  // Set-union trials by trial.id for all surviving profiles
  const trialMap = new Map<string, TrialRecord>();
  for (const t of local.trials) {
    if (aliveProfileIds.has(t.profileId)) {
      trialMap.set(t.id, t);
    }
  }
  for (const t of remote.trials) {
    if (aliveProfileIds.has(t.profileId) && !trialMap.has(t.id)) {
      trialMap.set(t.id, t);
    }
  }
  const mergedTrials = capTrialsFairly(
    Array.from(trialMap.values()).sort((a, b) => a.timestamp - b.timestamp)
  );

  // Prune tombstones older than 180 days to keep payload tiny
  const cutoff = Date.now() - 180 * 24 * 60 * 60 * 1000;
  const prunedDeleted: Record<string, number> = {};
  for (const [pid, ts] of Object.entries(deletedProfileIds)) {
    if (ts >= cutoff && !aliveProfileIds.has(pid)) {
      prunedDeleted[pid] = ts;
    }
  }

  const newerMeta = remote.updatedAt > local.updatedAt ? remote : local;

  const claimedAtCandidates = [local.claimedAt, remote.claimedAt].filter(
    (v): v is number => typeof v === 'number' && v > 0
  );
  const claimedAt =
    claimedAtCandidates.length > 0 ? Math.min(...claimedAtCandidates) : undefined;

  return {
    id: canonicalId,
    label: newerMeta.label,
    plan:
      local.plan === 'family_monthly' || remote.plan === 'family_monthly'
        ? 'family_monthly'
        : 'free',
    defaultTheme: newerMeta.defaultTheme,
    profiles: safeProfiles,
    trials: mergedTrials,
    deletedProfileIds: Object.keys(prunedDeleted).length > 0 ? prunedDeleted : undefined,
    syncCode: local.syncCode ?? remote.syncCode,
    familyPasscode: remote.familyPasscode ?? local.familyPasscode,
    claimedAt,
    syncRevision: Math.max(local.syncRevision ?? 0, remote.syncRevision ?? 0) || undefined,
    lastSyncedAt: Math.max(local.lastSyncedAt ?? 0, remote.lastSyncedAt ?? 0) || undefined,
    createdAt: Math.min(local.createdAt || Date.now(), remote.createdAt || Date.now()),
    updatedAt: Math.max(local.updatedAt, remote.updatedAt),
  };
}
