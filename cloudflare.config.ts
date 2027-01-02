import { bindings, defineConfig, defineWorker } from "cf/config";
import type { InferEnv, UnwrapConfig } from "cf/config";

export const workerConfig = defineWorker({
  name: "learnfun",
  entrypoint: "./worker/index.ts",
  compatibilityDate: "2026-12-30",
  compatibilityFlags: ["nodejs_compat"],
  domains: ["learnfun.cwmoriarty.com"],
  workersDev: false,
  assets: {
    htmlHandling: "auto-trailing-slash",
    notFoundHandling: "single-page-application",
    runWorkerFirst: ["/api/*"],
  },
  env: {
    DB: bindings.d1({
      id: "21a2885f-190d-48ba-9bed-2d3b2a4c7924",
      name: "learnfun-db",
    }),
    API_LIMITER: bindings.rateLimit({
      namespace: "1001",
      simple: {
        limit: 60,
        period: 60,
      },
    }),
  },
  observability: {
    enabled: true,
    redactQueryString: true,
    logs: {
      enabled: true,
      headSamplingRate: 1,
    },
    traces: {
      enabled: true,
      headSamplingRate: 0.1,
    },
  },
});

export type WorkerEnv = InferEnv<UnwrapConfig<typeof workerConfig>> & {
  ASSETS?: Fetcher;
};

export default defineConfig({
  worker: workerConfig,
});
