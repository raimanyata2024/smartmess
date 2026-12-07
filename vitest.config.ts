import { defineConfig } from "vitest/config";
import path from "path";
import os from "os";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname) } },
  test: {
    include: ["tests/**/*.test.ts"],
    // tests write to a throwaway data store, never ./data
    env: { DATA_DIR: path.join(os.tmpdir(), `smartmess-test-${process.pid}`), APP_SECRET: "test-secret" },
    testTimeout: 20000,
  },
});
