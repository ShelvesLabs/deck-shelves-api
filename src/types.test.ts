import { describe, expectTypeOf, it } from "vitest";
import type { AssetsApi } from "./assets";
import type { CatalogsApi } from "./catalogs";
import type { FiltersApi } from "./filters";
import type { FocusApi } from "./focus";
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
import type { onReady, onTeardown, register } from "./index";
import type {
  AssetType,
  ContextAwareShelfSourceDescriptor,
  ContextProviderDescriptor,
  DeckShelvesClientError,
  DeckShelvesClientOptions,
  DeckShelvesGlobal,
  DeckShelvesIntegration,
  DeckShelvesPublicAPI,
  EnvironmentInfo,
  ExportHandlerDescriptor,
  ExternalFilterTypeDescriptor,
  ExternalImportTypeDescriptor,
  ExternalSavedFilterDescriptor,
  ExternalShelfSourceDescriptor,
  ExternalSortOptionDescriptor,
  FocusedCardInfo,
  ImportHandlerDescriptor,
  ImportTarget,
  IntegrationInfo,
  MetadataProviderDescriptor,
  ParsedImport,
  PublicAppMeta,
  PublicCondition,
  PublicConditionGroup,
  PublicFilterCondition,
  PublicKeyboardShortcut,
  PublicProfile,
  PublicSavedFilter,
  PublicSavedSmartFilter,
  PublicSettingsSnapshot,
  PublicShelf,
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
type Ids = Promise<number[]> | number[];

describe("Deck Shelves public API", () => {
  it("declares the unsubscribe and the app metadata with both naming styles", () => {
    expectTypeOf<Unsubscribe>().toEqualTypeOf<() => void>();
    expectTypeOf<PublicAppMeta["appid"]>().toBeNumber();
    expectTypeOf<PublicAppMeta["name"]>().toBeString();
    expectTypeOf<{ appid: number; name: string }>().toExtend<PublicAppMeta>();
    expectTypeOf<PublicAppMeta["isSteam"]>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<PublicAppMeta["playtimeMinutes"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<PublicAppMeta["heroUrl"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<PublicAppMeta["is_non_steam"]>().toEqualTypeOf<boolean | undefined>();
    expectTypeOf<PublicAppMeta["playtime_forever"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<PublicAppMeta["is_hidden"]>().toEqualTypeOf<boolean | undefined>();
  });

  it("declares the shelves, the eight source kinds and three descriptors", () => {
    expectTypeOf<PublicShelf>().toEqualTypeOf<{
      id: string;
      title: string;
      enabled: boolean;
      hidden: boolean;
      source: PublicShelfSource;
      limit?: number;
      sort?: string | string[];
    }>();
    expectTypeOf<PublicShelfSource["type"]>().toEqualTypeOf<
      "collection" | "tab" | "filter" | "external" | "smart" | "wishlist" | "store" | "composite"
    >();
    expectTypeOf<PublicSmartShelf["mode"]>().toBeString();
    expectTypeOf<PublicSmartShelf["smartParams"]>().toEqualTypeOf<
      Record<string, number> | undefined
    >();
    expectTypeOf<ExternalShelfSourceDescriptor["resolve"]>().toEqualTypeOf<
      (limit: number) => Ids
    >();
    expectTypeOf<SmartShelfSourceDescriptor["resolve"]>().toEqualTypeOf<
      (limit: number, params?: Readonly<Record<string, number>>) => number[] | Promise<number[]>
    >();
    expectTypeOf<SmartShelfSourceDescriptor["defaultParams"]>().toEqualTypeOf<
      Readonly<Record<string, number>> | undefined
    >();
    expectTypeOf<ContextAwareShelfSourceDescriptor["context"]>().toEqualTypeOf<
      { requiresFocusedApp?: boolean } | undefined
    >();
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
      ReadonlyArray<ExternalShelfSourceDescriptor>
    >();
    expectTypeOf<Api["getRegisteredSmartSources"]>().returns.toEqualTypeOf<
      ReadonlyArray<SmartShelfSourceDescriptor>
    >();
    expectTypeOf<Api["getRegisteredContextAwareShelfSources"]>().returns.toEqualTypeOf<
      ReadonlyArray<ContextAwareShelfSourceDescriptor>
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

  it("declares the filter shapes and offers the filters members", () => {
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
    expectTypeOf<PublicCondition>().toEqualTypeOf<PublicFilterCondition | PublicConditionGroup>();
    expectTypeOf<PublicSavedFilter["condition"]>().toEqualTypeOf<PublicCondition | undefined>();
    expectTypeOf<PublicSavedSmartFilter["condition"]>().toEqualTypeOf<
      PublicCondition | undefined
    >();
    expectTypeOf<PublicSavedSmartFilter["smartParams"]>().toEqualTypeOf<
      Record<string, number> | undefined
    >();
    expectTypeOf<PublicSavedSmartFilter["visibleDaysOfWeek"]>().toEqualTypeOf<
      ReadonlyArray<number> | undefined
    >();
    expectTypeOf<ExternalFilterTypeDescriptor["evaluate"]>().toEqualTypeOf<
      (app: PublicAppMeta, options?: Record<string, unknown>) => boolean
    >();
    expectTypeOf<ExternalFilterTypeDescriptor["defaultOptions"]>().toEqualTypeOf<
      Readonly<Record<string, unknown>> | undefined
    >();
    expectTypeOf<ExternalSavedFilterDescriptor["condition"]>().toEqualTypeOf<
      PublicCondition | undefined
    >();
    expectTypeOf<Api["registerFilterType"]>().toEqualTypeOf<
      (d: ExternalFilterTypeDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["registerSavedFilter"]>().toEqualTypeOf<
      (d: ExternalSavedFilterDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["getRegisteredFilterTypes"]>().returns.toEqualTypeOf<
      ReadonlyArray<ExternalFilterTypeDescriptor>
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
  });

  it("declares the sort option descriptor and offers the sorting members", () => {
    expectTypeOf<ExternalSortOptionDescriptor["sort"]>().toEqualTypeOf<
      (ids: number[] | ReadonlyArray<number>, apps: ReadonlyArray<PublicAppMeta>) => number[]
    >();
    expectTypeOf<Api["registerSortOption"]>().toEqualTypeOf<
      (d: ExternalSortOptionDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["getRegisteredSortOptions"]>().returns.toEqualTypeOf<
      ReadonlyArray<ExternalSortOptionDescriptor>
    >();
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
      ReadonlyArray<ExternalImportTypeDescriptor>
    >();
    expectTypeOf<Api["getRegisteredImportTypesForTarget"]>().toEqualTypeOf<
      (target: ImportTarget) => ReadonlyArray<ExternalImportTypeDescriptor>
    >();
    expectTypeOf<Api["getRegisteredExportHandlers"]>().returns.toEqualTypeOf<
      ReadonlyArray<ExportHandlerDescriptor>
    >();
    expectTypeOf<Api["getRegisteredImportHandlers"]>().returns.toEqualTypeOf<
      ReadonlyArray<ImportHandlerDescriptor>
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
    }>();
    expectTypeOf<Api["getIntegrations"]>().returns.toEqualTypeOf<ReadonlyArray<IntegrationInfo>>();
    expectTypeOf<Api["subscribeIntegrations"]>().toEqualTypeOf<
      (cb: (integrations: ReadonlyArray<IntegrationInfo>) => void) => Unsubscribe
    >();
  });

  it("declares the settings snapshot, the environment and their members", () => {
    expectTypeOf<PublicSettingsSnapshot["enabled"]>().toBeBoolean();
    expectTypeOf<PublicSettingsSnapshot["hideRecents"]>().toBeBoolean();
    expectTypeOf<PublicSettingsSnapshot["smartShelvesEnabled"]>().toBeBoolean();
    expectTypeOf<PublicSettingsSnapshot["updateNotifyEnabled"]>().toBeBoolean();
    expectTypeOf<PublicSettingsSnapshot["integrationsEnabled"]>().toEqualTypeOf<
      Readonly<Record<string, boolean>>
    >();
    expectTypeOf<PublicSettingsSnapshot["featureToggles"]>().toEqualTypeOf<
      Readonly<Record<string, boolean>>
    >();
    expectTypeOf<PublicSettingsSnapshot["activeProfileName"]>().toEqualTypeOf<string | null>();
    expectTypeOf<EnvironmentInfo>().toEqualTypeOf<{
      pluginVersion: string;
      apiVersion: number;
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
      ReadonlyArray<SearchProviderDescriptor>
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
      ReadonlyArray<SideMenuProviderDescriptor>
    >();
  });

  it("declares the six provider descriptors and their members", () => {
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
    expectTypeOf<MetadataProviderDescriptor["fields"]>().toEqualTypeOf<ReadonlyArray<string>>();
    expectTypeOf<MetadataProviderDescriptor["resolve"]>().returns.toEqualTypeOf<
      Promise<Record<number, Record<string, unknown>>>
    >();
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
    expectTypeOf<Api["registerMetadataProvider"]>().toEqualTypeOf<
      (d: MetadataProviderDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["registerStatisticsProvider"]>().toEqualTypeOf<
      (d: StatisticsProviderDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["registerRecommendationProvider"]>().toEqualTypeOf<
      (d: RecommendationProviderDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["getRegisteredContextProviders"]>().returns.toEqualTypeOf<
      ReadonlyArray<ContextProviderDescriptor>
    >();
    expectTypeOf<Api["getRegisteredWidgetProviders"]>().returns.toEqualTypeOf<
      ReadonlyArray<WidgetProviderDescriptor>
    >();
    expectTypeOf<Api["getRegisteredShelfRenderers"]>().returns.toEqualTypeOf<
      ReadonlyArray<ShelfRendererDescriptor>
    >();
    expectTypeOf<Api["getRegisteredMetadataProviders"]>().returns.toEqualTypeOf<
      ReadonlyArray<MetadataProviderDescriptor>
    >();
    expectTypeOf<Api["getRegisteredStatisticsProviders"]>().returns.toEqualTypeOf<
      ReadonlyArray<StatisticsProviderDescriptor>
    >();
    expectTypeOf<Api["getRegisteredRecommendationProviders"]>().returns.toEqualTypeOf<
      ReadonlyArray<RecommendationProviderDescriptor>
    >();
  });

  it("offers the translations member", () => {
    expectTypeOf<Api["registerTranslations"]>().toEqualTypeOf<
      (locale: string, dict: Record<string, string>) => void
    >();
  });

  it("composes the contract from fourteen member groups, version 5", () => {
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
  });

  it("declares the integration and the runtime global", () => {
    expectTypeOf<DeckShelvesIntegration["name"]>().toBeString();
    expectTypeOf<DeckShelvesIntegration["version"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<DeckShelvesIntegration["onMount"]>().toEqualTypeOf<
      (api: DeckShelvesPublicAPI) => void | Promise<void>
    >();
    expectTypeOf<DeckShelvesIntegration["onUnmount"]>().toEqualTypeOf<
      (() => void | Promise<void>) | undefined
    >();
    expectTypeOf<DeckShelvesGlobal["version"]>().toBeNumber();
    expectTypeOf<DeckShelvesGlobal["api"]>().toEqualTypeOf<DeckShelvesPublicAPI>();
    expectTypeOf<DeckShelvesGlobal["register"]>().toEqualTypeOf<
      (integration: DeckShelvesIntegration) => Unsubscribe
    >();
  });

  it("keeps rendered content, icons and editor output opaque", () => {
    expectTypeOf<SideMenuEntry["icon"]>().toBeUnknown();
    expectTypeOf<ExternalImportTypeDescriptor["icon"]>().toBeUnknown();
    expectTypeOf<WidgetProviderDescriptor["render"]>().returns.toBeUnknown();
    expectTypeOf<NonNullable<WidgetProviderDescriptor["skeleton"]>>().returns.toBeUnknown();
    expectTypeOf<ShelfRendererDescriptor["layout"]>().returns.toBeUnknown();
    expectTypeOf<NonNullable<ExternalFilterTypeDescriptor["renderEditor"]>>().returns.toBeUnknown();
    expectTypeOf<ContextProviderDescriptor["snapshot"]>().returns.toBeUnknown();
    expectTypeOf<MetadataProviderDescriptor["resolve"]>()
      .parameter(1)
      .toEqualTypeOf<AbortSignal | undefined>();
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
    expectTypeOf<ExternalFilterTypeDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<ExternalSavedFilterDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<ExternalSortOptionDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<ExternalImportTypeDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<ExportHandlerDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<ImportHandlerDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<SearchProviderDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<SideMenuProviderDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<MetadataProviderDescriptor["version"]>().toEqualTypeOf<Version>();
    expectTypeOf<DeckShelvesIntegration["version"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<Extract<PublicShelfSource, { type: "smart" }>["smartParams"]>().toEqualTypeOf<
      Record<string, number> | undefined
    >();
    expectTypeOf<PublicSavedSmartFilter["smartParams"]>().toEqualTypeOf<
      Record<string, number> | undefined
    >();
  });
});
