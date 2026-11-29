import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Integration tests: real Supabase + R2 + NVIDIA. Run with `pnpm test:int` (needs .env.local; sandbox: NODE_USE_ENV_PROXY=1).
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/integration/server-only-stub.ts", import.meta.url)),
    },
  },
  test: { environment: "node", include: ["tests/integration/**/*.int.ts"], testTimeout: 120_000, setupFiles: ["tests/integration/env.ts"] },
});
