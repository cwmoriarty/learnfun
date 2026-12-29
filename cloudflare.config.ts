import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "learnfun",
    compatibilityDate: "2026-12-27",
    domains: ["learnfun.cwmoriarty.com"],
    assets: {
      htmlHandling: "auto-trailing-slash",
      notFoundHandling: "single-page-application",
    },
  },
});
