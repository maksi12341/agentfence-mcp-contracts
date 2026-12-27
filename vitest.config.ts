import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    coverage: {
      include: ["src/**/*.ts"],
      thresholds: { lines: 80, "src/{config,engine,http}.ts": { lines: 90 } },
    },
  },
});
