import { defineConfig } from "vitest/config";
import pkg from "./package.json" with { type: "json" };

export default defineConfig({
  define: { __PACKAGE_VERSION__: JSON.stringify(pkg.version) },
  test: {
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts"],
      thresholds: { lines: 90, branches: 85 },
    },
    projects: [
      // A real `window` with events, for the ready-event path.
      {
        extends: true,
        test: { name: "unit", environment: "jsdom", include: ["src/**/*.test.ts"] },
      },
      // The built files: run after `pnpm build`.
      {
        extends: true,
        test: { name: "package", environment: "node", include: ["test/**/*.test.ts"] },
      },
    ],
  },
});
