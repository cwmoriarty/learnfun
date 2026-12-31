import type { WorkerEnv } from "../cloudflare.config";
import { importFamilyJson } from "../src/engine/familyCodec";
import {
  SYNC_CODE_ALPHABET,
  SYNC_CODE_LENGTH,
  formatSyncCode,
  isValidSyncCodeFormat,
  mergeFamilySpaces,
  normalizeSyncCode,
  stripSyncSecretsForCloud,
} from "../src/engine/merge";
import {
  PASSWORD_LENGTH,
  PASSWORD_PICTURES,
  isPalindromicSequence,
} from "../src/engine/pictureAuth";
import type { FamilySpace } from "../src/types/models";

const MAX_BODY_BYTES = 2_000_000;
const PASSCODE_DOMAIN_PEPPER = "learnfun-global-passcode-v1";
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX_FAILS = 20;
const VALID_PICTURE_IDS = new Set<string>(PASSWORD_PICTURES.map((p) => p.id));

interface FamilySpaceRow {
  sync_id: string;
  auth_hash: string;
  family_id: string;
  revision: number;
  plan: string;
  payload_json: string;
  profile_count: number;
  trial_count: number;
  created_at: number;
  updated_at: number;
}

interface PasscodeRegistryRow {
  forward_hash: string;
  reverse_hash: string;
  sync_id: string;
  sync_code: string;
  profile_id: string;
  created_at: number;
  updated_at: number;
}

interface RateLimitRow {
  ip_hash: string;
  fail_count: number;
  window_start: number;
}

function resolveAllowedOrigin(request: Request): string | null {
  const origin = request.headers.get("Origin");
  if (!origin) return null;
  if (
    origin === "https://learnfun.cwmoriarty.com" ||
    origin === "learnfun://app" ||
    origin === "null" ||
    origin.startsWith("http://localhost:") ||
    origin.startsWith("http://127.0.0.1:")
  ) {
    return origin;
  }
  return null;
}

function makeCorsHeaders(request: Request): Headers {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  const allowed = resolveAllowedOrigin(request);
  if (allowed) {
    headers.set("Access-Control-Allow-Origin", allowed);
    headers.set("Vary", "Origin");
  }
  headers.set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  headers.set("Access-Control-Max-Age", "86400");
  return headers;
}

function jsonResponse(request: Request, body: unknown, status = 200): Response {
  const headers = makeCorsHeaders(request);
  headers.set("Content-Type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(body), { status, headers });
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function validatePictureSequenceInput(raw: unknown):
  | { ok: true; sequence: string[] }
  | { ok: false; error: string } {
  if (!Array.isArray(raw) || raw.length !== PASSWORD_LENGTH) {
    return { ok: false, error: `Picture key must have ${PASSWORD_LENGTH} pictures.` };
  }
  const sequence: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string" || !VALID_PICTURE_IDS.has(item)) {
      return { ok: false, error: "Picture key contains an unknown picture." };
    }
    sequence.push(item);
  }
  if (isPalindromicSequence(sequence)) {
    return {
      ok: false,
      error: "Picture key cannot read the same forwards and backwards.",
    };
  }
  return { ok: true, sequence };
}

async function hashGlobalPasscodePair(sequence: string[]): Promise<{
  forwardHash: string;
  reverseHash: string;
}> {
  const [forwardHash, reverseHash] = await Promise.all([
    sha256Hex(`${PASSCODE_DOMAIN_PEPPER}::${sequence.join(">")}`),
    sha256Hex(`${PASSCODE_DOMAIN_PEPPER}::${[...sequence].reverse().join(">")}`),
  ]);
  return { forwardHash, reverseHash };
}

async function deriveSyncCredentials(rawCode: string): Promise<{
  normalized: string;
  formatted: string;
  syncId: string;
  authHash: string;
} | null> {
  if (!isValidSyncCodeFormat(rawCode)) return null;
  const normalized = normalizeSyncCode(rawCode);
  const [syncId, authHash] = await Promise.all([
    sha256Hex(`learnfun-sync-id::${normalized}`),
    sha256Hex(`learnfun-sync-auth::${normalized}`),
  ]);
  return {
    normalized,
    formatted: formatSyncCode(normalized),
    syncId,
    authHash,
  };
}

/**
 * Generates an 80-bit cryptographically random Family Sync Code using Web Crypto.
 * Each of the 16 characters is uniformly sampled from the 32-character alphabet (5 bits/char).
 */
function generateSyncCode(): string {
  const bytes = new Uint8Array(SYNC_CODE_LENGTH);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < SYNC_CODE_LENGTH; i++) {
    // 256 is an exact multiple of 32, so modulo 32 has zero bias
    out += SYNC_CODE_ALPHABET[bytes[i] & 31];
  }
  return formatSyncCode(out);
}

/** Constant-time secret hash comparison via fixed-size SHA-256 digest + timingSafeEqual. */
async function timingSafeHexEqual(provided: string, expected: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(a, b);
}

function extractBearerCode(request: Request): string | null {
  const auth = request.headers.get("Authorization");
  if (!auth) return null;
  const match = auth.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

async function getClientIpHash(request: Request): Promise<string> {
  const rawIp =
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "unknown";
  return sha256Hex(`learnfun-ip-rl::${rawIp}`);
}

async function isRateLimited(env: WorkerEnv, ipHash: string, now: number): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT ip_hash, fail_count, window_start FROM passcode_rate_limits WHERE ip_hash = ?`
  )
    .bind(ipHash)
    .first<RateLimitRow>();
  if (!row) return false;
  if (now - row.window_start > RATE_LIMIT_WINDOW_MS) return false;
  return row.fail_count >= RATE_LIMIT_MAX_FAILS;
}

async function recordFailedLogin(env: WorkerEnv, ipHash: string, now: number): Promise<void> {
  const row = await env.DB.prepare(
    `SELECT ip_hash, fail_count, window_start FROM passcode_rate_limits WHERE ip_hash = ?`
  )
    .bind(ipHash)
    .first<RateLimitRow>();

  if (!row || now - row.window_start > RATE_LIMIT_WINDOW_MS) {
    await env.DB.prepare(
      `INSERT OR REPLACE INTO passcode_rate_limits (ip_hash, fail_count, window_start)
       VALUES (?, 1, ?)`
    )
      .bind(ipHash, now)
      .run();
  } else {
    await env.DB.prepare(
      `UPDATE passcode_rate_limits SET fail_count = fail_count + 1 WHERE ip_hash = ?`
    )
      .bind(ipHash)
      .run();
  }
}

async function clearFailedLogin(env: WorkerEnv, ipHash: string): Promise<void> {
  await env.DB.prepare(`DELETE FROM passcode_rate_limits WHERE ip_hash = ?`)
    .bind(ipHash)
    .run();
}

/**
 * Keeps passcode_registry aligned with a FamilySpace after sync/create/push:
 * - Removes registry rows for deleted child profiles so their keys are freed.
 * - Best-effort registers any profiles not yet in passcode_registry.
 */
async function syncFamilyPasscodesBestEffort(
  env: WorkerEnv,
  syncId: string,
  formattedSyncCode: string,
  family: FamilySpace,
  now: number
): Promise<void> {
  const existingRows = await env.DB.prepare(
    `SELECT forward_hash, profile_id FROM passcode_registry WHERE sync_id = ?`
  )
    .bind(syncId)
    .all<{ forward_hash: string; profile_id: string }>();

  const aliveIds = new Set(family.profiles.map((p) => p.id));
  const registeredProfileIds = new Set<string>();

  for (const row of existingRows.results ?? []) {
    if (!aliveIds.has(row.profile_id)) {
      await env.DB.prepare(`DELETE FROM passcode_registry WHERE forward_hash = ?`)
        .bind(row.forward_hash)
        .run();
    } else {
      registeredProfileIds.add(row.profile_id);
    }
  }

  for (const profile of family.profiles) {
    if (registeredProfileIds.has(profile.id)) continue;
    const valid = validatePictureSequenceInput(profile.pictureSequence);
    if (!valid.ok) continue;
    const { forwardHash, reverseHash } = await hashGlobalPasscodePair(valid.sequence);
    const conflict = await env.DB.prepare(
      `SELECT profile_id FROM passcode_registry
       WHERE forward_hash IN (?, ?) OR reverse_hash IN (?, ?)
       LIMIT 1`
    )
      .bind(forwardHash, reverseHash, forwardHash, reverseHash)
      .first<{ profile_id: string }>();
    if (conflict) continue;

    await env.DB.prepare(
      `INSERT OR IGNORE INTO passcode_registry
       (forward_hash, reverse_hash, sync_id, sync_code, profile_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(forwardHash, reverseHash, syncId, formattedSyncCode, profile.id, now, now)
      .run();
  }
}

/** Streams request body up to MAX_BODY_BYTES so unbounded payloads cannot exhaust Worker memory. */
async function readBoundedJson(request: Request): Promise<
  { ok: true; data: Record<string, unknown> } | { ok: false; status: number; error: string }
> {
  const contentLength = request.headers.get("Content-Length");
  if (contentLength && Number(contentLength) > MAX_BODY_BYTES) {
    return { ok: false, status: 413, error: "Payload exceeds 2 MB limit." };
  }

  if (!request.body) {
    return { ok: false, status: 400, error: "Missing request body." };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        return { ok: false, status: 413, error: "Payload exceeds 2 MB limit." };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const parsed = JSON.parse(new TextDecoder().decode(merged));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: "Expected a JSON object." };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON body." };
  }
}

function parseValidatedFamily(rawFamily: unknown):
  | { ok: true; family: FamilySpace }
  | { ok: false; error: string } {
  if (!rawFamily || typeof rawFamily !== "object") {
    return { ok: false, error: "Missing family object." };
  }
  const checked = importFamilyJson(JSON.stringify(rawFamily));
  if (!checked.ok) return checked;
  return { ok: true, family: stripSyncSecretsForCloud(checked.family) };
}

function isUniqueConstraintError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes("UNIQUE constraint failed") || msg.includes("SQLITE_CONSTRAINT");
}

async function handleApi(request: Request, env: WorkerEnv): Promise<Response> {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: makeCorsHeaders(request) });
  }

  const url = new URL(request.url);
  const path = url.pathname;

  if (path === "/api/health" && request.method === "GET") {
    await env.DB.prepare("SELECT 1 AS ok").first();
    return jsonResponse(request, { ok: true, service: "learnfun-sync", db: "ok" });
  }

  // =========================================================================
  // Central 4-picture passcode registration (creates or updates cloud family)
  // =========================================================================
  if (path === "/api/passcode/register" && request.method === "POST") {
    const body = await readBoundedJson(request);
    if (!body.ok) return jsonResponse(request, { ok: false, error: body.error }, body.status);

    const validated = parseValidatedFamily(body.data.family);
    if (!validated.ok) return jsonResponse(request, { ok: false, error: validated.error }, 400);

    const profileId = typeof body.data.profileId === "string" ? body.data.profileId : "";
    const targetProfile = validated.family.profiles.find((p) => p.id === profileId);
    if (!targetProfile) {
      return jsonResponse(request, { ok: false, error: "Profile not found in family." }, 400);
    }

    const seqCheck = validatePictureSequenceInput(body.data.sequence ?? targetProfile.pictureSequence);
    if (!seqCheck.ok) {
      return jsonResponse(request, { ok: false, error: seqCheck.error }, 400);
    }

    const { forwardHash, reverseHash } = await hashGlobalPasscodePair(seqCheck.sequence);
    const now = Date.now();
    const rawBearer = extractBearerCode(request);

    // Case A: Family already has a cloud sync code -> authenticate, merge, update passcode atomically
    if (rawBearer) {
      const creds = await deriveSyncCredentials(rawBearer);
      if (!creds) {
        return jsonResponse(request, { ok: false, error: "Invalid Family Sync Code format." }, 400);
      }

      const row = await env.DB.prepare(
        `SELECT sync_id, auth_hash, family_id, revision, plan, payload_json, profile_count, trial_count, created_at, updated_at
         FROM family_spaces
         WHERE sync_id = ?`
      )
        .bind(creds.syncId)
        .first<FamilySpaceRow>();

      if (row) {
        const validAuth = await timingSafeHexEqual(creds.authHash, row.auth_hash);
        if (!validAuth) {
          return jsonResponse(request, { ok: false, error: "Unauthorized." }, 401);
        }

        const conflict = await env.DB.prepare(
          `SELECT sync_id, profile_id FROM passcode_registry
           WHERE forward_hash IN (?, ?) OR reverse_hash IN (?, ?)
           LIMIT 1`
        )
          .bind(forwardHash, reverseHash, forwardHash, reverseHash)
          .first<{ sync_id: string; profile_id: string }>();

        if (conflict && (conflict.sync_id !== creds.syncId || conflict.profile_id !== profileId)) {
          return jsonResponse(
            request,
            {
              ok: false,
              reason: "taken",
              error: "Another player already picked those 4 pictures. Swap one picture to make it yours.",
            },
            409
          );
        }

        const storedParsed = importFamilyJson(row.payload_json);
        const merged = storedParsed.ok
          ? stripSyncSecretsForCloud(mergeFamilySpaces(validated.family, storedParsed.family))
          : validated.family;
        const nextUpdatedAt = Math.max(now, merged.updatedAt);
        const finalFamily: FamilySpace = { ...merged, updatedAt: nextUpdatedAt };
        const nextRevision = row.revision + 1;
        const payloadJson = JSON.stringify(finalFamily);

        try {
          await env.DB.batch([
            env.DB.prepare(
              `DELETE FROM passcode_registry WHERE sync_id = ? AND profile_id = ?`
            ).bind(creds.syncId, profileId),
            env.DB.prepare(
              `INSERT INTO passcode_registry
               (forward_hash, reverse_hash, sync_id, sync_code, profile_id, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?)`
            ).bind(forwardHash, reverseHash, creds.syncId, creds.formatted, profileId, now, now),
            env.DB.prepare(
              `UPDATE family_spaces
               SET family_id = ?, revision = ?, plan = ?, payload_json = ?, profile_count = ?, trial_count = ?, updated_at = ?
               WHERE sync_id = ?`
            ).bind(
              finalFamily.id,
              nextRevision,
              finalFamily.plan,
              payloadJson,
              finalFamily.profiles.length,
              finalFamily.trials.length,
              nextUpdatedAt,
              creds.syncId
            ),
          ]);
        } catch (err) {
          if (isUniqueConstraintError(err)) {
            return jsonResponse(
              request,
              {
                ok: false,
                reason: "taken",
                error: "Another player already picked those 4 pictures. Swap one picture to make it yours.",
              },
              409
            );
          }
          throw err;
        }

        await syncFamilyPasscodesBestEffort(env, creds.syncId, creds.formatted, finalFamily, now);

        console.log(
          JSON.stringify({
            event: "passcode_register_existing",
            revision: nextRevision,
            profiles: finalFamily.profiles.length,
          })
        );

        return jsonResponse(request, {
          ok: true,
          syncCode: creds.formatted,
          revision: nextRevision,
          updatedAt: nextUpdatedAt,
          family: finalFamily,
        });
      }
      // If bearer sync space was deleted remotely, fall through to create a fresh cloud space
    }

    // Case B: Brand-new cloud family -> check global uniqueness and create space + passcode atomically
    const conflict = await env.DB.prepare(
      `SELECT profile_id FROM passcode_registry
       WHERE forward_hash IN (?, ?) OR reverse_hash IN (?, ?)
       LIMIT 1`
    )
      .bind(forwardHash, reverseHash, forwardHash, reverseHash)
      .first<{ profile_id: string }>();

    if (conflict) {
      return jsonResponse(
        request,
        {
          ok: false,
          reason: "taken",
          error: "Another player already picked those 4 pictures. Swap one picture to make it yours.",
        },
        409
      );
    }

    const cleanFamily: FamilySpace = {
      ...validated.family,
      updatedAt: Math.max(now, validated.family.updatedAt),
    };

    const syncCode = generateSyncCode();
    const creds = await deriveSyncCredentials(syncCode);
    if (!creds) {
      return jsonResponse(request, { ok: false, error: "Could not create sync key." }, 500);
    }
    const payloadJson = JSON.stringify(cleanFamily);

    try {
      await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO family_spaces
           (sync_id, auth_hash, family_id, revision, plan, payload_json, profile_count, trial_count, created_at, updated_at)
           VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`
        ).bind(
          creds.syncId,
          creds.authHash,
          cleanFamily.id,
          cleanFamily.plan,
          payloadJson,
          cleanFamily.profiles.length,
          cleanFamily.trials.length,
          now,
          cleanFamily.updatedAt
        ),
        env.DB.prepare(
          `INSERT INTO passcode_registry
           (forward_hash, reverse_hash, sync_id, sync_code, profile_id, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).bind(forwardHash, reverseHash, creds.syncId, creds.formatted, profileId, now, now),
      ]);
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        return jsonResponse(
          request,
          {
            ok: false,
            reason: "taken",
            error: "Another player already picked those 4 pictures. Swap one picture to make it yours.",
          },
          409
        );
      }
      throw err;
    }

    await syncFamilyPasscodesBestEffort(env, creds.syncId, creds.formatted, cleanFamily, now);

    console.log(
      JSON.stringify({
        event: "passcode_register_new",
        profiles: cleanFamily.profiles.length,
      })
    );

    return jsonResponse(
      request,
      {
        ok: true,
        syncCode: creds.formatted,
        revision: 1,
        updatedAt: cleanFamily.updatedAt,
        family: cleanFamily,
      },
      201
    );
  }

  // =========================================================================
  // Central 4-picture passcode login (works from any device, forward or reverse)
  // =========================================================================
  if (path === "/api/passcode/login" && request.method === "POST") {
    const now = Date.now();
    const ipHash = await getClientIpHash(request);
    if (await isRateLimited(env, ipHash, now)) {
      return jsonResponse(
        request,
        {
          ok: false,
          reason: "rate_limited",
          error: "Too many tries right now. Wait a few minutes and try again.",
        },
        429
      );
    }

    const body = await readBoundedJson(request);
    if (!body.ok) return jsonResponse(request, { ok: false, error: body.error }, body.status);

    const seqCheck = validatePictureSequenceInput(body.data.sequence);
    if (!seqCheck.ok) {
      await recordFailedLogin(env, ipHash, now);
      return jsonResponse(request, { ok: false, reason: "not_found", error: "Try again." }, 404);
    }

    const inputHash = await sha256Hex(`${PASSCODE_DOMAIN_PEPPER}::${seqCheck.sequence.join(">")}`);
    const regRow = await env.DB.prepare(
      `SELECT forward_hash, reverse_hash, sync_id, sync_code, profile_id, created_at, updated_at
       FROM passcode_registry
       WHERE forward_hash = ? OR reverse_hash = ?
       LIMIT 1`
    )
      .bind(inputHash, inputHash)
      .first<PasscodeRegistryRow>();

    if (!regRow) {
      await recordFailedLogin(env, ipHash, now);
      return jsonResponse(
        request,
        { ok: false, reason: "not_found", error: "No player found with those 4 pictures." },
        404
      );
    }

    const spaceRow = await env.DB.prepare(
      `SELECT sync_id, auth_hash, family_id, revision, plan, payload_json, profile_count, trial_count, created_at, updated_at
       FROM family_spaces
       WHERE sync_id = ?`
    )
      .bind(regRow.sync_id)
      .first<FamilySpaceRow>();

    if (!spaceRow) {
      await env.DB.prepare(`DELETE FROM passcode_registry WHERE forward_hash = ?`)
        .bind(regRow.forward_hash)
        .run();
      await recordFailedLogin(env, ipHash, now);
      return jsonResponse(
        request,
        { ok: false, reason: "not_found", error: "No player found with those 4 pictures." },
        404
      );
    }

    const parsed = importFamilyJson(spaceRow.payload_json);
    if (!parsed.ok) {
      return jsonResponse(request, { ok: false, error: "Stored cloud data could not be read." }, 500);
    }

    const cleanFamily = stripSyncSecretsForCloud(parsed.family);
    const matchedProfile = cleanFamily.profiles.find((p) => p.id === regRow.profile_id);
    if (!matchedProfile) {
      await env.DB.prepare(`DELETE FROM passcode_registry WHERE forward_hash = ?`)
        .bind(regRow.forward_hash)
        .run();
      await recordFailedLogin(env, ipHash, now);
      return jsonResponse(
        request,
        { ok: false, reason: "not_found", error: "No player found with those 4 pictures." },
        404
      );
    }

    await clearFailedLogin(env, ipHash);
    const mode = regRow.forward_hash === inputHash ? "child" : "parent";

    console.log(
      JSON.stringify({
        event: "passcode_login",
        mode,
        revision: spaceRow.revision,
        profiles: cleanFamily.profiles.length,
      })
    );

    return jsonResponse(request, {
      ok: true,
      mode,
      profileId: matchedProfile.id,
      syncCode: regRow.sync_code,
      revision: spaceRow.revision,
      updatedAt: spaceRow.updated_at,
      family: cleanFamily,
    });
  }

  // =========================================================================
  // Family Sync Code endpoints
  // =========================================================================
  if (path === "/api/sync/create" && request.method === "POST") {
    const body = await readBoundedJson(request);
    if (!body.ok) return jsonResponse(request, { ok: false, error: body.error }, body.status);

    const validated = parseValidatedFamily(body.data.family);
    if (!validated.ok) return jsonResponse(request, { ok: false, error: validated.error }, 400);

    const now = Date.now();
    const cleanFamily: FamilySpace = {
      ...validated.family,
      updatedAt: Math.max(now, validated.family.updatedAt),
    };

    const syncCode = generateSyncCode();
    const creds = await deriveSyncCredentials(syncCode);
    if (!creds) {
      return jsonResponse(request, { ok: false, error: "Could not create sync key." }, 500);
    }

    const payloadJson = JSON.stringify(cleanFamily);
    await env.DB.prepare(
      `INSERT INTO family_spaces
       (sync_id, auth_hash, family_id, revision, plan, payload_json, profile_count, trial_count, created_at, updated_at)
       VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        creds.syncId,
        creds.authHash,
        cleanFamily.id,
        cleanFamily.plan,
        payloadJson,
        cleanFamily.profiles.length,
        cleanFamily.trials.length,
        now,
        cleanFamily.updatedAt
      )
      .run();

    await syncFamilyPasscodesBestEffort(env, creds.syncId, creds.formatted, cleanFamily, now);

    console.log(
      JSON.stringify({
        event: "sync_create",
        profiles: cleanFamily.profiles.length,
        trials: cleanFamily.trials.length,
      })
    );

    return jsonResponse(
      request,
      {
        ok: true,
        syncCode: creds.formatted,
        revision: 1,
        updatedAt: cleanFamily.updatedAt,
        family: cleanFamily,
      },
      201
    );
  }

  // Authenticated endpoints require Bearer Family Sync Code
  if (
    path === "/api/sync/pull" ||
    path === "/api/sync/push" ||
    path === "/api/sync/space"
  ) {
    const rawCode = extractBearerCode(request);
    if (!rawCode) {
      return jsonResponse(request, { ok: false, error: "Missing Family Sync Code." }, 401);
    }
    const creds = await deriveSyncCredentials(rawCode);
    if (!creds) {
      return jsonResponse(request, { ok: false, error: "Invalid Family Sync Code format." }, 400);
    }

    const row = await env.DB.prepare(
      `SELECT sync_id, auth_hash, family_id, revision, plan, payload_json, profile_count, trial_count, created_at, updated_at
       FROM family_spaces
       WHERE sync_id = ?`
    )
      .bind(creds.syncId)
      .first<FamilySpaceRow>();

    if (!row) {
      return jsonResponse(request, { ok: false, error: "Family Sync Code not found." }, 404);
    }

    const validAuth = await timingSafeHexEqual(creds.authHash, row.auth_hash);
    if (!validAuth) {
      return jsonResponse(request, { ok: false, error: "Unauthorized." }, 401);
    }

    if (path === "/api/sync/pull" && request.method === "GET") {
      const parsed = importFamilyJson(row.payload_json);
      if (!parsed.ok) {
        return jsonResponse(request, { ok: false, error: "Stored cloud data could not be read." }, 500);
      }
      const clean = stripSyncSecretsForCloud(parsed.family);
      console.log(
        JSON.stringify({
          event: "sync_pull",
          revision: row.revision,
          profiles: clean.profiles.length,
          trials: clean.trials.length,
        })
      );
      return jsonResponse(request, {
        ok: true,
        revision: row.revision,
        updatedAt: row.updated_at,
        family: clean,
      });
    }

    if (path === "/api/sync/push" && request.method === "POST") {
      const body = await readBoundedJson(request);
      if (!body.ok) return jsonResponse(request, { ok: false, error: body.error }, body.status);

      const incoming = parseValidatedFamily(body.data.family);
      if (!incoming.ok) {
        return jsonResponse(request, { ok: false, error: incoming.error }, 400);
      }

      // Optimistic revision loop (up to 3 attempts) so two devices pushing concurrently both merge cleanly
      let currentRow: FamilySpaceRow | null = row;
      for (let attempt = 0; attempt < 3; attempt++) {
        if (!currentRow) {
          return jsonResponse(request, { ok: false, error: "Family Sync Code not found." }, 404);
        }
        const storedParsed = importFamilyJson(currentRow.payload_json);
        const merged = storedParsed.ok
          ? stripSyncSecretsForCloud(mergeFamilySpaces(incoming.family, storedParsed.family))
          : incoming.family;

        const now = Date.now();
        const nextUpdatedAt = Math.max(now, merged.updatedAt);
        const finalFamily: FamilySpace = { ...merged, updatedAt: nextUpdatedAt };
        const nextRevision = currentRow.revision + 1;
        const payloadJson = JSON.stringify(finalFamily);

        const updateResult = await env.DB.prepare(
          `UPDATE family_spaces
           SET family_id = ?, revision = ?, plan = ?, payload_json = ?, profile_count = ?, trial_count = ?, updated_at = ?
           WHERE sync_id = ? AND revision = ?`
        )
          .bind(
            finalFamily.id,
            nextRevision,
            finalFamily.plan,
            payloadJson,
            finalFamily.profiles.length,
            finalFamily.trials.length,
            nextUpdatedAt,
            creds.syncId,
            currentRow.revision
          )
          .run();

        if ((updateResult.meta?.changes ?? 0) > 0) {
          await syncFamilyPasscodesBestEffort(env, creds.syncId, creds.formatted, finalFamily, now);

          console.log(
            JSON.stringify({
              event: "sync_push",
              revision: nextRevision,
              profiles: finalFamily.profiles.length,
              trials: finalFamily.trials.length,
            })
          );
          return jsonResponse(request, {
            ok: true,
            revision: nextRevision,
            updatedAt: nextUpdatedAt,
            family: finalFamily,
          });
        }

        // Concurrent write occurred; reload freshest row and re-merge
        currentRow = await env.DB.prepare(
          `SELECT sync_id, auth_hash, family_id, revision, plan, payload_json, profile_count, trial_count, created_at, updated_at
           FROM family_spaces
           WHERE sync_id = ?`
        )
          .bind(creds.syncId)
          .first<FamilySpaceRow>();
      }

      return jsonResponse(request, { ok: false, error: "Sync conflict — please try again." }, 409);
    }

    if (path === "/api/sync/space" && request.method === "DELETE") {
      await env.DB.batch([
        env.DB.prepare(`DELETE FROM passcode_registry WHERE sync_id = ?`).bind(creds.syncId),
        env.DB.prepare(`DELETE FROM family_spaces WHERE sync_id = ?`).bind(creds.syncId),
      ]);
      console.log(JSON.stringify({ event: "sync_delete" }));
      return jsonResponse(request, { ok: true, deleted: true });
    }

    return jsonResponse(request, { ok: false, error: "Method not allowed." }, 405);
  }

  return jsonResponse(request, { ok: false, error: "Not found." }, 404);
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        return await handleApi(request, env);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(
          JSON.stringify({
            event: "api_error",
            path: url.pathname,
            method: request.method,
            error: message,
          })
        );
        return jsonResponse(request, { ok: false, error: "Internal server error." }, 500);
      }
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<WorkerEnv>;
