import { describe, expectTypeOf, it } from "vitest";
import type { AssetsApi } from "./assets";
import type { CapabilitiesApi } from "./capabilities";
import type { CatalogsApi } from "./catalogs";
import type { DataApi } from "./data";
import type { ExplanationsApi } from "./explanations";
import type { FiltersApi } from "./filters";
import type { FocusApi } from "./focus";
import type { HistoryApi } from "./history";
import type { I18nApi } from "./i18n";
import type { ImportExportApi } from "./import-export";
import type { IntegrationsApi } from "./integrations";
import type { ProfilesApi } from "./profiles";
import type { ProvidersApi } from "./providers";
import type { SearchApi } from "./search";
import type { SettingsApi } from "./settings";
import type { ShelvesApi } from "./shelves";
import type { SideMenuApi } from "./side-menu";
import type { SortingApi } from "./sorting";
import type * as Contract50 from "../test/fixtures/api-5.0";
import type { OFFICIAL_SEMANTICS, onReady, onTeardown, register } from "./index";
import type {
  Listed,
  AccountScope,
  AssetType,
  ContextAwareShelfSourceDescriptor,
  ContextProviderDescriptor,
  DataCell,
  DataChange,
  DataEnvelope,
  DataProviderDescriptor,
  DataQuery,
  DeckShelvesClientError,
  DeckShelvesClientOptions,
  DeckShelvesGlobal,
  DeckShelvesIntegration,
  DeckShelvesPublicAPI,
  EnvironmentInfo,
  ExportHandlerDescriptor,
  ExternalImportTypeDescriptor,
  ExternalSavedFilterDescriptor,
  ExternalShelfSourceDescriptor,
  AliasCondition,
  AliasSortPart,
  FilterAlias,
  RuleAlias,
  SortAlias,
  FieldDescriptor,
  FieldOperator,
  FieldType,
  FocusedCardInfo,
  HistoryChange,
  HistoryMetric,
  HistoryProviderDescriptor,
  HistoryResult,
  HistorySpan,
  ImportHandlerDescriptor,
  ImportTarget,
  IntegrationInfo,
  OfficialSemantic,
  OrderProviderDescriptor,
  ParsedImport,
  PeriodQuery,
  PublicCondition,
  PublicConditionGroup,
  PublicFieldCondition,
  PublicFilterCondition,
  PublicKeyboardShortcut,
  PublicProfile,
  PublicSavedFilter,
  PublicSavedSmartFilter,
  PublicSettingsSnapshot,
  PublicShelf,
  PublicShelfResult,
  PublicShelfResultPage,
  PublicShelfSource,
  PublicShelfTemplate,
  PublicShortcut,
  PublicSmartShelf,
  PublicTriggerKind,
  RecommendationEntry,
  RecommendationProviderDescriptor,
  SearchHit,
  SearchProviderDescriptor,
  ShelfRendererDescriptor,
  ShelfResolveContext,
  ShelfSourceParameter,
  ShelfSourceParameterValue,
  SideMenuContext,
  SideMenuEntry,
  SideMenuProviderDescriptor,
  SmartShelfSourceDescriptor,
  StatisticsEntry,
  StatisticsProviderDescriptor,
  Unsubscribe,
  WidgetProviderDescriptor,
} from "./types";

// Type-level tests: the typecheck fails when an assertion goes false, which the runner alone
// (no type-checking) would miss. The helpers below are never called; only their types matter.

type Api = DeckShelvesPublicAPI;
type Api50 = Contract50.DeckShelvesPublicAPI;
// What each member takes and what it gives, apart: a method's parameters compare loosely, so a
// narrower one would pass when the contracts are compared whole.
type Taken<A> = { [K in keyof A]: A[K] extends (...args: infer P) => unknown ? P : never };
type Given<A> = { [K in keyof A]: A[K] extends (...args: never[]) => infer R ? R : A[K] };
// A member that gave nothing in 5.0 may give something now: a caller of 5.0 ignores it.
type Gave<A> = {
  [K in keyof A]: A[K] extends (...args: never[]) => infer R
    ? undefined extends R
      ? unknown
      : R
    : A[K];
};
type Ids = Promise<number[]> | number[];
type ParameterValues = Readonly<Record<string, ShelfSourceParameterValue>>;
type Composite = Extract<PublicShelfSource, { type: "composite" }>;
type Entry = Composite["sources"][number];
type Condition<O extends FieldOperator, V> = {
  field: string;
  operator: O;
  value: V;
};

function expectNumericOrdering() {
  type Numeric = "number" | "percentage" | "duration";
  for (const operator of [
    "lessThan",
    "lessThanOrEqual",
    "greaterThan",
    "greaterThanOrEqual",
  ] as const) {
    expectTypeOf<Condition<typeof operator, 3>>().toExtend<PublicFieldCondition<Numeric>>();
  }
}

function expectDatetimeOrdering() {
  for (const operator of [
    "lessThan",
    "lessThanOrEqual",
    "greaterThan",
    "greaterThanOrEqual",
  ] as const) {
    expectTypeOf<Condition<typeof operator, 1767225600000>>().toExtend<
      PublicFieldCondition<"datetime">
    >();
  }
}

function expectDayOperators() {
  for (const day of ["date", "datetime"] as const) {
    type Day = typeof day;
    expectTypeOf<Condition<"before", "2026-01-02">>().toExtend<PublicFieldCondition<Day>>();
    expectTypeOf<Condition<"after", "2026-01-02">>().toExtend<PublicFieldCondition<Day>>();
    expectTypeOf<Condition<"between", readonly ["2026-01-01", "2026-01-31"]>>().toExtend<
      PublicFieldCondition<Day>
    >();
    expectTypeOf<Condition<"withinLastDays", 7>>().toExtend<PublicFieldCondition<Day>>();
  }
}

describe("Deck Shelves public API", () => {
  it("declares the unsubscribe and no shape of app data", () => {
    expectTypeOf<Unsubscribe>().toEqualTypeOf<() => void>();
    // @ts-expect-error app data enters as fields, never as a projection
    expectTypeOf<import("./types").PublicAppMeta>();
  });

  it("declares the shelves, the eight source kinds and three descriptors", () => {
    expectTypeOf<PublicShelf>().toEqualTypeOf<{
      id: string;
      title: string;
      enabled: boolean;
      hidden: boolean;
      source: PublicShelfSource;
      limit?: number;
      unlimited?: boolean;
      sort?: string | string[];
      sortReverse?: boolean | boolean[];
    }>();
    expectTypeOf<PublicShelfSource["type"]>().toEqualTypeOf<
      "collection" | "tab" | "filter" | "external" | "smart" | "wishlist" | "store" | "composite"
    >();
    expectTypeOf<Extract<PublicShelfSource, { type: "filter" }>["filter"]>().toEqualTypeOf<
      { sort?: string; condition?: PublicCondition } | undefined
    >();
    expectTypeOf<PublicSmartShelf["mode"]>().toBeString();
    expectTypeOf<ExternalShelfSourceDescriptor["resolve"]>().toEqualTypeOf<
      (limit: number, params?: ParameterValues) => Ids
    >();
    expectTypeOf<SmartShelfSourceDescriptor["resolve"]>().toEqualTypeOf<
      (
        limit: number,
        params?: Readonly<Record<string, number>>,
        context?: ShelfResolveContext,
      ) => number[] | Promise<number[]>
    >();
    expectTypeOf<(limit: number, params?: Readonly<Record<string, number>>) => number[]>().toExtend<
      SmartShelfSourceDescriptor["resolve"]
    >();
    expectTypeOf<SmartShelfSourceDescriptor["defaultParams"]>().toEqualTypeOf<
      Readonly<Record<string, number>> | undefined
    >();
    expectTypeOf<NonNullable<SmartShelfSourceDescriptor["paramMeta"]>[string]>().toEqualTypeOf<{
      label: string;
      min: number;
      max: number;
      step: number;
      unit?: string;
    }>();
    expectTypeOf<ContextAwareShelfSourceDescriptor["context"]>().toEqualTypeOf<
      { requiresFocusedApp?: boolean } | undefined
    >();
  });

  it("lets a shelf and a smart shelf show every game of their result", () => {
    type Shelf = Pick<PublicShelf, "id" | "title" | "enabled" | "hidden" | "source">;
    type Smart = Pick<PublicSmartShelf, "id" | "title" | "enabled" | "hidden" | "mode">;
    expectTypeOf<PublicShelf["unlimited"]>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<Shelf & { limit: 20; unlimited: true }>().toExtend<PublicShelf>();
    expectTypeOf<Shelf>().toExtend<PublicShelf>();
    expectTypeOf<Shelf & { unlimited: 1 }>().not.toExtend<PublicShelf>();
    expectTypeOf<PublicSmartShelf["unlimited"]>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<Smart & { limit: 20; unlimited: true }>().toExtend<PublicSmartShelf>();
    expectTypeOf<Smart>().toExtend<PublicSmartShelf>();
    expectTypeOf<Smart & { unlimited: 1 }>().not.toExtend<PublicSmartShelf>();
  });

  it("takes a parameter of each type, with its default and what the type declares", () => {
    type Named<P> = P & { name: "order"; label: "Order" };
    type Range = { type: "number"; min: 1; max: 10; step: 1 };
    expectTypeOf<ShelfSourceParameter["type"]>().toEqualTypeOf<
      "boolean" | "number" | "enum" | "string" | "set"
    >();
    expectTypeOf<
      | Named<{ type: "boolean"; default: false }>
      | Named<Range & { default: 5 }>
      | Named<Range & { unit: "games"; default: 5 }>
      | Named<{ type: "enum"; values: ["newest", "best"]; default: "best" }>
      | Named<{ type: "string"; default: "" }>
      | Named<{ type: "string"; maxLength: 20; default: "" }>
      | Named<{ type: "set"; values: ["newest", "best"]; default: readonly [] }>
    >().toExtend<ShelfSourceParameter>();
    expectTypeOf<
      Named<{ type: "date"; default: "2026-01-01" }>
    >().not.toExtend<ShelfSourceParameter>();
    type Numeric = Range & { default: 5 };
    expectTypeOf<Named<Omit<Numeric, "min">>>().not.toExtend<ShelfSourceParameter>();
    expectTypeOf<Named<Omit<Numeric, "max">>>().not.toExtend<ShelfSourceParameter>();
    expectTypeOf<Named<Omit<Numeric, "step">>>().not.toExtend<ShelfSourceParameter>();
    expectTypeOf<Named<Range>>().not.toExtend<ShelfSourceParameter>();
    expectTypeOf<ShelfSourceParameter["default"]>().toEqualTypeOf<ShelfSourceParameterValue>();
    expectTypeOf<Named<{ type: "string"; default: 5 }>>().not.toExtend<ShelfSourceParameter>();
  });

  it("hands a source's resolve the values of its parameters", () => {
    type Parameters = ReadonlyArray<ShelfSourceParameter> | undefined;
    expectTypeOf<ShelfSourceParameterValue>().toEqualTypeOf<
      boolean | number | string | ReadonlyArray<string>
    >();
    expectTypeOf<ExternalShelfSourceDescriptor["parameters"]>().toEqualTypeOf<Parameters>();
    expectTypeOf<ContextAwareShelfSourceDescriptor["parameters"]>().toEqualTypeOf<Parameters>();
    expectTypeOf<ExternalShelfSourceDescriptor["resolve"]>().toBeCallableWith(10);
    expectTypeOf<ExternalShelfSourceDescriptor["resolve"]>().toBeCallableWith(10, {
      recent: true,
      places: 5,
      order: "best",
      genres: ["puzzle", "racing"],
    });
    expectTypeOf<Extract<PublicShelfSource, { type: "external" }>>().toEqualTypeOf<{
      type: "external";
      sourceId: string;
      params?: ParameterValues;
    }>();
  });

  it("takes a source written for 5.0 as it was", () => {
    type Plain50 = Contract50.ExternalShelfSourceDescriptor;
    type ContextAware50 = Contract50.ContextAwareShelfSourceDescriptor;
    expectTypeOf<Plain50>().toExtend<ExternalShelfSourceDescriptor>();
    expectTypeOf<Plain50["resolve"]>().toExtend<ExternalShelfSourceDescriptor["resolve"]>();
    expectTypeOf<ContextAware50>().toExtend<ContextAwareShelfSourceDescriptor>();
    expectTypeOf<Contract50.PublicShelfSource>().toExtend<PublicShelfSource>();
    expectTypeOf<PublicShelfSource>().toExtend<Contract50.PublicShelfSource>();
  });

  it("gives a composite a joined-result condition, and each source its own pick", () => {
    expectTypeOf<Composite["combine"]>().toEqualTypeOf<"union" | "intersection">();
    expectTypeOf<Composite["postFilter"]>().toEqualTypeOf<PublicCondition | undefined>();
    expectTypeOf<Entry["sort"]>().toEqualTypeOf<string | string[] | undefined>();
    expectTypeOf<Entry["sortReverse"]>().toEqualTypeOf<boolean | boolean[] | undefined>();
    expectTypeOf<Entry["limit"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<Entry["manualOrder"]>().toEqualTypeOf<number[] | undefined>();
    expectTypeOf<Composite>().not.toHaveProperty("orderPolicy");
    expectTypeOf<Entry>().not.toHaveProperty("entryOrder");
    expectTypeOf<Entry>().not.toHaveProperty("entryLimit");
    expectTypeOf<{ type: "wishlist" }>().toExtend<Entry>();
    expectTypeOf<{
      type: "composite";
      combine: "union";
      sources: [{ type: "composite"; combine: "intersection"; sources: [] }];
    }>().toExtend<PublicShelfSource>();
  });

  it("keeps the context-aware descriptor assignable to the plain one", () => {
    expectTypeOf<ContextAwareShelfSourceDescriptor>().toExtend<ExternalShelfSourceDescriptor>();
  });

  it("keeps the context-aware resolve callable with a limit alone", () => {
    function callWithJustLimit(resolve: ContextAwareShelfSourceDescriptor["resolve"]) {
      return resolve(10);
    }
    expectTypeOf(callWithJustLimit).returns.toEqualTypeOf<Ids>();
  });

  it("accepts the full call shape of the context-aware resolve", () => {
    function callWithFullContext(
      resolve: ContextAwareShelfSourceDescriptor["resolve"],
      context: ShelfResolveContext,
    ) {
      return resolve(10, { foo: "bar" }, context, new AbortController().signal);
    }
    expectTypeOf(callWithFullContext).returns.toEqualTypeOf<Ids>();
  });

  it("keeps the resolve context's fields nullable", () => {
    expectTypeOf<ShelfResolveContext>().toEqualTypeOf<{
      focusedAppid: number | null;
      shelfId: string | null;
    }>();
  });

  it("offers the shelves members", () => {
    expectTypeOf<Api["registerShelfSource"]>().toEqualTypeOf<
      (d: ExternalShelfSourceDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["registerSmartShelfSource"]>().toEqualTypeOf<
      (d: SmartShelfSourceDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["registerContextAwareShelfSource"]>().toEqualTypeOf<
      (d: ContextAwareShelfSourceDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["getRegisteredSources"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<ExternalShelfSourceDescriptor>>
    >();
    expectTypeOf<Api["getRegisteredSmartSources"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<SmartShelfSourceDescriptor>>
    >();
    expectTypeOf<Api["getRegisteredContextAwareShelfSources"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<ContextAwareShelfSourceDescriptor>>
    >();
    expectTypeOf<Api["getShelves"]>().returns.toEqualTypeOf<ReadonlyArray<PublicShelf>>();
    expectTypeOf<Api["getSmartShelves"]>().returns.toEqualTypeOf<ReadonlyArray<PublicSmartShelf>>();
    expectTypeOf<Api["subscribeShelves"]>().toEqualTypeOf<
      (cb: (shelves: ReadonlyArray<PublicShelf>) => void) => Unsubscribe
    >();
    expectTypeOf<Api["subscribeSmartShelves"]>().toEqualTypeOf<
      (cb: (shelves: ReadonlyArray<PublicSmartShelf>) => void) => Unsubscribe
    >();
    expectTypeOf<Api["refreshShelf"]>().toEqualTypeOf<(shelfId: string) => void>();
  });

  it("declares what a shelf shows and the page a read asks for", () => {
    expectTypeOf<PublicShelfResult>().toEqualTypeOf<{
      shelfId: string;
      revision: string;
      state: "ready" | "empty" | "absent" | "error" | "loading" | "offline";
      stale: boolean;
      view: "shown";
      ids: ReadonlyArray<number>;
      offset: number;
      count: number;
      total?: number;
      limit?: number;
      complete: boolean;
    }>();
    expectTypeOf<PublicShelfResultPage>().toEqualTypeOf<{ offset?: number; size?: number }>();
    expectTypeOf<{ offset: 5; size: 10 }>().toExtend<PublicShelfResultPage>();
    expectTypeOf<{ offset: "5" }>().not.toExtend<PublicShelfResultPage>();
  });

  it("takes a result in each state, cut or whole, and under no other view", () => {
    type Result<State, View = "shown"> = {
      shelfId: "favorites";
      revision: "7";
      state: State;
      stale: boolean;
      view: View;
      ids: [220, 620];
      offset: 0;
      count: 2;
      complete: boolean;
    };
    for (const state of ["ready", "empty", "absent", "error", "loading", "offline"] as const) {
      expectTypeOf<Result<typeof state>>().toExtend<PublicShelfResult>();
    }
    expectTypeOf<Result<"ready"> & { total: 30; limit: 20 }>().toExtend<PublicShelfResult>();
    expectTypeOf<Result<"stale">>().not.toExtend<PublicShelfResult>();
    expectTypeOf<Result<"ready", "matched">>().not.toExtend<PublicShelfResult>();
  });

  it("offers the refresh of a source and a shelf's result, read and followed", () => {
    expectTypeOf<Api["refreshShelfSource"]>().toEqualTypeOf<(sourceId: string) => void>();
    expectTypeOf<Api["getShelfResult"]>().toEqualTypeOf<
      (shelfId: string, page?: PublicShelfResultPage) => PublicShelfResult | null
    >();
    expectTypeOf<Api["subscribeShelfResult"]>().toEqualTypeOf<
      (shelfId: string, cb: (result: PublicShelfResult) => void) => Unsubscribe
    >();
  });

  it("declares the three kinds of condition and the saved filters", () => {
    expectTypeOf<PublicFilterCondition>().toEqualTypeOf<{
      filter: string;
      options?: Readonly<Record<string, unknown>>;
      negate?: boolean;
    }>();
    expectTypeOf<PublicConditionGroup>().toEqualTypeOf<{
      match: "all" | "any";
      conditions: ReadonlyArray<PublicCondition>;
      negate?: boolean;
    }>();
    expectTypeOf<PublicCondition>().toEqualTypeOf<
      PublicFilterCondition | PublicFieldCondition | PublicConditionGroup
    >();
    expectTypeOf<PublicSavedFilter>().toEqualTypeOf<{
      id: string;
      name: string;
      description?: string;
      condition?: PublicCondition;
    }>();
    expectTypeOf<PublicSavedSmartFilter>().toEqualTypeOf<{
      id: string;
      name: string;
      description?: string;
      mode?: string;
      smartParams?: Record<string, number>;
      condition?: PublicCondition;
      sort?: string | ReadonlyArray<string>;
      sortReverse?: boolean | ReadonlyArray<boolean>;
      limit?: number;
      visibleHours?: ReadonlyArray<number>;
      visibleDaysOfWeek?: ReadonlyArray<number>;
    }>();
    expectTypeOf<ExternalSavedFilterDescriptor>().toEqualTypeOf<{
      id: string;
      name: string;
      description?: string;
      version?: string | number;
      condition?: PublicCondition;
    }>();
  });

  it("offers the filters members and no filter type a plugin adds", () => {
    expectTypeOf<Api["registerSavedFilter"]>().toEqualTypeOf<
      (d: ExternalSavedFilterDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["getSavedFilters"]>().returns.toEqualTypeOf<
      ReadonlyArray<PublicSavedFilter>
    >();
    expectTypeOf<Api["getSavedSmartFilters"]>().returns.toEqualTypeOf<
      ReadonlyArray<PublicSavedSmartFilter>
    >();
    expectTypeOf<Api["subscribeSavedFilters"]>().toEqualTypeOf<
      (cb: (filters: ReadonlyArray<PublicSavedFilter>) => void) => Unsubscribe
    >();
    expectTypeOf<Api>().not.toHaveProperty("registerFilterType");
    expectTypeOf<Api>().not.toHaveProperty("getRegisteredFilterTypes");
    // @ts-expect-error a plugin's data enters conditions as fields
    expectTypeOf<import("./types").ExternalFilterTypeDescriptor>();
  });

  it("takes each operator of the table with the value of its field type", () => {
    type Numeric = "number" | "percentage" | "duration";
    expectTypeOf<Condition<"equals", true>>().toExtend<PublicFieldCondition<"boolean">>();
    expectTypeOf<Condition<"equals", 3>>().toExtend<PublicFieldCondition<Numeric>>();
    expectNumericOrdering();
    expectTypeOf<Condition<"between", readonly [1, 5]>>().toExtend<PublicFieldCondition<Numeric>>();
    expectTypeOf<Condition<"isAnyOf", readonly [1, 5]>>().toExtend<PublicFieldCondition<Numeric>>();
    expectTypeOf<Condition<"isAnyOf", readonly ["a", "b"]>>().toExtend<
      PublicFieldCondition<"enum">
    >();
    expectTypeOf<Condition<"contains", "ab">>().toExtend<PublicFieldCondition<"string">>();
    expectTypeOf<Condition<"startsWith", "ab">>().toExtend<PublicFieldCondition<"string">>();
    expectTypeOf<Condition<"matches", "^a.b$">>().toExtend<PublicFieldCondition<"string">>();
    expectTypeOf<Condition<"isAnyOf", readonly ["ab"]>>().toExtend<
      PublicFieldCondition<"string">
    >();
    expectDatetimeOrdering();
    expectDayOperators();
    expectTypeOf<Condition<"has", "a">>().toExtend<PublicFieldCondition<"set">>();
    expectTypeOf<Condition<"hasAnyOf", readonly ["a"]>>().toExtend<PublicFieldCondition<"set">>();
    expectTypeOf<Condition<"hasAllOf", readonly ["a"]>>().toExtend<PublicFieldCondition<"set">>();
    expectTypeOf<{ field: string; operator: "isEmpty" }>().toExtend<PublicFieldCondition<"set">>();
    expectTypeOf<{ field: string; operator: "isKnown" }>().toExtend<
      PublicFieldCondition<FieldType>
    >();
    expectTypeOf<{ field: string; operator: "isUnknown" }>().toExtend<
      PublicFieldCondition<"boolean">
    >();
  });

  it("refuses a value that does not fit its operator", () => {
    expectTypeOf<Condition<"between", readonly [1]>>().not.toExtend<
      PublicFieldCondition<"number">
    >();
    expectTypeOf<Condition<"isEmpty", "a">>().not.toExtend<PublicFieldCondition<"set">>();
    expectTypeOf<Condition<"equals", 1>>().not.toExtend<PublicFieldCondition<"boolean">>();
    expectTypeOf<Condition<"equals", "a">>().not.toExtend<PublicFieldCondition<"string">>();
    expectTypeOf<Condition<"lessThan", 1>>().not.toExtend<PublicFieldCondition<"date">>();
  });

  it("keeps a field condition's value, negation and match case optional", () => {
    expectTypeOf<{ field: string; operator: "contains" }>().toExtend<PublicFieldCondition>();
    expectTypeOf<PublicFieldCondition["negate"]>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<PublicFieldCondition["matchCase"]>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<PublicFieldCondition["field"]>().toBeString();
    expectTypeOf<FieldOperator>().toEqualTypeOf<
      | "equals"
      | "lessThan"
      | "lessThanOrEqual"
      | "greaterThan"
      | "greaterThanOrEqual"
      | "between"
      | "isAnyOf"
      | "contains"
      | "startsWith"
      | "matches"
      | "before"
      | "after"
      | "withinLastDays"
      | "has"
      | "hasAnyOf"
      | "hasAllOf"
      | "isEmpty"
      | "isKnown"
      | "isUnknown"
    >();
  });

  it("declares the order provider and offers the sorting members", () => {
    expectTypeOf<OrderProviderDescriptor["order"]>().toEqualTypeOf<
      (ids: ReadonlyArray<number>, signal: AbortSignal) => Promise<ReadonlyArray<number>>
    >();
    expectTypeOf<OrderProviderDescriptor["label"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<OrderProviderDescriptor["displayName"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<Api["registerOrderProvider"]>().toEqualTypeOf<
      (d: OrderProviderDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["getRegisteredOrderProviders"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<OrderProviderDescriptor>>
    >();
    expectTypeOf<Api>().not.toHaveProperty("registerSortOption");
    // @ts-expect-error an order comes from an order provider or a field
    expectTypeOf<import("./types").ExternalSortOptionDescriptor>();
  });

  it("declares the data provider and its field descriptors", () => {
    expectTypeOf<DataProviderDescriptor["id"]>().toBeString();
    expectTypeOf<DataProviderDescriptor["displayName"]>().toBeString();
    expectTypeOf<DataProviderDescriptor["fields"]>().toEqualTypeOf<
      ReadonlyArray<FieldDescriptor>
    >();
    expectTypeOf<DataProviderDescriptor["resolve"]>().toEqualTypeOf<
      (query: DataQuery, signal: AbortSignal) => Promise<DataEnvelope>
    >();
    expectTypeOf<NonNullable<DataProviderDescriptor["subscribe"]>>().toEqualTypeOf<
      (onChange: (change: DataChange) => void) => Unsubscribe
    >();
    expectTypeOf<DataChange>().toEqualTypeOf<{
      entities?: ReadonlyArray<string>;
      fields?: ReadonlyArray<string>;
    }>();
    expectTypeOf<DataProviderDescriptor["aliases"]>().toEqualTypeOf<
      ReadonlyArray<FilterAlias | SortAlias | RuleAlias> | undefined
    >();

    expectTypeOf<FieldDescriptor["type"]>().toEqualTypeOf<FieldType>();
    expectTypeOf<FieldDescriptor["scope"]>().toEqualTypeOf<"game" | "device">();
    expectTypeOf<FieldDescriptor["uses"]>().toEqualTypeOf<
      ReadonlyArray<"filter" | "sort" | "widget">
    >();
    expectTypeOf<FieldDescriptor["maxAge"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<FieldDescriptor["dependsOnAccount"]>().toBeBoolean();
    expectTypeOf<NonNullable<FieldDescriptor["renderEditor"]>>().parameter(0).toEqualTypeOf<{
      condition: PublicFieldCondition;
      onChange: (next: PublicFieldCondition) => void;
    }>();
  });

  it("asks each field type for what it needs", () => {
    type Named = { id: string; displayName: string; dependsOnAccount: false };
    type Field<T> = Named & { scope: "game"; uses: ["filter"] } & T;
    for (const type of ["boolean", "percentage", "string", "date", "datetime", "set"] as const) {
      expectTypeOf<Field<{ type: typeof type }>>().toExtend<FieldDescriptor>();
    }
    expectTypeOf<Field<{ type: "number" }>>().toExtend<FieldDescriptor>();
    expectTypeOf<Field<{ type: "number"; unit: "fps" }>>().toExtend<FieldDescriptor>();
    expectTypeOf<Field<{ type: "enum"; values: ["a"] }>>().toExtend<FieldDescriptor>();
    expectTypeOf<Field<{ type: "duration"; unit: "hours" }>>().toExtend<FieldDescriptor>();
    expectTypeOf<Field<{ type: "set"; values: ["a"] }>>().toExtend<FieldDescriptor>();
    expectTypeOf<
      Named & { scope: "device"; uses: ["sort", "widget"]; type: "string"; maxAge: 60 }
    >().toExtend<FieldDescriptor>();

    expectTypeOf<Field<{ type: "enum" }>>().not.toExtend<FieldDescriptor>();
    expectTypeOf<Field<{ type: "duration" }>>().not.toExtend<FieldDescriptor>();
    expectTypeOf<Field<{ type: "duration"; unit: "days" }>>().not.toExtend<FieldDescriptor>();
    expectTypeOf<
      Named & { scope: "session"; uses: ["filter"]; type: "string" }
    >().not.toExtend<FieldDescriptor>();
    expectTypeOf<
      Named & { scope: "game"; uses: ["show"]; type: "string" }
    >().not.toExtend<FieldDescriptor>();
    expectTypeOf<{
      id: string;
      displayName: string;
      scope: "game";
      uses: ["filter"];
      type: "string";
    }>().not.toExtend<FieldDescriptor>();
  });

  it("declares the query and the envelope, with known falsy values", () => {
    expectTypeOf<DataQuery>().toEqualTypeOf<{
      scope: "game" | "device";
      entities: ReadonlyArray<string>;
      fields: ReadonlyArray<string>;
      account: unknown;
      revision: number;
    }>();
    for (const value of [false, 0, "", []] as const) {
      expectTypeOf<{ known: true; value: typeof value }>().toExtend<DataCell>();
    }
    expectTypeOf<{ known: false }>().toExtend<DataCell>();
    expectTypeOf<{ known: false; value: 1 }>().not.toExtend<DataCell>();
    expectTypeOf<{ known: true }>().not.toExtend<DataCell>();
    expectTypeOf<DataEnvelope["cells"]>().toEqualTypeOf<
      Readonly<Record<string, Readonly<Record<string, DataCell>>>>
    >();
    expectTypeOf<DataEnvelope["complete"]>().toBeBoolean();
    expectTypeOf<DataEnvelope["offline"]>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<{ cells: Record<string, never>; offline: true }>().not.toExtend<DataEnvelope>();
  });

  it("offers the data members", () => {
    expectTypeOf<Api["registerDataProvider"]>().toEqualTypeOf<
      (d: DataProviderDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["getRegisteredDataProviders"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<DataProviderDescriptor>>
    >();
    expectTypeOf<Api>().not.toHaveProperty("registerMetadataProvider");
  });

  it("reads a stored filter type through a definition of data, never a call", () => {
    type On<C> = { filterType: string; condition: C };
    const field = { field: "acme.minutes", operator: "greaterThanOrEqual" } as const;
    expectTypeOf<On<typeof field & { value: 30 }>>().toExtend<FilterAlias>();
    expectTypeOf<
      On<typeof field & { value: { option: "hours"; default: 1; times: 60 }; unknownAs: 0 }>
    >().toExtend<FilterAlias>();
    expectTypeOf<
      On<{
        field: "acme.state";
        operator: "equals";
        value: { option: "state"; map: { "1": true; "0": false } };
        ifUnknown: false;
      }>
    >().toExtend<FilterAlias>();
    expectTypeOf<
      On<{ field: "acme.seen"; operator: "greaterThan"; value: { secondsAgo: { option: "days" } } }>
    >().toExtend<FilterAlias>();
    expectTypeOf<
      On<{ field: "acme.tags"; operator: "hasAnyOf"; value: { option: "tags" }; matchMarks: false }>
    >().toExtend<FilterAlias>();
    expectTypeOf<
      On<{ match: "all"; conditions: [typeof field & { value: 1 }]; negate: true }>
    >().toExtend<FilterAlias>();
    expectTypeOf<
      On<{ match: "any"; conditions: { option: "conditions" } }>
    >().toExtend<FilterAlias>();
    expectTypeOf<
      On<{
        match: "weighted";
        conditions: { option: "conditions" };
        weights: { option: "weights" };
        threshold: { option: "threshold"; default: 1 };
      }>
    >().toExtend<FilterAlias>();
    expectTypeOf<
      On<{
        match: "weighted";
        conditions: { option: "friends"; each: { field: "acme.owners"; operator: "has" } };
        threshold: 2;
      }>
    >().toExtend<FilterAlias>();
    expectTypeOf<
      On<{
        match: "count";
        conditions: { option: "conditions" };
        atLeast: { option: "least"; default: 1 };
        atMost: { option: "most" };
      }>
    >().toExtend<FilterAlias>();
    expectTypeOf<
      On<{
        option: "mode";
        cases: { only: typeof field & { value: 1 } };
        ifMissing: typeof field & { value: 2 };
        ifEmpty: { match: "all"; conditions: [] };
        otherwise: { match: "any"; conditions: [] };
      }>
    >().toExtend<FilterAlias>();
    expectTypeOf<FilterAlias["joined"]>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<On<typeof field & { value: () => number }>>().not.toExtend<FilterAlias>();
    expectTypeOf<On<() => boolean>>().not.toExtend<FilterAlias>();
    expectTypeOf<
      Extract<AliasCondition, { field: string }>["operator"]
    >().toEqualTypeOf<FieldOperator>();
  });

  it("reads stored options as loosely as the alias says, with an answer when it cannot", () => {
    const deckLevel: FilterAlias = {
      filterType: "acme.level",
      ifUnreadable: true,
      condition: {
        field: "acme.level",
        operator: "isAnyOf",
        value: {
          option: "levels",
          map: { verified: "3", playable: "2" },
          trim: true,
          dropUnmapped: true,
        },
      },
    };
    const atLeastMinutes: FilterAlias = {
      filterType: "acme.minutes",
      ifUnreadable: false,
      condition: {
        field: "acme.minutes",
        operator: "greaterThanOrEqual",
        value: { option: "min", strictNumbers: true },
      },
    };
    expectTypeOf([deckLevel, atLeastMinutes]).toExtend<readonly FilterAlias[]>();
    expectTypeOf<FilterAlias["ifUnreadable"]>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<{
      filterType: "acme.x";
      condition: { field: "acme.x"; operator: "isKnown" };
      ifUnreadable: () => boolean;
    }>().not.toExtend<FilterAlias>();
  });

  it("declares at least two of three conditions as a group by count", () => {
    const wellLiked: FilterAlias = {
      filterType: "acme.well-liked",
      condition: {
        match: "count",
        atLeast: 2,
        conditions: [
          { field: "acme.stars", operator: "greaterThanOrEqual", value: 4 },
          { field: "acme.friendsPlaying", operator: "greaterThan", value: 0 },
          { field: "acme.finished", operator: "equals", value: true },
        ],
      },
    };
    expectTypeOf(wellLiked.condition).toExtend<AliasCondition>();
    expectTypeOf<Extract<AliasCondition, { match: string }>["match"]>().toEqualTypeOf<
      "all" | "any" | "weighted" | "count"
    >();
    expectTypeOf<{
      filterType: "acme.x";
      condition: { match: "count"; conditions: []; atLeast: () => number };
    }>().not.toExtend<FilterAlias>();
  });

  it("takes bounds only on a group by count, and a threshold only on a weighted one", () => {
    const conditions: AliasCondition[] = [];
    const bounded: AliasCondition[] = [
      { match: "count", conditions, atLeast: 1, atMost: 2 },
      { match: "weighted", conditions, weights: [], threshold: 1 },
      // @ts-expect-error a bound belongs to a group by count
      { match: "all", conditions, atLeast: 1 },
      // @ts-expect-error a bound belongs to a group by count
      { match: "weighted", conditions, atMost: 1 },
      // @ts-expect-error a threshold belongs to a weighted group
      { match: "count", conditions, threshold: 1 },
    ];
    expectTypeOf(bounded).toExtend<readonly AliasCondition[]>();
  });

  it("reads a stored rule through a definition on the clock and the device, with its evidence", () => {
    expectTypeOf<{
      ruleKind: "acme.evening";
      condition: {
        clock: "hour";
        operator: "within";
        value: [{ option: "start"; default: 18 }, { option: "end"; default: 23 }];
      };
    }>().toExtend<RuleAlias>();
    expectTypeOf<{
      ruleKind: "acme.docked";
      condition: { field: "acme.docked"; operator: "equals"; value: true; ifUnknown: true };
      evidence: { field: "acme.docked"; operator: "isKnown" };
    }>().toExtend<RuleAlias>();
    expectTypeOf<{
      ruleKind: "acme.holidays";
      condition: {
        match: "any";
        conditions: {
          option: "ranges";
          each: {
            clock: "day";
            operator: "within";
            value: [{ member: "start" }, { member: "end" }];
          };
        };
      };
    }>().toExtend<RuleAlias>();
    expectTypeOf<{
      ruleKind: "acme.x";
      condition: { clock: "year"; operator: "isAnyOf" };
    }>().not.toExtend<RuleAlias>();
    expectTypeOf<{ ruleKind: "acme.x"; matches: () => boolean }>().not.toExtend<RuleAlias>();
    expectTypeOf<
      NonNullable<SmartShelfSourceDescriptor["defaultWindows"]>[number]
    >().toEqualTypeOf<{
      start: number;
      end: number;
      days?: ReadonlyArray<number>;
    }>();
  });

  it("orders a sort key by field and condition parts, never a call", () => {
    expectTypeOf<{
      sortKey: "acme.length";
      parts: [
        { field: "acme.length"; descending: true; unknownAs: 0 },
        { condition: { field: "acme.done"; operator: "equals"; value: true } },
        { field: "game.sortName" },
      ];
    }>().toExtend<SortAlias>();
    expectTypeOf<{
      sortKey: "acme.price";
      parts: [{ field: "acme.price"; unknownAs: 0 }];
      sourceTypes: ["wishlist", "store"];
    }>().toExtend<SortAlias>();
    expectTypeOf<{
      sortKey: "acme.price";
      parts: [];
      sourceTypes: ["friends"];
    }>().not.toExtend<SortAlias>();
    expectTypeOf<{ compare: (a: number, b: number) => number }>().not.toExtend<AliasSortPart>();
    expectTypeOf<{
      id: "acme";
      displayName: "Acme";
      fields: [];
      resolve: (q: DataQuery, s: AbortSignal) => Promise<DataEnvelope>;
      aliases: [
        { filterType: "acme.long"; condition: { field: "acme.length"; operator: "isKnown" } },
        { sortKey: "acme.length"; parts: [{ field: "acme.length" }] },
      ];
    }>().toExtend<DataProviderDescriptor>();
  });

  it("names a filter type and a sort key with an optional label", () => {
    expectTypeOf<FilterAlias["displayName"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<SortAlias["displayName"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<{
      filterType: "acme.long";
      displayName: "Long games";
      condition: { field: "acme.length"; operator: "isKnown" };
    }>().toExtend<FilterAlias>();
    expectTypeOf<{
      sortKey: "acme.length";
      displayName: "Longest first";
      parts: [{ field: "acme.length"; descending: true }];
    }>().toExtend<SortAlias>();
    expectTypeOf<{
      sortKey: "acme.length";
      displayName: () => string;
      parts: [];
    }>().not.toExtend<SortAlias>();
  });

  it("lets an alias leave the editor's lists, and offers it otherwise", () => {
    expectTypeOf<FilterAlias["listed"]>().toEqualTypeOf<false | undefined>();
    expectTypeOf<SortAlias["listed"]>().toEqualTypeOf<false | undefined>();
  });

  it("takes a field no editor lists", () => {
    expectTypeOf<{
      id: "acme.tieBreak";
      scope: "game";
      type: "number";
      displayName: "Tie break";
      uses: [];
      dependsOnAccount: false;
    }>().toExtend<FieldDescriptor>();
  });

  it("declares the import and export shapes and their members", () => {
    expectTypeOf<ImportTarget>().toEqualTypeOf<"shelves" | "smart_shelves">();
    expectTypeOf<ExternalImportTypeDescriptor["target"]>().toEqualTypeOf<
      ImportTarget | undefined
    >();
    expectTypeOf<ExternalImportTypeDescriptor["parse"]>().toEqualTypeOf<
      ((raw: string) => Promise<unknown>) | undefined
    >();
    expectTypeOf<ExportHandlerDescriptor["export"]>().toEqualTypeOf<
      (snapshotJson: string) => string | Promise<string>
    >();
    expectTypeOf<ImportHandlerDescriptor["import"]>().toEqualTypeOf<
      (raw: string) => string | Promise<string>
    >();
    expectTypeOf<ExportHandlerDescriptor["displayName"]>().toBeString();
    expectTypeOf<ParsedImport>().toEqualTypeOf<{
      shelves?: Array<{
        title: string;
        source: { type: "external"; sourceId: string };
        limit?: number;
      }>;
      smartShelves?: Array<{ title: string; mode: string; limit?: number }>;
    }>();
    expectTypeOf<Api["registerImportType"]>().toEqualTypeOf<
      (d: ExternalImportTypeDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["registerExportHandler"]>().toEqualTypeOf<
      (d: ExportHandlerDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["registerImportHandler"]>().toEqualTypeOf<
      (d: ImportHandlerDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["getRegisteredImportTypes"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<ExternalImportTypeDescriptor>>
    >();
    expectTypeOf<Api["getRegisteredImportTypesForTarget"]>().toEqualTypeOf<
      (target: ImportTarget) => ReadonlyArray<Listed<ExternalImportTypeDescriptor>>
    >();
    expectTypeOf<Api["getRegisteredExportHandlers"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<ExportHandlerDescriptor>>
    >();
    expectTypeOf<Api["getRegisteredImportHandlers"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<ImportHandlerDescriptor>>
    >();
  });

  it("declares the catalog shapes and the four read-only lists", () => {
    expectTypeOf<PublicTriggerKind>().toEqualTypeOf<{
      kind: string;
      category: string;
      categoryTitleKey: string;
      defaults?: Readonly<Record<string, unknown>>;
      invertible: boolean;
    }>();
    expectTypeOf<PublicShelfTemplate>().toEqualTypeOf<{
      id: string;
      titleKey: string;
      category: string;
      requiresOnline: boolean;
      defaultSort?: string;
      source: PublicShelfSource;
    }>();
    expectTypeOf<PublicShortcut>().toEqualTypeOf<{
      action: string;
      defaultCombo: string | null;
      combo: string | null;
    }>();
    expectTypeOf<PublicKeyboardShortcut>().toEqualTypeOf<{
      action: string;
      combo: string | null;
    }>();
    expectTypeOf<Api["listTriggerCatalog"]>().returns.toEqualTypeOf<
      ReadonlyArray<PublicTriggerKind>
    >();
    expectTypeOf<Api["listShelfTemplates"]>().returns.toEqualTypeOf<
      ReadonlyArray<PublicShelfTemplate>
    >();
    expectTypeOf<Api["listShortcuts"]>().returns.toEqualTypeOf<ReadonlyArray<PublicShortcut>>();
    expectTypeOf<Api["listKeyboardShortcuts"]>().returns.toEqualTypeOf<
      ReadonlyArray<PublicKeyboardShortcut>
    >();
  });

  it("declares the focused card and offers the focus members", () => {
    expectTypeOf<FocusedCardInfo>().toEqualTypeOf<{ appid: number; shelfId: string | null }>();
    expectTypeOf<Api["getFocusedCard"]>().returns.toEqualTypeOf<FocusedCardInfo | null>();
    expectTypeOf<Api["subscribeFocusedCard"]>().toEqualTypeOf<
      (cb: (info: FocusedCardInfo | null) => void) => Unsubscribe
    >();
  });

  it("declares the seven asset types and offers the URL list", () => {
    expectTypeOf<AssetType>().toEqualTypeOf<
      "hero" | "heroBlur" | "portrait" | "landscape" | "logo" | "icon" | "storeBackground"
    >();
    expectTypeOf<Api["getAssetUrls"]>().toEqualTypeOf<
      (appid: number, type: AssetType) => string[]
    >();
  });

  it("declares the profile and offers the profiles members", () => {
    expectTypeOf<PublicProfile>().toEqualTypeOf<{
      id: string;
      name: string;
      createdAt: string;
      active: boolean;
    }>();
    expectTypeOf<Api["getProfiles"]>().returns.toEqualTypeOf<ReadonlyArray<PublicProfile>>();
    expectTypeOf<Api["getActiveProfile"]>().returns.toEqualTypeOf<PublicProfile | null>();
    expectTypeOf<Api["subscribeProfiles"]>().toEqualTypeOf<
      (cb: (profiles: ReadonlyArray<PublicProfile>) => void) => Unsubscribe
    >();
  });

  it("declares the integration info and members", () => {
    expectTypeOf<IntegrationInfo>().toEqualTypeOf<{
      id: string;
      displayName: string;
      installed: boolean;
      enabled: boolean;
      status?: "ready" | "failing" | "absent";
    }>();
    expectTypeOf<Api["getIntegrations"]>().returns.toEqualTypeOf<ReadonlyArray<IntegrationInfo>>();
    expectTypeOf<Api["subscribeIntegrations"]>().toEqualTypeOf<
      (cb: (integrations: ReadonlyArray<IntegrationInfo>) => void) => Unsubscribe
    >();
  });

  it("declares the settings snapshot, the environment and their members", () => {
    expectTypeOf<PublicSettingsSnapshot>().toEqualTypeOf<{
      enabled: boolean;
      hideRecents: boolean;
      recentsReplaceSource: boolean;
      hideHomeTabs: boolean;
      shelfHeroBackground: boolean;
      globalHeroEnabled: boolean;
      globalFullPageShelf: boolean;
      smartShelvesEnabled: boolean;
      unifiedListEnabled: boolean;
      lightModeEnabled: boolean;
      onlineFeaturesEnabled: boolean;
      updateNotifyEnabled: boolean;
      integrationsEnabled: Readonly<Record<string, boolean>>;
      featureToggles: Readonly<Record<string, boolean>>;
      activeProfileName: string | null;
    }>();
    expectTypeOf<EnvironmentInfo>().toEqualTypeOf<{
      pluginVersion: string;
      apiVersion: number;
      contractVersion: string;
      locale: string;
      isGamepadUi: boolean;
      os?: string;
    }>();
    expectTypeOf<Api["getSettingsSnapshot"]>().returns.toEqualTypeOf<PublicSettingsSnapshot>();
    expectTypeOf<Api["subscribeSettingsSnapshot"]>().toEqualTypeOf<
      (cb: (snapshot: PublicSettingsSnapshot) => void) => Unsubscribe
    >();
    expectTypeOf<Api["getEnvironment"]>().returns.toEqualTypeOf<EnvironmentInfo>();
  });

  it("declares the search shapes and offers the search members", () => {
    expectTypeOf<SearchProviderDescriptor["search"]>().toEqualTypeOf<
      (query: string, limit: number) => Promise<SearchHit[]> | SearchHit[]
    >();
    expectTypeOf<SearchProviderDescriptor["priority"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<SearchHit>().toEqualTypeOf<{
      id: string;
      appid?: number;
      title?: string;
      subtitle?: string;
      score?: number;
      onActivate?: () => void;
    }>();
    expectTypeOf<Api["registerSearchProvider"]>().toEqualTypeOf<
      (d: SearchProviderDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["getRegisteredSearchProviders"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<SearchProviderDescriptor>>
    >();
  });

  it("declares the side-menu shapes and offers the side-menu members", () => {
    expectTypeOf<SideMenuProviderDescriptor["resolve"]>().toEqualTypeOf<
      (context: SideMenuContext) => Promise<SideMenuEntry[]> | SideMenuEntry[]
    >();
    expectTypeOf<SideMenuContext>().toEqualTypeOf<{
      shelfId: string | null;
      focusedAppid: number | null;
    }>();
    expectTypeOf<SideMenuEntry["onActivate"]>().toEqualTypeOf<() => void | Promise<void>>();
    expectTypeOf<SideMenuEntry["disabled"]>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<Api["registerSideMenuProvider"]>().toEqualTypeOf<
      (d: SideMenuProviderDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["getRegisteredSideMenuProviders"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<SideMenuProviderDescriptor>>
    >();
  });

  it("declares the five provider descriptors and their members", () => {
    expectTypeOf<ContextProviderDescriptor["subscribe"]>().toEqualTypeOf<
      (cb: (value: unknown) => void) => () => void
    >();
    expectTypeOf<WidgetProviderDescriptor["refreshPolicy"]>().toEqualTypeOf<
      number | "focus" | null | undefined
    >();
    expectTypeOf<ShelfRendererDescriptor["cardMode"]>().toEqualTypeOf<
      "normal" | "featured" | "compact" | undefined
    >();
    expectTypeOf<ShelfRendererDescriptor["virtualizeAfter"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<ShelfRendererDescriptor["layout"]>().parameter(0).toEqualTypeOf<{
      items: ReadonlyArray<{ appid: number; name?: string }>;
      focusedAppid: number | null;
      cardWidth: number;
      cardHeight: number;
      featured: boolean;
    }>();
    expectTypeOf<StatisticsEntry>().toEqualTypeOf<{
      id: string;
      label: string;
      value: string | number;
      unit?: string;
      category?: string;
    }>();
    expectTypeOf<StatisticsProviderDescriptor["resolve"]>().returns.toEqualTypeOf<
      Promise<ReadonlyArray<StatisticsEntry>> | ReadonlyArray<StatisticsEntry>
    >();
    expectTypeOf<RecommendationEntry>().toEqualTypeOf<{
      appid: number;
      score?: number;
      reason?: string;
      provenance?: string;
      confidence?: "observed" | "estimated";
    }>();
    expectTypeOf<RecommendationProviderDescriptor["resolve"]>().toEqualTypeOf<
      (
        limit: number,
        signal?: AbortSignal,
      ) => Promise<ReadonlyArray<RecommendationEntry>> | ReadonlyArray<RecommendationEntry>
    >();
    expectTypeOf<Api["registerContextProvider"]>().toEqualTypeOf<
      (d: ContextProviderDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["registerWidgetProvider"]>().toEqualTypeOf<
      (d: WidgetProviderDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["registerShelfRenderer"]>().toEqualTypeOf<
      (d: ShelfRendererDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["registerStatisticsProvider"]>().toEqualTypeOf<
      (d: StatisticsProviderDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["registerRecommendationProvider"]>().toEqualTypeOf<
      (d: RecommendationProviderDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["getRegisteredContextProviders"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<ContextProviderDescriptor>>
    >();
    expectTypeOf<Api["getRegisteredWidgetProviders"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<WidgetProviderDescriptor>>
    >();
    expectTypeOf<Api["getRegisteredShelfRenderers"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<ShelfRendererDescriptor>>
    >();
    expectTypeOf<Api["getRegisteredStatisticsProviders"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<StatisticsProviderDescriptor>>
    >();
    expectTypeOf<Api["getRegisteredRecommendationProviders"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<RecommendationProviderDescriptor>>
    >();
    // @ts-expect-error game data comes from data providers
    expectTypeOf<import("./types").MetadataProviderDescriptor>();
  });

  it("declares the history provider and a metric of each kind", () => {
    expectTypeOf<HistoryProviderDescriptor["id"]>().toBeString();
    expectTypeOf<HistoryProviderDescriptor["displayName"]>().toBeString();
    expectTypeOf<HistoryProviderDescriptor["version"]>().toEqualTypeOf<
      string | number | undefined
    >();
    expectTypeOf<HistoryProviderDescriptor["metrics"]>().toEqualTypeOf<
      ReadonlyArray<HistoryMetric>
    >();
    expectTypeOf<HistoryProviderDescriptor["resolve"]>().toEqualTypeOf<
      (query: PeriodQuery, signal: AbortSignal) => Promise<ReadonlyArray<HistoryResult>>
    >();
    expectTypeOf<NonNullable<HistoryProviderDescriptor["subscribe"]>>().toEqualTypeOf<
      (onChange: (change: HistoryChange) => void) => Unsubscribe
    >();
    expectTypeOf<HistoryChange>().toEqualTypeOf<{ metrics?: ReadonlyArray<string> }>();
    expectTypeOf<{
      id: "p";
      displayName: "P";
      metrics: [];
      resolve: () => Promise<[]>;
    }>().toExtend<HistoryProviderDescriptor>();

    type Named = { id: string; displayName: string; schemaVersion: 1; scopes: ["signed-in"] };
    for (const kind of ["count", "ratio", "rank", "series", "distribution"] as const) {
      expectTypeOf<Named & { kind: typeof kind; unit: "games" }>().toExtend<HistoryMetric>();
    }
    expectTypeOf<Named & { kind: "duration"; unit: "minutes" }>().toExtend<HistoryMetric>();
    expectTypeOf<
      Named & { kind: "count"; unit: "sessions"; semantic: "play.sessions" }
    >().toExtend<HistoryMetric>();
    expectTypeOf<
      Omit<Named, "scopes"> & { kind: "count"; unit: "x"; scopes: ["signed-in", "device"] }
    >().toExtend<HistoryMetric>();
    expectTypeOf<
      Named & { kind: "count"; unit: "meetings"; semantic: "club.meetings" }
    >().toExtend<HistoryMetric>();
    expectTypeOf<HistoryMetric["semantic"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<HistoryMetric["scopes"]>().toEqualTypeOf<ReadonlyArray<AccountScope>>();

    expectTypeOf<Named & { kind: "duration" }>().not.toExtend<HistoryMetric>();
    expectTypeOf<Named & { kind: "duration"; unit: "days" }>().not.toExtend<HistoryMetric>();
    expectTypeOf<Named & { kind: "count" }>().not.toExtend<HistoryMetric>();
    expectTypeOf<Named & { kind: "average"; unit: "x" }>().not.toExtend<HistoryMetric>();
    expectTypeOf<
      Omit<Named, "schemaVersion"> & { kind: "count"; unit: "x" }
    >().not.toExtend<HistoryMetric>();
  });

  it("declares the period query and a result typed by the metric's kind", () => {
    expectTypeOf<AccountScope>().toEqualTypeOf<"signed-in" | "device">();
    expectTypeOf<PeriodQuery>().toEqualTypeOf<{
      from: number;
      to: number;
      timeZone: string;
      metrics: ReadonlyArray<string>;
      scope: AccountScope;
    }>();
    for (const scope of ["signed-in", "device"] as const) {
      expectTypeOf<{
        from: 1767225600000;
        to: 1798761600000;
        timeZone: "America/Sao_Paulo";
        metrics: ["p.sessions"];
        scope: typeof scope;
      }>().toExtend<PeriodQuery>();
    }
    expectTypeOf<{
      from: 0;
      to: 1;
      timeZone: "UTC";
      metrics: [];
      scope: "everyone";
    }>().not.toExtend<PeriodQuery>();

    type Base = {
      id: string;
      covered: HistorySpan[];
      revision: "r1";
      observedAt: number;
      provenance: "P";
    };
    type Known<V> = Base & { status: "known"; value: V };
    expectTypeOf<Known<0>>().toExtend<HistoryResult<"count">>();
    expectTypeOf<Known<90>>().toExtend<HistoryResult<"duration">>();
    expectTypeOf<Known<0.5>>().toExtend<HistoryResult<"ratio">>();
    expectTypeOf<Known<[{ entity: "620"; value: 12; position: 1 }]>>().toExtend<
      HistoryResult<"rank">
    >();
    expectTypeOf<Known<[{ from: 0; to: 1; value: 3 }]>>().toExtend<HistoryResult<"series">>();
    expectTypeOf<Known<[{ label: "Morning"; value: 3 }]>>().toExtend<
      HistoryResult<"distribution">
    >();
    expectTypeOf<Base & { status: "partial"; value: 4; confidence: "estimated" }>().toExtend<
      HistoryResult<"count">
    >();
    for (const status of ["unknown", "unavailable", "error"] as const) {
      expectTypeOf<Base & { status: typeof status }>().toExtend<HistoryResult>();
    }
    expectTypeOf<HistoryResult["confidence"]>().toEqualTypeOf<
      "observed" | "estimated" | undefined
    >();

    expectTypeOf<Base & { status: "unknown"; value: 0 }>().not.toExtend<HistoryResult>();
    expectTypeOf<Base & { status: "known" }>().not.toExtend<HistoryResult>();
    expectTypeOf<Known<[{ entity: "620"; value: 12 }]>>().not.toExtend<HistoryResult<"rank">>();
    expectTypeOf<Known<[]>>().not.toExtend<HistoryResult<"count">>();
  });

  it("offers the history members", () => {
    expectTypeOf<Api["registerHistoryProvider"]>().toEqualTypeOf<
      (d: HistoryProviderDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["getRegisteredHistoryProviders"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<HistoryProviderDescriptor>>
    >();
  });

  it("gives Deck Shelves' own history no shape of its own", () => {
    // @ts-expect-error Deck Shelves registers a history provider like a plugin's
    expectTypeOf<import("./types").DeckShelvesHistoryProvider>();
    expectTypeOf<Api["registerHistoryProvider"]>()
      .parameter(0)
      .toEqualTypeOf<HistoryProviderDescriptor>();
  });

  it("lists the official semantics as read-only ids", () => {
    expectTypeOf<OfficialSemantic>().toExtend<string>();
    expectTypeOf<"play.topGames">().toExtend<OfficialSemantic>();
    expectTypeOf<"play.longestSession">().toExtend<OfficialSemantic>();
    expectTypeOf<"play.finished">().not.toExtend<OfficialSemantic>();
    expectTypeOf<typeof OFFICIAL_SEMANTICS>().toExtend<ReadonlyArray<OfficialSemantic>>();
    expectTypeOf<typeof OFFICIAL_SEMANTICS>().not.toExtend<OfficialSemantic[]>();
  });

  it("offers the translations member", () => {
    expectTypeOf<Api["registerTranslations"]>().toEqualTypeOf<
      (locale: string, dict: Record<string, string>) => Unsubscribe
    >();
  });

  it("composes the contract from eighteen member groups, major 5", () => {
    expectTypeOf<Api["version"]>().toEqualTypeOf<5>();
    expectTypeOf<Api>().toExtend<ShelvesApi>();
    expectTypeOf<Api>().toExtend<FiltersApi>();
    expectTypeOf<Api>().toExtend<SortingApi>();
    expectTypeOf<Api>().toExtend<ImportExportApi>();
    expectTypeOf<Api>().toExtend<CatalogsApi>();
    expectTypeOf<Api>().toExtend<FocusApi>();
    expectTypeOf<Api>().toExtend<AssetsApi>();
    expectTypeOf<Api>().toExtend<ProfilesApi>();
    expectTypeOf<Api>().toExtend<IntegrationsApi>();
    expectTypeOf<Api>().toExtend<SettingsApi>();
    expectTypeOf<Api>().toExtend<SearchApi>();
    expectTypeOf<Api>().toExtend<SideMenuApi>();
    expectTypeOf<Api>().toExtend<ProvidersApi>();
    expectTypeOf<Api>().toExtend<I18nApi>();
    expectTypeOf<Api>().toExtend<DataApi>();
    expectTypeOf<Api>().toExtend<HistoryApi>();
    expectTypeOf<Api>().toExtend<CapabilitiesApi>();
    expectTypeOf<Api>().toExtend<ExplanationsApi>();
    // @ts-expect-error the groups stay internal
    expectTypeOf<import("./types").ShelvesApi>();
  });

  it("declares the integration with its range and the global with its version text", () => {
    expectTypeOf<DeckShelvesIntegration["name"]>().toBeString();
    expectTypeOf<DeckShelvesIntegration["displayName"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<DeckShelvesIntegration["version"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<DeckShelvesIntegration["apiRange"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<DeckShelvesIntegration["onMount"]>().toEqualTypeOf<
      (api: DeckShelvesPublicAPI) => void | Promise<void>
    >();
    expectTypeOf<DeckShelvesIntegration["onUnmount"]>().toEqualTypeOf<
      (() => void | Promise<void>) | undefined
    >();
    expectTypeOf<DeckShelvesGlobal["version"]>().toBeNumber();
    expectTypeOf<DeckShelvesGlobal["contractVersion"]>().toBeString();
    expectTypeOf<DeckShelvesGlobal["api"]>().toEqualTypeOf<DeckShelvesPublicAPI>();
    expectTypeOf<DeckShelvesGlobal["register"]>().toEqualTypeOf<
      (integration: DeckShelvesIntegration) => Unsubscribe
    >();
  });

  it("keeps rendered content, icons and editor output opaque", () => {
    expectTypeOf<SideMenuEntry["icon"]>().toBeUnknown();
    expectTypeOf<ExternalImportTypeDescriptor["icon"]>().toBeUnknown();
    expectTypeOf<ExportHandlerDescriptor["icon"]>().toBeUnknown();
    expectTypeOf<WidgetProviderDescriptor["render"]>().returns.toBeUnknown();
    expectTypeOf<NonNullable<WidgetProviderDescriptor["skeleton"]>>().returns.toBeUnknown();
    expectTypeOf<ShelfRendererDescriptor["layout"]>().returns.toBeUnknown();
    expectTypeOf<NonNullable<FieldDescriptor["renderEditor"]>>().returns.toBeUnknown();
    expectTypeOf<ContextProviderDescriptor["snapshot"]>().returns.toBeUnknown();
    expectTypeOf<DataQuery["account"]>().toBeUnknown();
    expectTypeOf<DataProviderDescriptor["resolve"]>().parameter(1).toEqualTypeOf<AbortSignal>();
  });

  it("declares the client's error report and options on all three calls", () => {
    expectTypeOf<DeckShelvesClientError>().toEqualTypeOf<{
      readonly code: "register-failed" | "unregister-failed" | "callback-failed";
      readonly message: string;
    }>();
    expectTypeOf<DeckShelvesClientOptions>().toEqualTypeOf<{
      onError?: (error: DeckShelvesClientError) => void;
    }>();
    expectTypeOf<typeof register>().toEqualTypeOf<
      (integration: DeckShelvesIntegration, options?: DeckShelvesClientOptions) => Unsubscribe
    >();
    expectTypeOf<typeof onReady>().toEqualTypeOf<
      (cb: (api: DeckShelvesPublicAPI) => void, options?: DeckShelvesClientOptions) => Unsubscribe
    >();
    expectTypeOf<typeof onTeardown>().toEqualTypeOf<
      (cb: () => void, options?: DeckShelvesClientOptions) => Unsubscribe
    >();
  });

  it("types descriptor versions as text or a number and smart parameters as numbers", () => {
    type Version = string | number | undefined;
    expectTypeOf<ExternalShelfSourceDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<SmartShelfSourceDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<ContextAwareShelfSourceDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<ExternalSavedFilterDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<OrderProviderDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<DataProviderDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<ExternalImportTypeDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<ExportHandlerDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<ImportHandlerDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<SearchProviderDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<SideMenuProviderDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<ContextProviderDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<WidgetProviderDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<ShelfRendererDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<StatisticsProviderDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<RecommendationProviderDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<DeckShelvesIntegration["version"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<Extract<PublicShelfSource, { type: "smart" }>["smartParams"]>().toEqualTypeOf<
      Record<string, number> | undefined
    >();
    expectTypeOf<PublicSmartShelf["smartParams"]>().toEqualTypeOf<
      Record<string, number> | undefined
    >();
    expectTypeOf<PublicSavedSmartFilter["smartParams"]>().toEqualTypeOf<
      Record<string, number> | undefined
    >();
  });

  it("gives both kinds of shelf an optional sort and reverse in the same form", () => {
    for (const shelf of [{} as PublicShelf, {} as PublicSmartShelf]) {
      expectTypeOf(shelf.sort).toEqualTypeOf<string | string[] | undefined>();
      expectTypeOf(shelf.sortReverse).toEqualTypeOf<boolean | boolean[] | undefined>();
    }
  });

  it("takes and gives, member by member, what contract 5.0 declared", () => {
    expectTypeOf<Api>().toExtend<Api50>();
    expectTypeOf<Taken<Api50>>().toExtend<Pick<Taken<Api>, keyof Api50>>();
    expectTypeOf<Pick<Given<Api>, keyof Api50>>().toExtend<Gave<Api50>>();
    expectTypeOf<DeckShelvesGlobal>().toExtend<Contract50.DeckShelvesGlobal>();
  });

  it("registers an integration typed for 5.0 through the same five functions", () => {
    expectTypeOf<Contract50.DeckShelvesIntegration>().toExtend<DeckShelvesIntegration>();
    expectTypeOf<typeof import("./index")>().toExtend<typeof Contract50>();
  });
});
