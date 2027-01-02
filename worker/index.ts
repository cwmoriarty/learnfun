import type { WorkerEnv } from "../cloudflare.config";
import { importFamilyJson, capTrialsFairly } from "../src/engine/familyCodec";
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
  isValidLoginSequence,
  isValidStoredProfileSequence,
} from "../src/engine/pictureAuth";
import {
  FAMILY_PASSCODE_MAX,
  FAMILY_PASSCODE_MIN,
  formatFamilyPasscode,
  isLegacyChildNumberRange,
  isValidFamilyPasscodeFormat,
  normalizeFamilyPasscode,
} from "../src/engine/familyPasscode";
import type { FamilySpace, TrialRecord } from "../src/types/models";

const MAX_BODY_BYTES = 2_000_000;
const PASSCODE_DOMAIN_PEPPER = "learnfun-global-passcode-v1";
const FAMILY_PASSCODE_PEPPER = "learnfun-family-passcode-v1";
const FAMILY_PIN_PEPPER = "learnfun-family-pin-v1";
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_MAX_FAILS = 10;
const REGISTER_RATE_LIMIT_MAX = 30;
const CREATE_RATE_LIMIT_MAX = 10;
const TELEMETRY_RATE_LIMIT_MAX = 30;
const MAX_TRIAL_JSON_BYTES = 4096;
const MAX_TRIAL_ID_LEN = 128;

const SECURITY_HEADERS: Record<string, string> = {
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
};

const LEGAL_PAGE_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";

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

interface FamilyPasscodeRow {
  passcode_hash: string;
  sync_id: string;
  sync_code: string;
  family_passcode: string;
  pin_hash: string;
  claimed_at: number;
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
    origin === "null"
  ) {
    return origin;
  }
  const reqHost = new URL(request.url).hostname;
  const isLocalDev = reqHost === "localhost" || reqHost === "127.0.0.1";
  if (isLocalDev && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    return origin;
  }
  return null;
}

function makeCorsHeaders(request: Request): Headers {
  const headers = new Headers({
    ...SECURITY_HEADERS,
    "Cache-Control": "no-store",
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

async function enforceEdgeRateLimit(
  request: Request,
  env: WorkerEnv,
  scope: string
): Promise<boolean> {
  if (!env.API_LIMITER) return true;
  const rawIp =
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "unknown";
  try {
    const { success } = await env.API_LIMITER.limit({ key: `${scope}:${rawIp.slice(0, 64)}` });
    return Boolean(success);
  } catch {
    return true;
  }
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

function validatePictureSequenceInput(
  raw: unknown,
  mode: "register" | "login" = "register"
): { ok: true; sequence: string[] } | { ok: false; error: string } {
  if (!Array.isArray(raw) || !raw.every((item): item is string => typeof item === "string")) {
    return { ok: false, error: "Picture key format is invalid." };
  }
  const valid =
    mode === "login" ? isValidLoginSequence(raw) : isValidStoredProfileSequence(raw);
  if (!valid) {
    return {
      ok: false,
      error: "Picture key must be a valid 5-step category key (or legacy 4-picture key).",
    };
  }
  return { ok: true, sequence: raw };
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

/**
 * Generates an unbiased cryptographically random 7-digit Family Passcode
 * in `200-0000`..`999-9999` (8,000,000 unique grown-up family codes).
 */
function generateFamilyPasscode(): string {
  const span = FAMILY_PASSCODE_MAX - FAMILY_PASSCODE_MIN + 1;
  const maxUnbiased = Math.floor(0x1_0000_0000 / span) * span;
  const buf = new Uint32Array(1);
  while (true) {
    crypto.getRandomValues(buf);
    if (buf[0] < maxUnbiased) {
      return formatFamilyPasscode(String(FAMILY_PASSCODE_MIN + (buf[0] % span)));
    }
  }
}

async function hashFamilyPasscode(raw: string): Promise<string> {
  return sha256Hex(`${FAMILY_PASSCODE_PEPPER}::${normalizeFamilyPasscode(raw)}`);
}

async function hashFamilyPin(syncId: string, pin: string): Promise<string> {
  return sha256Hex(`${FAMILY_PIN_PEPPER}::${syncId}::${pin.trim()}`);
}

function isValidFourDigitPin(raw: unknown): raw is string {
  return typeof raw === "string" && /^\d{4}$/.test(raw.trim());
}

async function getFamilyPasscodeMeta(
  env: WorkerEnv,
  syncId: string
): Promise<{ familyPasscode: string; claimedAt: number } | null> {
  try {
    const row = await env.DB.prepare(
      `SELECT family_passcode, claimed_at FROM family_passcodes WHERE sync_id = ? LIMIT 1`
    )
      .bind(syncId)
      .first<{ family_passcode: string; claimed_at: number }>();
    if (!row) return null;
    return { familyPasscode: row.family_passcode, claimedAt: row.claimed_at };
  } catch {
    return null;
  }
}

async function insertUniqueFamilyPasscode(
  env: WorkerEnv,
  syncId: string,
  formattedSyncCode: string,
  pinHash: string,
  now: number
): Promise<string | null> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = generateFamilyPasscode();
    const passcodeHash = await hashFamilyPasscode(candidate);
    try {
      await env.DB.prepare(
        `INSERT INTO family_passcodes
         (passcode_hash, sync_id, sync_code, family_passcode, pin_hash, claimed_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
        .bind(passcodeHash, syncId, formattedSyncCode, candidate, pinHash, now, now)
        .run();
      return candidate;
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        // Check if sync_id already received a passcode concurrently
        const existing = await getFamilyPasscodeMeta(env, syncId);
        if (existing) return existing.familyPasscode;
        continue;
      }
      throw err;
    }
  }
  return null;
}

/** Constant-time secret hash comparison via fixed-size SHA-256 digest + timingSafeEqual. */
async function timingSafeHexEqual(provided: string, expected: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const subtle = crypto.subtle as SubtleCrypto & {
    timingSafeEqual?: (x: ArrayBuffer, y: ArrayBuffer) => boolean;
  };
  if (typeof subtle.timingSafeEqual === "function") {
    return subtle.timingSafeEqual(a, b);
  }
  const va = new Uint8Array(a);
  const vb = new Uint8Array(b);
  if (va.length !== vb.length) return false;
  let diff = 0;
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i];
  return diff === 0;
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

async function isRateLimited(
  env: WorkerEnv,
  ipHash: string,
  now: number,
  maxCount = RATE_LIMIT_MAX_FAILS
): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT ip_hash, fail_count, window_start FROM passcode_rate_limits WHERE ip_hash = ?`
  )
    .bind(ipHash)
    .first<RateLimitRow>();
  if (!row) return false;
  if (now - row.window_start > RATE_LIMIT_WINDOW_MS) return false;
  return row.fail_count >= maxCount;
}

async function recordRateLimitHit(env: WorkerEnv, ipHash: string, now: number): Promise<void> {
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

  // Opportunistically prune expired rate-limit windows so the table stays bounded
  const expiredBefore = now - RATE_LIMIT_WINDOW_MS * 2;
  await env.DB.prepare(`DELETE FROM passcode_rate_limits WHERE window_start < ?`)
    .bind(expiredBefore)
    .run();
}

async function recordFailedLogin(env: WorkerEnv, ipHash: string, now: number): Promise<void> {
  await recordRateLimitHit(env, ipHash, now);
}

async function clearFailedLogin(env: WorkerEnv, ipHash: string): Promise<void> {
  await env.DB.prepare(`DELETE FROM passcode_rate_limits WHERE ip_hash = ?`)
    .bind(ipHash)
    .run();
}

/**
 * Hydrates append-only `trial_events` into a FamilySpace snapshot, reading newest first
 * (DESC) so high-volume families never silently lose recent trials past the 2,000-row cap,
 * and ignoring trials belonging to deleted profiles.
 */
async function hydrateDeltaTrials(
  env: WorkerEnv,
  syncId: string,
  family: FamilySpace
): Promise<FamilySpace> {
  const deltaRows = await env.DB.prepare(
    `SELECT trial_json FROM trial_events WHERE sync_id = ? ORDER BY timestamp DESC LIMIT 2000`
  )
    .bind(syncId)
    .all<{ trial_json: string }>();

  if (!deltaRows.results || deltaRows.results.length === 0) {
    return family;
  }

  const aliveProfileIds = new Set(family.profiles.map((p) => p.id));
  const trialMap = new Map<string, TrialRecord>();
  for (const t of family.trials) {
    if (aliveProfileIds.has(t.profileId)) {
      trialMap.set(t.id, t);
    }
  }
  for (const dr of deltaRows.results) {
    try {
      const parsedTrial = JSON.parse(dr.trial_json) as TrialRecord;
      if (
        parsedTrial &&
        typeof parsedTrial.id === "string" &&
        typeof parsedTrial.profileId === "string" &&
        aliveProfileIds.has(parsedTrial.profileId) &&
        !trialMap.has(parsedTrial.id)
      ) {
        trialMap.set(parsedTrial.id, parsedTrial);
      }
    } catch {
      // Skip malformed delta row
    }
  }

  return {
    ...family,
    trials: capTrialsFairly(
      Array.from(trialMap.values()).sort((a, b) => a.timestamp - b.timestamp)
    ),
  };
}

/**
 * Prunes `trial_events` rows that are either already folded into `family_spaces.payload_json`
 * or belong to deleted child profiles (COPPA deletion compliance + bounded table growth).
 */
async function pruneFoldedAndDeletedTrials(
  env: WorkerEnv,
  syncId: string,
  family: FamilySpace
): Promise<void> {
  const aliveProfileIds = new Set(family.profiles.map((p) => p.id));
  if (aliveProfileIds.size === 0) {
    await env.DB.prepare(`DELETE FROM trial_events WHERE sync_id = ?`).bind(syncId).run();
    return;
  }

  const foldedTrialIds = new Set(family.trials.map((t) => t.id));
  const existing = await env.DB.prepare(
    `SELECT trial_id, profile_id FROM trial_events WHERE sync_id = ? LIMIT 2500`
  )
    .bind(syncId)
    .all<{ trial_id: string; profile_id: string }>();

  const toDelete: string[] = [];
  for (const r of existing.results ?? []) {
    if (!aliveProfileIds.has(r.profile_id) || foldedTrialIds.has(r.trial_id)) {
      toDelete.push(r.trial_id);
    }
  }

  const CHUNK = 50;
  for (let i = 0; i < toDelete.length; i += CHUNK) {
    const batch = toDelete.slice(i, i + CHUNK);
    const placeholders = batch.map(() => "?").join(", ");
    await env.DB.prepare(
      `DELETE FROM trial_events WHERE sync_id = ? AND trial_id IN (${placeholders})`
    )
      .bind(syncId, ...batch)
      .run();
  }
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
  const reqOrigin = request.headers.get("Origin");
  if (request.method === "OPTIONS") {
    if (reqOrigin && !resolveAllowedOrigin(request)) {
      return jsonResponse(request, { ok: false, error: "Origin not allowed." }, 403);
    }
    return new Response(null, { status: 204, headers: makeCorsHeaders(request) });
  }

  if (reqOrigin && !resolveAllowedOrigin(request)) {
    return jsonResponse(request, { ok: false, error: "Origin not allowed." }, 403);
  }

  const url = new URL(request.url);
  const path = url.pathname;

  if (path === "/api/health" && request.method === "GET") {
    const since = Date.now() - 24 * 60 * 60 * 1000;
    const errRow = await env.DB.prepare(
      `SELECT COALESCE(SUM(count), 0) AS total FROM error_events WHERE last_seen >= ?`
    )
      .bind(since)
      .first<{ total: number }>();
    return jsonResponse(request, {
      ok: true,
      service: "learnfun-sync",
      version: "2.0.0",
      db: "ok",
      errorsLast24h: errRow?.total ?? 0,
    });
  }

  // COPPA-safe zero-PII deduplicated error telemetry endpoint
  if (path === "/api/telemetry/error" && request.method === "POST") {
    const now = Date.now();
    if (!(await enforceEdgeRateLimit(request, env, "telemetry"))) {
      return jsonResponse(request, { ok: false, reason: "rate_limited", error: "Too many requests." }, 429);
    }
    const errIpHash = `err::${await getClientIpHash(request)}`;
    if (await isRateLimited(env, errIpHash, now, TELEMETRY_RATE_LIMIT_MAX)) {
      return jsonResponse(request, { ok: false, reason: "rate_limited", error: "Too many requests." }, 429);
    }
    const body = await readBoundedJson(request);
    if (!body.ok) return jsonResponse(request, { ok: false, error: body.error }, body.status);
    await recordRateLimitHit(env, errIpHash, now);
    const kind = String(body.data.kind ?? "runtime_error").replace(/[^a-z0-9_]/gi, "").slice(0, 32) || "runtime_error";
    const source = String(body.data.source ?? "client").replace(/[^a-z0-9_]/gi, "").slice(0, 16) || "client";
    const route = String(body.data.route ?? "app").replace(/[^a-z0-9_:/-]/gi, "").slice(0, 48) || "app";
    const appVersion = String(body.data.appVersion ?? "unknown").replace(/[^a-z0-9._-]/gi, "").slice(0, 24) || "unknown";
    const rawMsg = String(body.data.message ?? "Unknown error")
      .replace(/[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}/gi, "[REDACTED]")
      .replace(/\b\d{3}-\d{4}\b/g, "[REDACTED]")
      .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[REDACTED]")
      .slice(0, 220);

    const fp = await sha256Hex(`${source}|${kind}|${route}|${rawMsg.slice(0, 120)}`);
    await env.DB.prepare(
      `INSERT INTO error_events (fingerprint, source, kind, message, route, app_version, count, first_seen, last_seen)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
       ON CONFLICT(fingerprint) DO UPDATE SET
         count = count + 1,
         app_version = excluded.app_version,
         last_seen = excluded.last_seen`
    )
      .bind(fp, source, kind, rawMsg, route, appVersion, now, now)
      .run();

    console.log(JSON.stringify({ event: "telemetry_error", source, kind, route, appVersion }));
    return jsonResponse(request, { ok: true });
  }

  // =========================================================================
  // Central picture passcode registration (creates or updates cloud family)
  // =========================================================================
  if (path === "/api/passcode/register" && request.method === "POST") {
    const now = Date.now();
    if (!(await enforceEdgeRateLimit(request, env, "register"))) {
      return jsonResponse(
        request,
        {
          ok: false,
          reason: "rate_limited",
          error: "Too many new accounts right now. Wait a few minutes and try again.",
        },
        429
      );
    }
    const regIpHash = `reg::${await getClientIpHash(request)}`;
    if (await isRateLimited(env, regIpHash, now, REGISTER_RATE_LIMIT_MAX)) {
      return jsonResponse(
        request,
        {
          ok: false,
          reason: "rate_limited",
          error: "Too many new accounts right now. Wait a few minutes and try again.",
        },
        429
      );
    }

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
    const rawBearer = extractBearerCode(request);

    // Case A: Family already has a cloud sync code -> authenticate, merge, update passcode with optimistic lock
    if (rawBearer) {
      const creds = await deriveSyncCredentials(rawBearer);
      if (!creds) {
        return jsonResponse(request, { ok: false, error: "Invalid Family Sync Code format." }, 400);
      }

      let currentRow = await env.DB.prepare(
        `SELECT sync_id, auth_hash, family_id, revision, plan, payload_json, profile_count, trial_count, created_at, updated_at
         FROM family_spaces
         WHERE sync_id = ?`
      )
        .bind(creds.syncId)
        .first<FamilySpaceRow>();

      if (currentRow) {
        const validAuth = await timingSafeHexEqual(creds.authHash, currentRow.auth_hash);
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
          await recordRateLimitHit(env, regIpHash, now);
          return jsonResponse(
            request,
            {
              ok: false,
              reason: "taken",
              error: "Another player already picked those pictures. Swap one picture to make it yours.",
            },
            409
          );
        }

        for (let attempt = 0; attempt < 3; attempt++) {
          if (!currentRow) break;
          const storedParsed = importFamilyJson(currentRow.payload_json);
          const merged = storedParsed.ok
            ? stripSyncSecretsForCloud(mergeFamilySpaces(validated.family, storedParsed.family))
            : validated.family;
          const hydrated = await hydrateDeltaTrials(env, creds.syncId, merged);
          const nextUpdatedAt = Math.max(now, hydrated.updatedAt);
          const finalFamily: FamilySpace = { ...hydrated, updatedAt: nextUpdatedAt };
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
              ]);
            } catch (err) {
              if (isUniqueConstraintError(err)) {
                return jsonResponse(
                  request,
                  {
                    ok: false,
                    reason: "taken",
                    error: "Another player already picked those pictures. Swap one picture to make it yours.",
                  },
                  409
                );
              }
              throw err;
            }

            await syncFamilyPasscodesBestEffort(env, creds.syncId, creds.formatted, finalFamily, now);
            await pruneFoldedAndDeletedTrials(env, creds.syncId, finalFamily);
            await recordRateLimitHit(env, regIpHash, now);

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
      await recordRateLimitHit(env, regIpHash, now);
      return jsonResponse(
        request,
        {
          ok: false,
          reason: "taken",
          error: "Another player already picked those pictures. Swap one picture to make it yours.",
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
            error: "Another player already picked those pictures. Swap one picture to make it yours.",
          },
          409
        );
      }
      throw err;
    }

    await syncFamilyPasscodesBestEffort(env, creds.syncId, creds.formatted, cleanFamily, now);
    await recordRateLimitHit(env, regIpHash, now);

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
    if (!(await enforceEdgeRateLimit(request, env, "login"))) {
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

    const seqCheck = validatePictureSequenceInput(body.data.sequence, "login");
    if (!seqCheck.ok) {
      await recordFailedLogin(env, ipHash, now);
      return jsonResponse(request, { ok: false, reason: "not_found", error: "Try again." }, 404);
    }

    const inputHash = await sha256Hex(`${PASSCODE_DOMAIN_PEPPER}::${seqCheck.sequence.join(">")}`);
    // Kid sign-in only (forward 5-picture passcode; reversed grown-up picture pass is retired)
    const regRow = await env.DB.prepare(
      `SELECT forward_hash, reverse_hash, sync_id, sync_code, profile_id, created_at, updated_at
       FROM passcode_registry
       WHERE forward_hash = ?
       LIMIT 1`
    )
      .bind(inputHash)
      .first<PasscodeRegistryRow>();

    if (!regRow) {
      await recordFailedLogin(env, ipHash, now);
      return jsonResponse(
        request,
        { ok: false, reason: "not_found", error: "No player found with those pictures." },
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
        { ok: false, reason: "not_found", error: "No player found with those pictures." },
        404
      );
    }

    const parsed = importFamilyJson(spaceRow.payload_json);
    if (!parsed.ok) {
      return jsonResponse(request, { ok: false, error: "Stored cloud data could not be read." }, 500);
    }

    const cleanFamily = await hydrateDeltaTrials(
      env,
      regRow.sync_id,
      stripSyncSecretsForCloud(parsed.family)
    );
    const matchedProfile = cleanFamily.profiles.find((p) => p.id === regRow.profile_id);
    if (!matchedProfile) {
      await env.DB.prepare(`DELETE FROM passcode_registry WHERE forward_hash = ?`)
        .bind(regRow.forward_hash)
        .run();
      await recordFailedLogin(env, ipHash, now);
      return jsonResponse(
        request,
        { ok: false, reason: "not_found", error: "No player found with those pictures." },
        404
      );
    }

    await clearFailedLogin(env, ipHash);
    const familyMeta = await getFamilyPasscodeMeta(env, regRow.sync_id);

    console.log(
      JSON.stringify({
        event: "passcode_login",
        mode: "child",
        revision: spaceRow.revision,
        profiles: cleanFamily.profiles.length,
      })
    );

    return jsonResponse(request, {
      ok: true,
      mode: "child",
      profileId: matchedProfile.id,
      syncCode: regRow.sync_code,
      familyPasscode: familyMeta?.familyPasscode,
      claimedAt: familyMeta?.claimedAt ?? cleanFamily.claimedAt,
      revision: spaceRow.revision,
      updatedAt: spaceRow.updated_at,
      family: cleanFamily,
    });
  }

  // =========================================================================
  // Grown-up Family Account Claim / Registration (issues 7-digit Family Passcode)
  // =========================================================================
  if (path === "/api/family/claim" && request.method === "POST") {
    const now = Date.now();
    if (!(await enforceEdgeRateLimit(request, env, "claim"))) {
      return jsonResponse(
        request,
        { ok: false, reason: "rate_limited", error: "Too many requests right now. Wait a few minutes." },
        429
      );
    }
    const claimIpHash = `claim::${await getClientIpHash(request)}`;
    if (await isRateLimited(env, claimIpHash, now, CREATE_RATE_LIMIT_MAX)) {
      return jsonResponse(
        request,
        { ok: false, reason: "rate_limited", error: "Too many requests right now. Wait a few minutes." },
        429
      );
    }

    const body = await readBoundedJson(request);
    if (!body.ok) return jsonResponse(request, { ok: false, error: body.error }, body.status);

    if (!isValidFourDigitPin(body.data.pin)) {
      return jsonResponse(request, { ok: false, error: "Choose a 4-digit number PIN." }, 400);
    }
    const pin = body.data.pin.trim();

    const validated = parseValidatedFamily(body.data.family);
    if (!validated.ok) return jsonResponse(request, { ok: false, error: validated.error }, 400);

    const rawLabel = typeof body.data.familyLabel === "string" ? body.data.familyLabel.trim().slice(0, 48) : "";
    const familyLabel = rawLabel || validated.family.label || "My Family";
    const rawBearer = extractBearerCode(request);

    // Case A: Claiming an existing synced family (e.g. kids already playing on this device)
    if (rawBearer) {
      const creds = await deriveSyncCredentials(rawBearer);
      if (!creds) {
        return jsonResponse(request, { ok: false, error: "Invalid sync credentials." }, 400);
      }

      let currentRow = await env.DB.prepare(
        `SELECT sync_id, auth_hash, family_id, revision, plan, payload_json, profile_count, trial_count, created_at, updated_at
         FROM family_spaces
         WHERE sync_id = ?`
      )
        .bind(creds.syncId)
        .first<FamilySpaceRow>();

      if (currentRow) {
        const validAuth = await timingSafeHexEqual(creds.authHash, currentRow.auth_hash);
        if (!validAuth) {
          return jsonResponse(request, { ok: false, error: "Unauthorized." }, 401);
        }

        const pinHash = await hashFamilyPin(creds.syncId, pin);
        const existingPass = await env.DB.prepare(
          `SELECT family_passcode, claimed_at FROM family_passcodes WHERE sync_id = ? LIMIT 1`
        )
          .bind(creds.syncId)
          .first<{ family_passcode: string; claimed_at: number }>();

        const claimedAt = existingPass?.claimed_at ?? now;
        let familyPasscode: string | null = existingPass?.family_passcode ?? null;

        if (existingPass) {
          await env.DB.prepare(
            `UPDATE family_passcodes SET pin_hash = ?, updated_at = ? WHERE sync_id = ?`
          )
            .bind(pinHash, now, creds.syncId)
            .run();
        } else {
          familyPasscode = await insertUniqueFamilyPasscode(
            env,
            creds.syncId,
            creds.formatted,
            pinHash,
            claimedAt
          );
        }

        if (!familyPasscode) {
          return jsonResponse(request, { ok: false, error: "Could not issue family passcode. Try again." }, 500);
        }

        for (let attempt = 0; attempt < 3; attempt++) {
          if (!currentRow) break;
          const storedParsed = importFamilyJson(currentRow.payload_json);
          const merged = storedParsed.ok
            ? stripSyncSecretsForCloud(mergeFamilySpaces(validated.family, storedParsed.family))
            : validated.family;
          const hydrated = await hydrateDeltaTrials(env, creds.syncId, merged);
          const nextUpdatedAt = Math.max(now, hydrated.updatedAt);
          const finalFamily: FamilySpace = {
            ...hydrated,
            label: familyLabel,
            claimedAt,
            updatedAt: nextUpdatedAt,
          };
          const nextRevision = currentRow.revision + 1;

          const updateResult = await env.DB.prepare(
            `UPDATE family_spaces
             SET family_id = ?, revision = ?, plan = ?, payload_json = ?, profile_count = ?, trial_count = ?, updated_at = ?
             WHERE sync_id = ? AND revision = ?`
          )
            .bind(
              finalFamily.id,
              nextRevision,
              finalFamily.plan,
              JSON.stringify(finalFamily),
              finalFamily.profiles.length,
              finalFamily.trials.length,
              nextUpdatedAt,
              creds.syncId,
              currentRow.revision
            )
            .run();

          if ((updateResult.meta?.changes ?? 0) > 0) {
            await syncFamilyPasscodesBestEffort(env, creds.syncId, creds.formatted, finalFamily, now);
            await pruneFoldedAndDeletedTrials(env, creds.syncId, finalFamily);
            await recordRateLimitHit(env, claimIpHash, now);

            console.log(
              JSON.stringify({
                event: "family_claim_existing",
                revision: nextRevision,
                profiles: finalFamily.profiles.length,
              })
            );

            return jsonResponse(request, {
              ok: true,
              familyPasscode,
              syncCode: creds.formatted,
              claimedAt,
              revision: nextRevision,
              updatedAt: nextUpdatedAt,
              family: finalFamily,
            });
          }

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
    }

    // Case B: Brand-new family registration (or first-time cloud sync of a local device)
    const syncCode = generateSyncCode();
    const creds = await deriveSyncCredentials(syncCode);
    if (!creds) {
      return jsonResponse(request, { ok: false, error: "Could not create family space." }, 500);
    }

    const cleanFamily: FamilySpace = {
      ...validated.family,
      label: familyLabel,
      claimedAt: now,
      updatedAt: Math.max(now, validated.family.updatedAt),
    };

    const pinHash = await hashFamilyPin(creds.syncId, pin);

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
        JSON.stringify(cleanFamily),
        cleanFamily.profiles.length,
        cleanFamily.trials.length,
        now,
        cleanFamily.updatedAt
      )
      .run();

    const familyPasscode = await insertUniqueFamilyPasscode(
      env,
      creds.syncId,
      creds.formatted,
      pinHash,
      now
    );

    if (!familyPasscode) {
      await env.DB.prepare(`DELETE FROM family_spaces WHERE sync_id = ?`).bind(creds.syncId).run();
      return jsonResponse(request, { ok: false, error: "Could not issue family passcode. Try again." }, 500);
    }

    await syncFamilyPasscodesBestEffort(env, creds.syncId, creds.formatted, cleanFamily, now);
    await recordRateLimitHit(env, claimIpHash, now);

    console.log(
      JSON.stringify({
        event: "family_claim_new",
        profiles: cleanFamily.profiles.length,
      })
    );

    return jsonResponse(
      request,
      {
        ok: true,
        familyPasscode,
        syncCode: creds.formatted,
        claimedAt: now,
        revision: 1,
        updatedAt: cleanFamily.updatedAt,
        family: cleanFamily,
      },
      201
    );
  }

  // =========================================================================
  // Grown-up 7-Digit Family Passcode + 4-Digit PIN Login (works on any device)
  // =========================================================================
  if (path === "/api/family/login" && request.method === "POST") {
    const now = Date.now();
    if (!(await enforceEdgeRateLimit(request, env, "family_login"))) {
      return jsonResponse(
        request,
        { ok: false, reason: "rate_limited", error: "Too many tries right now. Wait a few minutes and try again." },
        429
      );
    }
    const ipHash = `famlogin::${await getClientIpHash(request)}`;
    if (await isRateLimited(env, ipHash, now)) {
      return jsonResponse(
        request,
        { ok: false, reason: "rate_limited", error: "Too many tries right now. Wait a few minutes and try again." },
        429
      );
    }

    const body = await readBoundedJson(request);
    if (!body.ok) return jsonResponse(request, { ok: false, error: body.error }, body.status);

    const rawPasscode = typeof body.data.passcode === "string" ? body.data.passcode : "";
    if (isLegacyChildNumberRange(rawPasscode)) {
      return jsonResponse(
        request,
        {
          ok: false,
          reason: "legacy_child_number",
          error:
            "That looks like a child's picture number. Sign in with their 5 pictures, then tap Claim family account to get your 7-digit Family Passcode.",
        },
        400
      );
    }

    if (!isValidFamilyPasscodeFormat(rawPasscode) || !isValidFourDigitPin(body.data.pin)) {
      await recordFailedLogin(env, ipHash, now);
      return jsonResponse(
        request,
        { ok: false, reason: "invalid_credentials", error: "Enter your 7-digit family passcode and 4-digit PIN." },
        400
      );
    }

    const passcodeHash = await hashFamilyPasscode(rawPasscode);
    const passRow = await env.DB.prepare(
      `SELECT passcode_hash, sync_id, sync_code, family_passcode, pin_hash, claimed_at, updated_at
       FROM family_passcodes
       WHERE passcode_hash = ?
       LIMIT 1`
    )
      .bind(passcodeHash)
      .first<FamilyPasscodeRow>();

    if (!passRow) {
      await recordFailedLogin(env, ipHash, now);
      return jsonResponse(
        request,
        { ok: false, reason: "invalid_credentials", error: "Family passcode or PIN didn't match. Check both and try again." },
        401
      );
    }

    const providedPinHash = await hashFamilyPin(passRow.sync_id, body.data.pin.trim());
    const pinMatches = await timingSafeHexEqual(providedPinHash, passRow.pin_hash);
    if (!pinMatches) {
      await recordFailedLogin(env, ipHash, now);
      return jsonResponse(
        request,
        { ok: false, reason: "invalid_credentials", error: "Family passcode or PIN didn't match. Check both and try again." },
        401
      );
    }

    const spaceRow = await env.DB.prepare(
      `SELECT sync_id, auth_hash, family_id, revision, plan, payload_json, profile_count, trial_count, created_at, updated_at
       FROM family_spaces
       WHERE sync_id = ?`
    )
      .bind(passRow.sync_id)
      .first<FamilySpaceRow>();

    if (!spaceRow) {
      await env.DB.prepare(`DELETE FROM family_passcodes WHERE passcode_hash = ?`)
        .bind(passRow.passcode_hash)
        .run();
      await recordFailedLogin(env, ipHash, now);
      return jsonResponse(
        request,
        { ok: false, reason: "not_found", error: "Family account not found." },
        404
      );
    }

    const parsed = importFamilyJson(spaceRow.payload_json);
    if (!parsed.ok) {
      return jsonResponse(request, { ok: false, error: "Stored cloud data could not be read." }, 500);
    }

    const cleanFamily = await hydrateDeltaTrials(
      env,
      passRow.sync_id,
      stripSyncSecretsForCloud(parsed.family)
    );
    await clearFailedLogin(env, ipHash);

    console.log(
      JSON.stringify({
        event: "family_login",
        revision: spaceRow.revision,
        profiles: cleanFamily.profiles.length,
      })
    );

    return jsonResponse(request, {
      ok: true,
      familyPasscode: passRow.family_passcode,
      syncCode: passRow.sync_code,
      claimedAt: passRow.claimed_at,
      revision: spaceRow.revision,
      updatedAt: spaceRow.updated_at,
      family: {
        ...cleanFamily,
        claimedAt: cleanFamily.claimedAt ?? passRow.claimed_at,
      },
    });
  }

  // =========================================================================
  // Sync updated 4-digit Parent PIN to D1 (authenticated Bearer syncCode)
  // =========================================================================
  if (path === "/api/family/pin" && request.method === "POST") {
    const rawCode = extractBearerCode(request);
    if (!rawCode) {
      return jsonResponse(request, { ok: false, error: "Missing sync credentials." }, 401);
    }
    const creds = await deriveSyncCredentials(rawCode);
    if (!creds) {
      return jsonResponse(request, { ok: false, error: "Invalid sync credentials." }, 400);
    }

    const row = await env.DB.prepare(
      `SELECT sync_id, auth_hash FROM family_spaces WHERE sync_id = ?`
    )
      .bind(creds.syncId)
      .first<{ sync_id: string; auth_hash: string }>();

    if (!row) {
      return jsonResponse(request, { ok: false, error: "Family space not found." }, 404);
    }
    const validAuth = await timingSafeHexEqual(creds.authHash, row.auth_hash);
    if (!validAuth) {
      return jsonResponse(request, { ok: false, error: "Unauthorized." }, 401);
    }

    const body = await readBoundedJson(request);
    if (!body.ok) return jsonResponse(request, { ok: false, error: body.error }, body.status);
    if (!isValidFourDigitPin(body.data.pin)) {
      return jsonResponse(request, { ok: false, error: "PIN must be 4 digits." }, 400);
    }

    const now = Date.now();
    const pinHash = await hashFamilyPin(creds.syncId, body.data.pin.trim());
    await env.DB.prepare(
      `UPDATE family_passcodes SET pin_hash = ?, updated_at = ? WHERE sync_id = ?`
    )
      .bind(pinHash, now, creds.syncId)
      .run();

    return jsonResponse(request, { ok: true, updatedAt: now });
  }

  // =========================================================================
  // Family Sync Code endpoints
  // =========================================================================
  if (path === "/api/sync/create" && request.method === "POST") {
    const now = Date.now();
    if (!(await enforceEdgeRateLimit(request, env, "create"))) {
      return jsonResponse(
        request,
        { ok: false, reason: "rate_limited", error: "Too many sync spaces created. Wait a few minutes." },
        429
      );
    }
    const createIpHash = `create::${await getClientIpHash(request)}`;
    if (await isRateLimited(env, createIpHash, now, CREATE_RATE_LIMIT_MAX)) {
      return jsonResponse(
        request,
        { ok: false, reason: "rate_limited", error: "Too many sync spaces created. Wait a few minutes." },
        429
      );
    }

    const body = await readBoundedJson(request);
    if (!body.ok) return jsonResponse(request, { ok: false, error: body.error }, body.status);

    const validated = parseValidatedFamily(body.data.family);
    if (!validated.ok) return jsonResponse(request, { ok: false, error: validated.error }, 400);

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
    await recordRateLimitHit(env, createIpHash, now);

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
    path === "/api/sync/trials" ||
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
      const clean = await hydrateDeltaTrials(
        env,
        creds.syncId,
        stripSyncSecretsForCloud(parsed.family)
      );
      const familyMeta = await getFamilyPasscodeMeta(env, creds.syncId);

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
        familyPasscode: familyMeta?.familyPasscode,
        claimedAt: familyMeta?.claimedAt ?? clean.claimedAt,
        family: clean,
      });
    }

    // Lightweight append-only delta trial sync (solves full-blob overwrite overhead)
    if (path === "/api/sync/trials" && request.method === "POST") {
      const body = await readBoundedJson(request);
      if (!body.ok) return jsonResponse(request, { ok: false, error: body.error }, body.status);
      const rawTrials = Array.isArray(body.data.trials) ? body.data.trials : [];
      if (rawTrials.length === 0 || rawTrials.length > 100) {
        return jsonResponse(request, { ok: false, error: "Expected 1 to 100 trials." }, 400);
      }

      const validStmts: D1PreparedStatement[] = [];
      let accepted = 0;
      for (const item of rawTrials) {
        if (!item || typeof item !== "object" || Array.isArray(item)) continue;
        const t = item as Record<string, unknown>;
        if (
          typeof t.id !== "string" ||
          t.id.length === 0 ||
          t.id.length > MAX_TRIAL_ID_LEN ||
          typeof t.profileId !== "string" ||
          t.profileId.length === 0 ||
          t.profileId.length > MAX_TRIAL_ID_LEN ||
          typeof t.gameId !== "string" ||
          t.gameId.length === 0 ||
          t.gameId.length > MAX_TRIAL_ID_LEN ||
          typeof t.timestamp !== "number" ||
          !Number.isFinite(t.timestamp)
        ) {
          continue;
        }
        const trialJson = JSON.stringify(t);
        if (trialJson.length > MAX_TRIAL_JSON_BYTES) {
          continue;
        }
        validStmts.push(
          env.DB.prepare(
            `INSERT OR IGNORE INTO trial_events (sync_id, trial_id, profile_id, timestamp, trial_json)
             VALUES (?, ?, ?, ?, ?)`
          ).bind(creds.syncId, t.id, t.profileId, Math.floor(t.timestamp), trialJson)
        );
        accepted++;
      }

      if (validStmts.length > 0) {
        await env.DB.batch(validStmts);
      }
      return jsonResponse(request, { ok: true, accepted });
    }

    if (path === "/api/sync/trials" && request.method === "GET") {
      const since = Number(url.searchParams.get("since") ?? "0") || 0;
      const rows = await env.DB.prepare(
        `SELECT trial_json FROM trial_events WHERE sync_id = ? AND timestamp > ? ORDER BY timestamp ASC LIMIT 500`
      )
        .bind(creds.syncId, since)
        .all<{ trial_json: string }>();
      const trials: TrialRecord[] = [];
      for (const r of rows.results ?? []) {
        try {
          trials.push(JSON.parse(r.trial_json) as TrialRecord);
        } catch {
          // Skip malformed
        }
      }
      return jsonResponse(request, { ok: true, trials });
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
        const hydrated = await hydrateDeltaTrials(env, creds.syncId, merged);

        const now = Date.now();
        const nextUpdatedAt = Math.max(now, hydrated.updatedAt);
        const finalFamily: FamilySpace = { ...hydrated, updatedAt: nextUpdatedAt };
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
          await pruneFoldedAndDeletedTrials(env, creds.syncId, finalFamily);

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
        env.DB.prepare(`DELETE FROM trial_events WHERE sync_id = ?`).bind(creds.syncId),
        env.DB.prepare(`DELETE FROM family_passcodes WHERE sync_id = ?`).bind(creds.syncId),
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

function legalHtmlPage(title: string, bodyHtml: string): Response {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${title} | learnfun</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f7f3eb; color: #2a231c; max-width: 720px; margin: 0 auto; padding: 36px 20px; line-height: 1.65; }
  h1, h2 { color: #2d6a4f; }
  a { color: #2d6a4f; }
  .card { background: #fffdf8; border: 1px solid #d9d1c2; border-radius: 16px; padding: 24px 28px; }
</style>
</head>
<body>
  <div class="card">
    <p><a href="/">&larr; Back to learnfun</a></p>
    <h1>${title}</h1>
    ${bodyHtml}
  </div>
</body>
</html>`;
  return new Response(html, {
    status: 200,
    headers: {
      ...SECURITY_HEADERS,
      "Content-Security-Policy": LEGAL_PAGE_CSP,
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const requestId = crypto.randomUUID().slice(0, 8);
    const startMs = Date.now();

    if (url.pathname === "/privacy") {
      return legalHtmlPage(
        "Privacy Policy & COPPA Notice",
        `<p><strong>Effective Date:</strong> January 2027</p>
        <h2>Children's Privacy First (COPPA &amp; GDPR-K)</h2>
        <p>learnfun is built for children ages 4 to 10 and their parents. We contain <strong>zero ads</strong>, <strong>zero third-party behavioral analytics or ad SDKs</strong>, and <strong>zero social chat</strong>. Children never enter an email address, phone number, last name, or location.</p>
        <h2>What Information We Store</h2>
        <ul>
          <li><strong>Local Device Storage:</strong> Nickname, age (4&ndash;10), avatar, picture passcode, puzzle progress, marbles, and unlocked shelf toys are saved locally on the device.</li>
          <li><strong>Optional Family Cloud Sync:</strong> If enabled, progress syncs to Cloudflare D1 under a random 16-character family code so siblings can play across devices.</li>
          <li><strong>Music Loom Voice Sampler (SK-1 Mode):</strong> Short voice clips stay strictly in temporary device memory (RAM) and are never saved to disk or uploaded.</li>
          <li><strong>Zero-PII Crash Diagnostics:</strong> Deduplicated error fingerprints (error type and route only, with any codes or personal strings scrubbed) help us maintain app stability.</li>
        </ul>
        <h2>Parental Rights &amp; Data Deletion</h2>
        <p>Parents can inspect all stored profiles, export a full JSON backup, or permanently delete all cloud records (profiles, trial history, delta events, and passcode entries) at any time from <strong>Parent Mode &rarr; Settings</strong>.</p>`
      );
    }

    if (url.pathname === "/terms") {
      return legalHtmlPage(
        "Terms of Use & Educational Notice",
        `<p><strong>Effective Date:</strong> January 2027</p>
        <h2>Educational Tool &mdash; Not a Clinical Diagnosis</h2>
        <p>learnfun provides evidence-informed puzzles, open-ended creative play, social-emotional activities, and parent observation summaries for ages 4&ndash;10. Domain indices, 2e asynchronous notes, and reaction-time variability metrics are <strong>educational observations</strong> intended to inform parent and clinician conversations and do not constitute a medical, psychological, or educational diagnosis.</p>
        <h2>Family Accounts &amp; Backwards Compatibility</h2>
        <p>Parents are responsible for safeguarding their 7-digit Family Passcode and 4-digit Parent PIN. You retain full ownership of your exported family backups and may delete cloud data at any time.</p>`
      );
    }

    if (url.pathname.startsWith("/api/")) {
      try {
        const resp = await handleApi(request, env);
        const out = new Response(resp.body, resp);
        out.headers.set("X-Request-Id", requestId);
        console.log(
          JSON.stringify({
            event: "api_request",
            requestId,
            method: request.method,
            path: url.pathname,
            status: out.status,
            ms: Date.now() - startMs,
          })
        );
        return out;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(
          JSON.stringify({
            event: "api_error",
            requestId,
            path: url.pathname,
            method: request.method,
            error: message,
            ms: Date.now() - startMs,
          })
        );
        try {
          const fp = await sha256Hex(`worker|api_error|${url.pathname}|${message.slice(0, 100)}`);
          const now = Date.now();
          await env.DB.prepare(
            `INSERT INTO error_events (fingerprint, source, kind, message, route, app_version, count, first_seen, last_seen)
             VALUES (?, 'worker', 'api_error', ?, ?, '2.0.0', 1, ?, ?)
             ON CONFLICT(fingerprint) DO UPDATE SET count = count + 1, last_seen = excluded.last_seen`
          )
            .bind(fp, message.slice(0, 220), url.pathname.slice(0, 48), now, now)
            .run();
        } catch {
          // Best-effort telemetry write
        }
        return jsonResponse(request, { ok: false, error: "Internal server error.", requestId }, 500);
      }
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<WorkerEnv>;
