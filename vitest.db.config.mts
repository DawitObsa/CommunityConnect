import { defineConfig } from "vitest/config";

export default defineConfig({
  test: { environment: "node", include: ["tests/db/**/*.test.mjs"], globalSetup: ["tests/db/setup.mjs"], fileParallelism: false },
});
