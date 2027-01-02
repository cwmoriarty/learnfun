// @vitest-environment node
import { describe, expect, it } from "vitest";
import worker from "./index";
import type { WorkerEnv } from "../cloudflare.config";
import { createInitialDomainSkills } from "../src/engine/adaptive";
import { createDefaultSettings } from "../src/engine/familyCodec";
import { hashSequence } from "../src/engine/pictureAuth";
import type { FamilySpace } from "../src/types/models";

function makeFakeDb() {
  const rateLimits = new Map<string, { fail_count: number; window_start: number }>();
  const errorEvents = new Map<string, number>();
  const familySpaces = new Map<
    string,
    {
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
  >();
  const familyPasscodes = new Map<
    string,
    {
      passcode_hash: string;
      sync_id: string;
      sync_code: string;
      family_passcode: string;
      pin_hash: string;
      claimed_at: number;
      updated_at: number;
    }
  >();
  const passcodeRegistry = new Map<
    string,
    {
      forward_hash: string;
      reverse_hash: string;
      sync_id: string;
      sync_code: string;
      profile_id: string;
      created_at: number;
      updated_at: number;
    }
  >();

  const db = {
    prepare(sql: string) {
      let args: unknown[] = [];
      const stmt = {
        bind(...params: unknown[]) {
          args = params;
          return stmt;
        },
        async first<T = unknown>(): Promise<T | null> {
          if (sql.includes("FROM error_events")) {
            let total = 0;
            for (const c of errorEvents.values()) total += c;
            return { total } as T;
          }
          if (sql.includes("FROM passcode_rate_limits")) {
            const key = String(args[0] ?? "");
            const row = rateLimits.get(key);
            return row ? ({ ip_hash: key, ...row } as T) : null;
          }
          if (sql.includes("FROM family_spaces")) {
            const syncId = String(args[0] ?? "");
            return (familySpaces.get(syncId) ?? null) as T | null;
          }
          if (sql.includes("FROM family_passcodes") && sql.includes("WHERE passcode_hash = ?")) {
            const hash = String(args[0] ?? "");
            return (familyPasscodes.get(hash) ?? null) as T | null;
          }
          if (sql.includes("FROM family_passcodes") && sql.includes("WHERE sync_id = ?")) {
            const syncId = String(args[0] ?? "");
            for (const row of familyPasscodes.values()) {
              if (row.sync_id === syncId) return row as T;
            }
            return null;
          }
          if (sql.includes("FROM passcode_registry") && sql.includes("WHERE forward_hash = ?")) {
            const hash = String(args[0] ?? "");
            return (passcodeRegistry.get(hash) ?? null) as T | null;
          }
          if (sql.includes("FROM passcode_registry") && sql.includes("WHERE forward_hash IN")) {
            const set = new Set(args.map(String));
            for (const row of passcodeRegistry.values()) {
              if (set.has(row.forward_hash) || set.has(row.reverse_hash)) {
                return row as T;
              }
            }
            return null;
          }
          return null;
        },
        async all<T = unknown>(): Promise<{ results: T[] }> {
          if (sql.includes("FROM passcode_registry WHERE sync_id = ?")) {
            const syncId = String(args[0] ?? "");
            const results = Array.from(passcodeRegistry.values()).filter(
              (r) => r.sync_id === syncId
            );
            return { results: results as T[] };
          }
          return { results: [] };
        },
        async run() {
          if (sql.includes("INSERT OR REPLACE INTO passcode_rate_limits")) {
            rateLimits.set(String(args[0]), { fail_count: 1, window_start: Number(args[1]) });
          } else if (sql.includes("UPDATE passcode_rate_limits SET fail_count")) {
            const key = String(args[0]);
            const cur = rateLimits.get(key);
            if (cur) cur.fail_count += 1;
          } else if (sql.includes("DELETE FROM passcode_rate_limits WHERE ip_hash = ?")) {
            rateLimits.delete(String(args[0]));
          } else if (sql.includes("DELETE FROM passcode_rate_limits WHERE window_start")) {
            const cutoff = Number(args[0]);
            for (const [k, v] of rateLimits.entries()) {
              if (v.window_start < cutoff) rateLimits.delete(k);
            }
          } else if (sql.includes("INSERT INTO error_events")) {
            const fp = String(args[0]);
            errorEvents.set(fp, (errorEvents.get(fp) ?? 0) + 1);
          } else if (sql.includes("INSERT INTO family_spaces")) {
            const syncId = String(args[0]);
            familySpaces.set(syncId, {
              sync_id: syncId,
              auth_hash: String(args[1]),
              family_id: String(args[2]),
              revision: 1,
              plan: String(args[3]),
              payload_json: String(args[4]),
              profile_count: Number(args[5]),
              trial_count: Number(args[6]),
              created_at: Number(args[7]),
              updated_at: Number(args[8]),
            });
          } else if (sql.includes("UPDATE family_spaces")) {
            const syncId = String(args[7]);
            const expectedRev = Number(args[8]);
            const cur = familySpaces.get(syncId);
            if (!cur || cur.revision !== expectedRev) {
              return { meta: { changes: 0 } };
            }
            familySpaces.set(syncId, {
              ...cur,
              family_id: String(args[0]),
              revision: Number(args[1]),
              plan: String(args[2]),
              payload_json: String(args[3]),
              profile_count: Number(args[4]),
              trial_count: Number(args[5]),
              updated_at: Number(args[6]),
            });
          } else if (sql.includes("INSERT INTO family_passcodes")) {
            const passcodeHash = String(args[0]);
            if (familyPasscodes.has(passcodeHash)) {
              throw new Error("UNIQUE constraint failed: family_passcodes.passcode_hash");
            }
            familyPasscodes.set(passcodeHash, {
              passcode_hash: passcodeHash,
              sync_id: String(args[1]),
              sync_code: String(args[2]),
              family_passcode: String(args[3]),
              pin_hash: String(args[4]),
              claimed_at: Number(args[5]),
              updated_at: Number(args[6]),
            });
          } else if (sql.includes("UPDATE family_passcodes SET pin_hash = ?")) {
            const pinHash = String(args[0]);
            const updatedAt = Number(args[1]);
            const syncId = String(args[2]);
            for (const [k, row] of familyPasscodes.entries()) {
              if (row.sync_id === syncId) {
                familyPasscodes.set(k, { ...row, pin_hash: pinHash, updated_at: updatedAt });
              }
            }
          } else if (sql.includes("INSERT OR IGNORE INTO passcode_registry") || sql.includes("INSERT INTO passcode_registry")) {
            const forwardHash = String(args[0]);
            if (!passcodeRegistry.has(forwardHash)) {
              passcodeRegistry.set(forwardHash, {
                forward_hash: forwardHash,
                reverse_hash: String(args[1]),
                sync_id: String(args[2]),
                sync_code: String(args[3]),
                profile_id: String(args[4]),
                created_at: Number(args[5]),
                updated_at: Number(args[6]),
              });
            }
          } else if (sql.includes("DELETE FROM passcode_registry WHERE sync_id = ? AND profile_id = ?")) {
            const syncId = String(args[0]);
            const profileId = String(args[1]);
            for (const [k, row] of passcodeRegistry.entries()) {
              if (row.sync_id === syncId && row.profile_id === profileId) {
                passcodeRegistry.delete(k);
              }
            }
          }
          return { meta: { changes: 1 } };
        },
      };
      return stmt;
    },
    async batch(stmts: Array<{ run: () => Promise<unknown> }>) {
      const out = [];
      for (const s of stmts) out.push(await s.run());
      return out;
    },
  };

  return { db: db as unknown as D1Database, rateLimits, errorEvents, familySpaces, familyPasscodes };
}

function makeEnv(overrides: Partial<WorkerEnv> = {}): WorkerEnv {
  const { db } = makeFakeDb();
  return {
    DB: db,
    API_LIMITER: {
      limit: async () => ({ success: true }),
    } as unknown as WorkerEnv["API_LIMITER"],
    ...overrides,
  };
}

describe("learnfun Worker security controls", () => {
  it("blocks localhost Origin in production while preserving prod, learnfun://app, and null (iOS WKURLSchemeHandler)", async () => {
    const env = makeEnv();

    const badLocalhost = await worker.fetch(
      new Request("https://learnfun.cwmoriarty.com/api/health", {
        headers: { Origin: "http://localhost:5179" },
      }),
      env
    );
    expect(badLocalhost.status).toBe(403);
    expect(badLocalhost.headers.get("Strict-Transport-Security")).toContain("max-age=");
    expect(badLocalhost.headers.get("X-Frame-Options")).toBe("DENY");
    expect(badLocalhost.headers.get("Referrer-Policy")).toBe("no-referrer");

    const evilOrigin = await worker.fetch(
      new Request("https://learnfun.cwmoriarty.com/api/health", {
        headers: { Origin: "https://evil.example" },
      }),
      env
    );
    expect(evilOrigin.status).toBe(403);

    for (const allowedOrigin of ["https://learnfun.cwmoriarty.com", "learnfun://app", "null"]) {
      const ok = await worker.fetch(
        new Request("https://learnfun.cwmoriarty.com/api/health", {
          headers: { Origin: allowedOrigin },
        }),
        env
      );
      expect(ok.status).toBe(200);
      expect(ok.headers.get("Access-Control-Allow-Origin")).toBe(allowedOrigin);
    }

    // Local dev host still allows localhost origin
    const localOk = await worker.fetch(
      new Request("http://localhost:5179/api/health", {
        headers: { Origin: "http://localhost:5179" },
      }),
      env
    );
    expect(localOk.status).toBe(200);
    expect(localOk.headers.get("Access-Control-Allow-Origin")).toBe("http://localhost:5179");
  });

  it("rate-limits /api/telemetry/error and /api/sync/create via API_LIMITER and D1 windows", async () => {
    const blockedEnv = makeEnv({
      API_LIMITER: {
        limit: async () => ({ success: false }),
      } as unknown as WorkerEnv["API_LIMITER"],
    });

    const telBlocked = await worker.fetch(
      new Request("https://learnfun.cwmoriarty.com/api/telemetry/error", {
        method: "POST",
        headers: {
          Origin: "https://learnfun.cwmoriarty.com",
          "Content-Type": "application/json",
          "CF-Connecting-IP": "198.51.100.5",
        },
        body: JSON.stringify({ kind: "test_err", message: "boom" }),
      }),
      blockedEnv
    );
    expect(telBlocked.status).toBe(429);

    const createBlocked = await worker.fetch(
      new Request("https://learnfun.cwmoriarty.com/api/sync/create", {
        method: "POST",
        headers: {
          Origin: "https://learnfun.cwmoriarty.com",
          "Content-Type": "application/json",
          "CF-Connecting-IP": "198.51.100.5",
        },
        body: JSON.stringify({ family: {} }),
      }),
      blockedEnv
    );
    expect(createBlocked.status).toBe(429);

    // Verify D1 telemetry rate limit trips after 30 hits in 15 min
    const env = makeEnv();
    for (let i = 0; i < 30; i++) {
      const res = await worker.fetch(
        new Request("https://learnfun.cwmoriarty.com/api/telemetry/error", {
          method: "POST",
          headers: {
            Origin: "https://learnfun.cwmoriarty.com",
            "Content-Type": "application/json",
            "CF-Connecting-IP": "198.51.100.9",
          },
          body: JSON.stringify({ kind: "err", message: `msg-${i}` }),
        }),
        env
      );
      expect(res.status).toBe(200);
    }
    const overLimit = await worker.fetch(
      new Request("https://learnfun.cwmoriarty.com/api/telemetry/error", {
        method: "POST",
        headers: {
          Origin: "https://learnfun.cwmoriarty.com",
          "Content-Type": "application/json",
          "CF-Connecting-IP": "198.51.100.9",
        },
        body: JSON.stringify({ kind: "err", message: "msg-31" }),
      }),
      env
    );
    expect(overLimit.status).toBe(429);
  });

  it("sets strict CSP and security headers on Worker-rendered /privacy and /terms pages", async () => {
    const env = makeEnv();
    const res = await worker.fetch(new Request("https://learnfun.cwmoriarty.com/privacy"), env);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Security-Policy")).toContain("default-src 'none'");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("Strict-Transport-Security")).toContain("max-age=");
  });

  it("claims a family for a 7-digit Grown-up Passcode, logs in with passcode + PIN, syncs PIN changes, and retires reversed picture login", async () => {
    const env = makeEnv();
    const now = Date.now();
    const seq = ["an_fox", "fd_pizza", "vh_rocket", "lt_m", "cl_crown"];
    const familyId = "fam_worker_test";
    const child = {
      id: "child_aoife_test",
      name: "Aoife",
      avatarId: "dragon",
      age: 7,
      pictureSequence: seq,
      passwordHash: hashSequence(seq, familyId),
      reversePasswordHash: hashSequence([...seq].reverse(), familyId),
      settings: createDefaultSettings("montessori"),
      domainSkills: createInitialDomainSkills(7),
      marbleCount: 0,
      marblesTowardCapsule: 0,
      nextCapsuleThreshold: 5,
      wonderShelfIds: ["top"],
      totalDeliberateSolves: 0,
      createdAt: now,
      updatedAt: now,
    };
    const fam: FamilySpace = {
      id: familyId,
      label: "Family Space",
      plan: "free",
      defaultTheme: "montessori",
      profiles: [child],
      trials: [],
      createdAt: now,
      updatedAt: now,
    };

    // 1. Register child's 5-picture passcode first (unclaimed family)
    const regResp = await worker.fetch(
      new Request("https://learnfun.cwmoriarty.com/api/passcode/register", {
        method: "POST",
        headers: {
          Origin: "https://learnfun.cwmoriarty.com",
          "Content-Type": "application/json",
          "CF-Connecting-IP": "198.51.100.42",
        },
        body: JSON.stringify({ family: fam, profileId: child.id, sequence: seq }),
      }),
      env
    );
    expect(regResp.status).toBe(201);
    const regJson = (await regResp.json()) as { ok: boolean; syncCode: string };
    expect(regJson.ok).toBe(true);

    // 2. Reversed 5-picture sequence is rejected (grown-up reversed picture pass is retired)
    const revResp = await worker.fetch(
      new Request("https://learnfun.cwmoriarty.com/api/passcode/login", {
        method: "POST",
        headers: {
          Origin: "https://learnfun.cwmoriarty.com",
          "Content-Type": "application/json",
          "CF-Connecting-IP": "198.51.100.42",
        },
        body: JSON.stringify({ sequence: [...seq].reverse() }),
      }),
      env
    );
    expect(revResp.status).toBe(404);

    // 3. Forward 5-picture sequence still signs the child in cleanly
    const fwdResp = await worker.fetch(
      new Request("https://learnfun.cwmoriarty.com/api/passcode/login", {
        method: "POST",
        headers: {
          Origin: "https://learnfun.cwmoriarty.com",
          "Content-Type": "application/json",
          "CF-Connecting-IP": "198.51.100.42",
        },
        body: JSON.stringify({ sequence: seq }),
      }),
      env
    );
    expect(fwdResp.status).toBe(200);
    const fwdJson = (await fwdResp.json()) as { ok: boolean; mode: string; profileId: string };
    expect(fwdJson.mode).toBe("child");
    expect(fwdJson.profileId).toBe(child.id);

    // 4. Grown-up claims the existing family account and gets a 7-digit passcode (200-0000..999-9999)
    const claimResp = await worker.fetch(
      new Request("https://learnfun.cwmoriarty.com/api/family/claim", {
        method: "POST",
        headers: {
          Origin: "https://learnfun.cwmoriarty.com",
          Authorization: `Bearer ${regJson.syncCode}`,
          "Content-Type": "application/json",
          "CF-Connecting-IP": "198.51.100.42",
        },
        body: JSON.stringify({ family: fam, pin: "4829", familyLabel: "Moriarty Family" }),
      }),
      env
    );
    expect(claimResp.status).toBe(200);
    const claimJson = (await claimResp.json()) as {
      ok: boolean;
      familyPasscode: string;
      claimedAt: number;
      family: { label: string; profiles: Array<{ name: string }> };
    };
    expect(claimJson.ok).toBe(true);
    expect(claimJson.familyPasscode).toMatch(/^[2-9]\d{2}-\d{4}$/);
    expect(claimJson.family.label).toBe("Moriarty Family");
    expect(claimJson.family.profiles[0].name).toBe("Aoife");

    // 5. Legacy child number range receives a helpful 400 guidance error
    const legacyResp = await worker.fetch(
      new Request("https://learnfun.cwmoriarty.com/api/family/login", {
        method: "POST",
        headers: {
          Origin: "https://learnfun.cwmoriarty.com",
          "Content-Type": "application/json",
          "CF-Connecting-IP": "198.51.100.43",
        },
        body: JSON.stringify({ passcode: "001-3713", pin: "4829" }),
      }),
      env
    );
    expect(legacyResp.status).toBe(400);

    // 6. Wrong PIN rejected with 401
    const badPinResp = await worker.fetch(
      new Request("https://learnfun.cwmoriarty.com/api/family/login", {
        method: "POST",
        headers: {
          Origin: "https://learnfun.cwmoriarty.com",
          "Content-Type": "application/json",
          "CF-Connecting-IP": "198.51.100.43",
        },
        body: JSON.stringify({ passcode: claimJson.familyPasscode, pin: "1111" }),
      }),
      env
    );
    expect(badPinResp.status).toBe(401);

    // 7. Correct 7-digit Family Passcode + 4-digit PIN signs into Family Account on a new device
    const loginResp = await worker.fetch(
      new Request("https://learnfun.cwmoriarty.com/api/family/login", {
        method: "POST",
        headers: {
          Origin: "https://learnfun.cwmoriarty.com",
          "Content-Type": "application/json",
          "CF-Connecting-IP": "198.51.100.43",
        },
        body: JSON.stringify({ passcode: claimJson.familyPasscode, pin: "4829" }),
      }),
      env
    );
    expect(loginResp.status).toBe(200);
    const loginJson = (await loginResp.json()) as {
      ok: boolean;
      familyPasscode: string;
      family: { profiles: Array<{ name: string }> };
    };
    expect(loginJson.ok).toBe(true);
    expect(loginJson.familyPasscode).toBe(claimJson.familyPasscode);
    expect(loginJson.family.profiles[0].name).toBe("Aoife");

    // 8. Updating PIN via /api/family/pin invalidates old PIN and enables new PIN
    const pinResp = await worker.fetch(
      new Request("https://learnfun.cwmoriarty.com/api/family/pin", {
        method: "POST",
        headers: {
          Origin: "https://learnfun.cwmoriarty.com",
          Authorization: `Bearer ${regJson.syncCode}`,
          "Content-Type": "application/json",
          "CF-Connecting-IP": "198.51.100.43",
        },
        body: JSON.stringify({ pin: "7391" }),
      }),
      env
    );
    expect(pinResp.status).toBe(200);

    const oldPinAfterChange = await worker.fetch(
      new Request("https://learnfun.cwmoriarty.com/api/family/login", {
        method: "POST",
        headers: {
          Origin: "https://learnfun.cwmoriarty.com",
          "Content-Type": "application/json",
          "CF-Connecting-IP": "198.51.100.43",
        },
        body: JSON.stringify({ passcode: claimJson.familyPasscode, pin: "4829" }),
      }),
      env
    );
    expect(oldPinAfterChange.status).toBe(401);

    const newPinLogin = await worker.fetch(
      new Request("https://learnfun.cwmoriarty.com/api/family/login", {
        method: "POST",
        headers: {
          Origin: "https://learnfun.cwmoriarty.com",
          "Content-Type": "application/json",
          "CF-Connecting-IP": "198.51.100.43",
        },
        body: JSON.stringify({ passcode: claimJson.familyPasscode, pin: "7391" }),
      }),
      env
    );
    expect(newPinLogin.status).toBe(200);
  });
});
