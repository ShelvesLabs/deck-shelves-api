import { defineConfig, type UserConfig } from "tsdown";
import pkg from "./package.json" with { type: "json" };

const shared: UserConfig = {
  format: ["esm", "cjs"],
  platform: "neutral",
  target: "es2020",
  define: { __PACKAGE_VERSION__: JSON.stringify(pkg.version) },
  // Declarations through the TypeScript 6 API (the `typescript` alias); TS 7 only typechecks.
  dts: { generator: "tsc" },
  // `.js` / `.cjs` and `.d.ts` / `.d.cts`, as the exports map expects.
  fixedExtension: false,
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
};

// One build per entry, so each keeps its declarations whole and shares no chunk with the other.
export default defineConfig([
  { ...shared, entry: ["src/index.ts"], clean: true },
  { ...shared, entry: ["src/testing.ts"], clean: false },
]);
