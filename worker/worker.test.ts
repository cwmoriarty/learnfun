// @vitest-environment node
import { describe, expect, it } from "vitest";
import worker from "./index";
import type { WorkerEnv } from "../cloudflare.config";

function makeFakeDb() {
  const rateLimits = new Map<string, { fail_count: number; window_start: number }>();
  const errorEvents = new Map<string, number>();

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
          return null;
        },
        async all<T = unknown>(): Promise<{ results: T[] }> {
          return { results: [] };
        },
        async run() {
          if (sql.includes("INSERT OR REPLACE INTO passcode_rate_limits")) {
            rateLimits.set(String(args[0]), { fail_count: 1, window_start: Number(args[1]) });
          } else if (sql.includes("UPDATE passcode_rate_limits SET fail_count")) {
            const key = String(args[0]);
            const cur = rateLimits.get(key);
            if (cur) cur.fail_count += 1;
          } else if (sql.includes("DELETE FROM passcode_rate_limits WHERE window_start")) {
            const cutoff = Number(args[0]);
            for (const [k, v] of rateLimits.entries()) {
              if (v.window_start < cutoff) rateLimits.delete(k);
            }
          } else if (sql.includes("INSERT INTO error_events")) {
            const fp = String(args[0]);
            errorEvents.set(fp, (errorEvents.get(fp) ?? 0) + 1);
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

  return { db: db as unknown as D1Database, rateLimits, errorEvents };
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
});
