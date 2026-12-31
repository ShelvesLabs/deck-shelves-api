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
// The declarations each earlier contract was published with, without their comments, and a plugin
// written against them.
const EARLIER = ["5.0", "5.1"];
const apiOf = (version: string) => `test/fixtures/api-${version}.d.ts`;
const pluginOf = (version: string) => `test/fixtures/plugin-${version}.ts`;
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
  "BadgeProviderDescriptor",
  "CapabilityFeature",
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
  "GameBadge",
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
  "Listed",
  "OfficialSemantic",
  "OfficialSemanticKinds",
  "OrderProviderDescriptor",
  "ParsedImport",
  "PeriodQuery",
  "ProviderKind",
  "PublicCapabilities",
  "PublicCondition",
  "PublicConditionGroup",
  "PublicFieldCondition",
  "PublicFilterCondition",
  "PublicKeyboardShortcut",
  "PublicProfile",
  "PublicRule",
  "PublicRuleList",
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
  "ShelfExplanationCheck",
  "ShelfExplanationStage",
  "ShelfExplanationStageKind",
  "ShelfGameExplanation",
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
  "WidgetAction",
  "WidgetContext",
  "WidgetDataStream",
  "WidgetPlace",
  "WidgetProviderDescriptor",
  "WidgetRules",
  "WidgetShelf",
  "WidgetSize",
];
const TESTING_NAMES = [
  "ConformanceCode",
  "ConformanceOptions",
  "ConformanceProblem",
  "ConformanceReport",
  "StandInApi",
  "StandInRegistration",
  "checkIntegration",
  "createStandInApi",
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
  "play.longestSession",
  "play.averageSession",
  "play.monthlyTime",
  "library.genres",
  "library.stores",
];

function exportsOf(declarations: string) {
  const program = ts.createProgram([declarations], { noEmit: true });
  const checker = program.getTypeChecker();
  const file = program.getSourceFile(declarations);
  const module = file && checker.getSymbolAtLocation(file);
  if (!module) throw new Error(`no module in ${declarations}`);
  return { checker, symbols: checker.getExportsOfModule(module) };
}

const exportedNames = (declarations: string) =>
  exportsOf(declarations)
    .symbols.map((symbol) => symbol.name)
    .sort();

// The members the declarations give an integration's API.
function apiMembers(declarations: string): string[] {
  const { checker, symbols } = exportsOf(declarations);
  const api = symbols.find((symbol) => symbol.name === "DeckShelvesPublicAPI");
  if (!api) throw new Error(`no API in ${declarations}`);
  return checker
    .getDeclaredTypeOfSymbol(api)
    .getProperties()
    .map((member) => member.name)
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
      build.register({ name: "sample", onMount() {} });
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

  it.each(["testing.js", "testing.cjs"])("keeps %s under 18 KB before minification", (file) => {
    expect(statSync(join(dist, file)).size).toBeLessThan(18_432);
  });

  it.each(["testing.d.ts", "testing.d.cts"])("%s exports the checker and the stand-in", (file) => {
    expect(exportedNames(join(dist, file))).toEqual(TESTING_NAMES);
  });

  it("checks a plugin's integration from either format of the testing entry", async () => {
    const builds = [
      await import(pathToFileURL(join(dist, "testing.js")).href),
      createRequire(import.meta.url)(join(dist, "testing.cjs")),
    ];
    for (const { checkIntegration } of builds) {
      const ok = await checkIntegration({
        name: "sample",
        onMount(api: { registerOrderProvider(d: unknown): unknown }) {
          api.registerOrderProvider({ id: "sample", displayName: "P", order: async () => [] });
        },
      });
      expect(ok).toEqual({ ok: true, problems: [], registered: ["registerOrderProvider sample"] });
      const late = await checkIntegration({
        name: "sample",
        apiRange: ">=6.0.0 <7.0.0",
        onMount() {},
      });
      expect(late.problems.map((p: { code: string }) => p.code)).toEqual(["out-of-range"]);
    }
  });

  it("marks no member as deprecated", () => {
    for (const file of sourceFiles(join(root, "src"))) {
      expect(readFileSync(file, "utf8")).not.toContain("@deprecated");
    }
  });

  it.each(EARLIER)("still exports every name of %s", (version) => {
    const earlier = expect.arrayContaining(exportedNames(join(root, apiOf(version))));
    expect(exportedNames(join(dist, "index.d.ts"))).toEqual(earlier);
    expect(exportedNames(join(dist, "index.d.cts"))).toEqual(earlier);
  });

  it.each(EARLIER)("compiles a plugin written for %s, as it was", (version) => {
    for (const declarations of [apiOf(version), "dist/index.d.ts", "dist/index.d.cts"])
      expect(problemsOf(pluginOf(version), declarations)).toEqual([]);
  });

  it.each([
    ["5.0.0", join(root, apiOf("5.0"))],
    ["5.1.0", join(root, apiOf("5.1"))],
    [pkg.version, join(dist, "index.d.ts")],
  ])("stands in for %s with that contract's members", async (version, declarations) => {
    const { createStandInApi } = await import(pathToFileURL(join(dist, "testing.js")).href);
    expect(Object.keys(createStandInApi(version).api).sort()).toEqual(apiMembers(declarations));
  });
});
