import { defineConfig } from "vitest/config";
import path from "path";
import os from "os";

export default defineConfig({
  esbuild: { jsx: "automatic" },
  resolve: { alias: { "@": path.resolve(__dirname) } },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    // tests write to a throwaway data store, never ./data
    env: { DATA_DIR: path.join(os.tmpdir(), `smartmess-test-${process.pid}`), APP_SECRET: "test-secret" },
    testTimeout: 20000,
    coverage: {
      provider: "v8",
      // business logic and data access; UI is covered by tests/components.test.tsx and the live checks
      include: ["lib/**"],
      exclude: ["lib/demo/**", "lib/image-library.ts"],
      reporter: ["text-summary", "text"],
      thresholds: { statements: 85, branches: 80, functions: 80, lines: 85 },
    },
  },
});
