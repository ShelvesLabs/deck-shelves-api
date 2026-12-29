// The published package, read from the build in `dist`.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { afterEach, describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");
const dist = join(root, "dist");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
// The declarations 5.0.0 was published with, without their comments, and a plugin written
// against them.
const API_5_0 = "test/fixtures/api-5.0.d.ts";
const PLUGIN_5_0 = "test/fixtures/plugin-5.0.ts";
const METRICS = "test/fixtures/metrics.ts";

const PUBLIC_NAMES = [
  "AccountScope",
  "AliasChoice",
  "AliasClockCondition",
  "AliasCondition",
  "AliasFieldCondition",
  "AliasGroup",
  "AliasMember",
  "AliasOption",
  "AliasSortPart",
  "AliasValue",
  "AssetType",
  "ContextAwareShelfSourceDescriptor",
  "ContextProviderDescriptor",
  "DataCell",
  "DataChange",
  "DataEnvelope",
  "DataProviderDescriptor",
  "DataQuery",
  "DeckShelvesClientError",
  "DeckShelvesClientOptions",
  "DeckShelvesGlobal",
  "DeckShelvesIntegration",
  "DeckShelvesPublicAPI",
  "DistributionBucket",
  "EnvironmentInfo",
  "ExportHandlerDescriptor",
  "ExternalImportTypeDescriptor",
  "ExternalSavedFilterDescriptor",
  "ExternalShelfSourceDescriptor",
  "FieldDescriptor",
  "FieldOperator",
  "FieldOperators",
  "FieldType",
  "FilterAlias",
  "FocusedCardInfo",
  "HistoryChange",
  "HistoryMetric",
  "HistoryMetricKind",
  "HistoryProviderDescriptor",
  "HistoryResult",
  "HistorySpan",
  "HistoryValue",
  "ImportHandlerDescriptor",
  "ImportTarget",
  "IntegrationInfo",
  "OfficialSemantic",
  "OrderProviderDescriptor",
  "ParsedImport",
  "PeriodQuery",
  "PublicCondition",
  "PublicConditionGroup",
  "PublicFieldCondition",
  "PublicFilterCondition",
  "PublicKeyboardShortcut",
  "PublicProfile",
  "PublicSavedFilter",
  "PublicSavedSmartFilter",
  "PublicSettingsSnapshot",
  "PublicShelf",
  "PublicShelfResult",
  "PublicShelfResultPage",
  "PublicShelfSource",
  "PublicShelfTemplate",
  "PublicShortcut",
  "PublicSmartShelf",
  "PublicTriggerKind",
  "RankEntry",
  "RecommendationEntry",
  "RecommendationProviderDescriptor",
  "RuleAlias",
  "SearchHit",
  "SearchProviderDescriptor",
  "SeriesPoint",
  "ShelfRendererDescriptor",
  "ShelfResolveContext",
  "ShelfSourceParameter",
  "ShelfSourceParameterValue",
  "SideMenuContext",
  "SideMenuEntry",
  "SideMenuProviderDescriptor",
  "SmartShelfSourceDescriptor",
  "SortAlias",
  "StatisticsEntry",
  "StatisticsProviderDescriptor",
  "Unsubscribe",
  "WidgetProviderDescriptor",
];
const FUNCTIONS = ["getApi", "isReady", "onReady", "onTeardown", "register"];
const OFFICIAL_SEMANTICS = [
  "play.sessions",
  "play.activeTime",
  "play.activeDays",
  "play.longestStreak",
  "play.hourOfDay",
  "play.devices",
  "play.achievements",
  "play.completions",
  "play.topGames",
  "library.genres",
  "library.stores",
];

function exportedNames(declarations: string): string[] {
  const program = ts.createProgram([declarations], { noEmit: true });
  const checker = program.getTypeChecker();
  const file = program.getSourceFile(declarations);
  const module = file && checker.getSymbolAtLocation(file);
  if (!module) throw new Error(`no module in ${declarations}`);
  return checker
    .getExportsOfModule(module)
    .map((symbol) => symbol.name)
    .sort();
}

// What the compiler says of `source` when the package's name resolves to `declarations`.
function problemsOf(source: string, declarations: string): string[] {
  const program = ts.createProgram([join(root, source)], {
    noEmit: true,
    strict: true,
    target: ts.ScriptTarget.ES2020,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    types: [],
    paths: { [pkg.name]: [join(root, declarations)] },
  });
  return ts
    .getPreEmitDiagnostics(program)
    .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"));
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : [path];
  });
}

afterEach(() => {
  delete (globalThis as { deckShelves?: unknown }).deckShelves;
});

describe("the built package", () => {
  it.each(["index.d.ts", "index.d.cts"])("%s exports exactly the public names", (file) => {
    expect(exportedNames(join(dist, file))).toEqual(
      [...PUBLIC_NAMES, ...FUNCTIONS, "OFFICIAL_SEMANTICS"].sort(),
    );
  });

  it("states a contract whose major is the package's and the literal", async () => {
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/);
    const [major, minor] = pkg.version.split(".").map((part: string) => Number.parseInt(part, 10));
    const contract = pkg.version.includes("-") ? pkg.version : `${major}.${minor}.0`;
    expect(readFileSync(join(dist, "index.d.ts"), "utf8")).toContain(`readonly version: ${major};`);

    const builds = [
      await import(pathToFileURL(join(dist, "index.js")).href),
      createRequire(import.meta.url)(join(dist, "index.cjs")),
    ];
    for (const build of builds) {
      const handed: { apiRange?: string }[] = [];
      (globalThis as { deckShelves?: unknown }).deckShelves = {
        register: (integration: { apiRange?: string }) => {
          handed.push(integration);
          return () => {};
        },
      };
      build.register({ name: "probe", onMount() {} });
      expect(handed[0]?.apiRange).toBe(`>=${contract} <${major + 1}.0.0`);
    }
  });

  it("lists the official semantics, the same in both formats", async () => {
    const esm = await import(pathToFileURL(join(dist, "index.js")).href);
    const cjs = createRequire(import.meta.url)(join(dist, "index.cjs"));
    expect(esm.OFFICIAL_SEMANTICS).toEqual(OFFICIAL_SEMANTICS);
    expect(cjs.OFFICIAL_SEMANTICS).toEqual(OFFICIAL_SEMANTICS);
  });

  it.each(["dist/index.d.ts", "dist/index.d.cts"])(
    "takes a metric with an official meaning and one with its own text against %s",
    (declarations) => {
      expect(problemsOf(METRICS, declarations)).toEqual([]);
    },
  );

  it.each(["index.js", "index.cjs"])("keeps %s under 4 KB before minification", (file) => {
    expect(statSync(join(dist, file)).size).toBeLessThan(4096);
  });

  it("marks no member as deprecated", () => {
    for (const file of sourceFiles(join(root, "src"))) {
      expect(readFileSync(file, "utf8")).not.toContain("@deprecated");
    }
  });

  it.each(["index.d.ts", "index.d.cts"])("%s still exports every name of 5.0", (file) => {
    const names = exportedNames(join(dist, file));
    expect(names).toEqual(expect.arrayContaining(exportedNames(join(root, API_5_0))));
  });

  it.each([API_5_0, "dist/index.d.ts", "dist/index.d.cts"])(
    "compiles a plugin written for 5.0, as it was, against %s",
    (declarations) => {
      expect(problemsOf(PLUGIN_5_0, declarations)).toEqual([]);
    },
  );
});
