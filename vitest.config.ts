import { defineConfig } from "vitest/config";

export default defineConfig({
  // A real `window` with events, for the ready-event path.
  test: { environment: "jsdom", include: ["src/**/*.test.ts"] },
});
