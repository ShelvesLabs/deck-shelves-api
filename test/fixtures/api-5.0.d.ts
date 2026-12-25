type Unsubscribe = () => void;
type AssetType = "hero" | "heroBlur" | "portrait" | "landscape" | "logo" | "icon" | "storeBackground";
interface AssetsApi {
  getAssetUrls(appid: number, type: AssetType): string[];
}
type PublicCondition = PublicFilterCondition | PublicFieldCondition | PublicConditionGroup;
interface PublicFilterCondition {
  filter: string;
  options?: Readonly<Record<string, unknown>>;
  negate?: boolean;
}
interface PublicConditionGroup {
  match: "all" | "any";
  conditions: ReadonlyArray<PublicCondition>;
  negate?: boolean;
}
type Comparisons = {
  lessThan: number;
  lessThanOrEqual: number;
  greaterThan: number;
  greaterThanOrEqual: number;
};
type NumberOperators = Comparisons & {
  equals: number;
  between: readonly [low: number, high: number];
  isAnyOf: ReadonlyArray<number>;
};
type DayOperators = {
  before: string;
  after: string;
  between: readonly [first: string, last: string];
  withinLastDays: number;
};
interface FieldOperators {
  boolean: {
    equals: boolean;
  };
  number: NumberOperators;
  percentage: NumberOperators;
  duration: NumberOperators;
  enum: {
    isAnyOf: ReadonlyArray<string>;
  };
  string: {
    contains: string;
    startsWith: string;
    matches: string;
    isAnyOf: ReadonlyArray<string>;
  };
  date: DayOperators;
  datetime: DayOperators & Comparisons;
  set: {
    has: string;
    hasAnyOf: ReadonlyArray<string>;
    hasAllOf: ReadonlyArray<string>;
    isEmpty: undefined;
  };
}
type FieldType = keyof FieldOperators;
type OperatorsOf<T extends FieldType> = FieldOperators[T] & {
  isKnown: undefined;
  isUnknown: undefined;
};
type FieldOperator = { [T in FieldType]: keyof OperatorsOf<T>; }[FieldType];
type PublicFieldCondition<T extends FieldType = FieldType> = { [U in T]: { [O in keyof OperatorsOf<U>]: {
  field: string;
  operator: O;
  value?: OperatorsOf<U>[O];
  negate?: boolean;
  matchCase?: boolean;
}; }[keyof OperatorsOf<U>]; }[T];
interface PublicSavedFilter {
  id: string;
  name: string;
  description?: string;
  condition?: PublicCondition;
}
interface PublicSavedSmartFilter {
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
}
interface ExternalSavedFilterDescriptor {
  id: string;
  name: string;
  description?: string;
  version?: string | number;
  condition?: PublicCondition;
}
interface FiltersApi {
  registerSavedFilter(d: ExternalSavedFilterDescriptor): Unsubscribe;
  getSavedFilters(): ReadonlyArray<PublicSavedFilter>;
  getSavedSmartFilters(): ReadonlyArray<PublicSavedSmartFilter>;
  subscribeSavedFilters(cb: (filters: ReadonlyArray<PublicSavedFilter>) => void): Unsubscribe;
}
interface PublicShelf {
  id: string;
  title: string;
  enabled: boolean;
  hidden: boolean;
  source: PublicShelfSource;
  limit?: number;
  sort?: string | string[];
  sortReverse?: boolean | boolean[];
}
type CompositeEntry = PublicShelfSource & {
  sort?: string | string[];
  sortReverse?: boolean | boolean[];
  limit?: number;
  manualOrder?: number[];
};
type PublicShelfSource = {
  type: "collection";
  collectionId: string;
} | {
  type: "tab";
  tab: string;
} | {
  type: "filter";
  filter?: {
    sort?: string;
    condition?: PublicCondition;
  };
} | {
  type: "external";
  sourceId: string;
} | {
  type: "smart";
  mode: string;
  smartParams?: Record<string, number>;
} | {
  type: "wishlist";
} | {
  type: "store";
} | {
  type: "composite";
  combine: "union" | "intersection";
  sources: CompositeEntry[];
  postFilter?: PublicCondition;
};
interface PublicSmartShelf {
  id: string;
  title: string;
  mode: string;
  enabled: boolean;
  hidden: boolean;
  limit?: number;
  sort?: string | string[];
  sortReverse?: boolean | boolean[];
  smartParams?: Record<string, number>;
}
interface ExternalShelfSourceDescriptor {
  id: string;
  label?: string;
  displayName?: string;
  version?: string | number;
  resolve(limit: number): Promise<number[]> | number[];
}
interface SmartShelfSourceDescriptor {
  id: string;
  label?: string;
  displayName?: string;
  version?: string | number;
  category?: string;
  paramMeta?: Readonly<Record<string, {
    label: string;
    min: number;
    max: number;
    step: number;
    unit?: string;
  }>>;
  resolve(limit: number, params?: Readonly<Record<string, number>>, context?: ShelfResolveContext): number[] | Promise<number[]>;
  defaultParams?: Readonly<Record<string, number>>;
  defaultWindows?: ReadonlyArray<{
    start: number;
    end: number;
    days?: ReadonlyArray<number>;
  }>;
}
interface ShelfResolveContext {
  focusedAppid: number | null;
  shelfId: string | null;
}
interface ContextAwareShelfSourceDescriptor extends ExternalShelfSourceDescriptor {
  context?: {
    requiresFocusedApp?: boolean;
  };
  resolve(limit: number, params?: Record<string, unknown>, context?: ShelfResolveContext, signal?: AbortSignal): Promise<number[]> | number[];
}
interface ShelvesApi {
  registerShelfSource(d: ExternalShelfSourceDescriptor): Unsubscribe;
  registerSmartShelfSource(d: SmartShelfSourceDescriptor): Unsubscribe;
  registerContextAwareShelfSource(d: ContextAwareShelfSourceDescriptor): Unsubscribe;
  getRegisteredContextAwareShelfSources(): ReadonlyArray<ContextAwareShelfSourceDescriptor>;
  getRegisteredSources(): ReadonlyArray<ExternalShelfSourceDescriptor>;
  getRegisteredSmartSources(): ReadonlyArray<SmartShelfSourceDescriptor>;
  getShelves(): ReadonlyArray<PublicShelf>;
  getSmartShelves(): ReadonlyArray<PublicSmartShelf>;
  subscribeShelves(cb: (shelves: ReadonlyArray<PublicShelf>) => void): Unsubscribe;
  subscribeSmartShelves(cb: (shelves: ReadonlyArray<PublicSmartShelf>) => void): Unsubscribe;
  refreshShelf(shelfId: string): void;
}
interface PublicTriggerKind {
  kind: string;
  category: string;
  categoryTitleKey: string;
  defaults?: Readonly<Record<string, unknown>>;
  invertible: boolean;
}
interface PublicShelfTemplate {
  id: string;
  titleKey: string;
  category: string;
  requiresOnline: boolean;
  defaultSort?: string;
  source: PublicShelfSource;
}
interface PublicShortcut {
  action: string;
  defaultCombo: string | null;
  combo: string | null;
}
interface PublicKeyboardShortcut {
  action: string;
  combo: string | null;
}
interface CatalogsApi {
  listTriggerCatalog(): ReadonlyArray<PublicTriggerKind>;
  listShelfTemplates(): ReadonlyArray<PublicShelfTemplate>;
  listShortcuts(): ReadonlyArray<PublicShortcut>;
  listKeyboardShortcuts(): ReadonlyArray<PublicKeyboardShortcut>;
}
type FieldScope = "game" | "device";
type FieldValueType = {
  type: "boolean";
} | {
  type: "number";
  unit?: string;
} | {
  type: "percentage";
} | {
  type: "enum";
  values: ReadonlyArray<string>;
} | {
  type: "string";
} | {
  type: "duration";
  unit: "seconds" | "minutes" | "hours";
} | {
  type: "date";
} | {
  type: "datetime";
} | {
  type: "set";
  values?: ReadonlyArray<string>;
};
type FieldDescriptor = FieldValueType & {
  id: string;
  scope: FieldScope;
  displayName: string;
  uses: ReadonlyArray<"filter" | "sort" | "widget">;
  maxAge?: number;
  dependsOnAccount: boolean;
  renderEditor?(props: {
    condition: PublicFieldCondition;
    onChange: (next: PublicFieldCondition) => void;
  }): unknown;
};
interface DataQuery {
  scope: FieldScope;
  entities: ReadonlyArray<string>;
  fields: ReadonlyArray<string>;
  account: unknown;
  revision: number;
}
type DataCell = {
  known: true;
  value: boolean | number | string | ReadonlyArray<string>;
} | {
  known: false;
  value?: undefined;
};
interface DataEnvelope {
  cells: Readonly<Record<string, Readonly<Record<string, DataCell>>>>;
  complete: boolean;
  offline?: boolean;
}
interface DataChange {
  entities?: ReadonlyArray<string>;
  fields?: ReadonlyArray<string>;
}
type Constant = boolean | number | string | ReadonlyArray<string> | ReadonlyArray<number>;
interface AliasOption {
  option: string;
  default?: Constant;
  map?: Readonly<Record<string, Constant>>;
  times?: number;
  trim?: boolean;
  strictNumbers?: boolean;
  dropUnmapped?: boolean;
}
interface AliasMember {
  member: string;
}
type AliasValue = Constant | AliasOption | AliasMember | ReadonlyArray<Constant | AliasOption | AliasMember> | {
  secondsAgo: number | AliasOption;
};
interface AliasFieldCondition {
  field: string;
  operator: FieldOperator;
  value?: AliasValue;
  negate?: boolean;
  matchCase?: boolean;
  matchMarks?: boolean;
  unknownAs?: Constant;
  ifUnknown?: boolean;
}
interface AliasClockCondition {
  clock: "hour" | "weekday" | "month" | "day";
  operator: "within" | "isAnyOf";
  value?: AliasValue;
  negate?: boolean;
}
interface AliasJoin {
  conditions: ReadonlyArray<AliasCondition> | {
    option: string;
  } | {
    option: string;
    each: AliasFieldCondition | AliasClockCondition;
  };
  negate?: boolean;
}
type AliasGroup = (AliasJoin & {
  match: "all" | "any";
}) | (AliasJoin & {
  match: "weighted";
  weights?: ReadonlyArray<number> | {
    option: string;
  };
  threshold?: AliasValue;
}) | (AliasJoin & {
  match: "count";
  atLeast?: AliasValue;
  atMost?: AliasValue;
});
interface AliasChoice {
  option: string;
  cases?: Readonly<Record<string, AliasCondition>>;
  ifMissing?: AliasCondition;
  ifEmpty?: AliasCondition;
  otherwise?: AliasCondition;
}
type AliasCondition = AliasFieldCondition | AliasClockCondition | AliasGroup | AliasChoice;
interface FilterAlias {
  filterType: string;
  displayName?: string;
  condition: AliasCondition;
  joined?: boolean;
  ifUnreadable?: boolean;
}
type AliasSortPart = {
  field: string;
  descending?: boolean;
  unknownAs?: Constant;
} | {
  condition: AliasCondition;
  descending?: boolean;
};
interface SortAlias {
  sortKey: string;
  displayName?: string;
  parts: ReadonlyArray<AliasSortPart>;
  sourceTypes?: ReadonlyArray<PublicShelfSource["type"]>;
}
interface RuleAlias {
  ruleKind: string;
  condition: AliasCondition;
  evidence?: AliasCondition;
}
interface DataProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  fields: ReadonlyArray<FieldDescriptor>;
  resolve(query: DataQuery, signal: AbortSignal): Promise<DataEnvelope>;
  subscribe?(onChange: (change: DataChange) => void): Unsubscribe;
  aliases?: ReadonlyArray<FilterAlias | SortAlias | RuleAlias>;
}
interface DataApi {
  registerDataProvider(d: DataProviderDescriptor): Unsubscribe;
  getRegisteredDataProviders(): ReadonlyArray<DataProviderDescriptor>;
}
interface FocusedCardInfo {
  appid: number;
  shelfId: string | null;
}
interface FocusApi {
  getFocusedCard(): FocusedCardInfo | null;
  subscribeFocusedCard(cb: (info: FocusedCardInfo | null) => void): Unsubscribe;
}
type AccountScope = "signed-in" | "device";
interface HistorySpan {
  from: number;
  to: number;
}
interface RankEntry {
  entity: string;
  value: number;
  position: number;
}
interface SeriesPoint extends HistorySpan {
  value: number;
}
interface DistributionBucket {
  label: string;
  value: number;
}
interface ValueOfKind {
  count: number;
  duration: number;
  ratio: number;
  rank: ReadonlyArray<RankEntry>;
  series: ReadonlyArray<SeriesPoint>;
  distribution: ReadonlyArray<DistributionBucket>;
}
type HistoryMetricKind = keyof ValueOfKind;
type HistoryValue<K extends HistoryMetricKind = HistoryMetricKind> = ValueOfKind[K];
type KindOf = {
  kind: Exclude<HistoryMetricKind, "duration">;
  unit: string;
} | {
  kind: "duration";
  unit: "seconds" | "minutes" | "hours";
};
type HistoryMetric = KindOf & {
  id: string;
  displayName: string;
  schemaVersion: number;
  semantic?: string;
  scopes: ReadonlyArray<AccountScope>;
};
interface PeriodQuery extends HistorySpan {
  timeZone: string;
  metrics: ReadonlyArray<string>;
  scope: AccountScope;
}
type Answer<K extends HistoryMetricKind> = {
  status: "known" | "partial";
  value: HistoryValue<K>;
} | {
  status: "unknown" | "unavailable" | "error";
  value?: undefined;
};
type HistoryResult<K extends HistoryMetricKind = HistoryMetricKind> = Answer<K> & {
  id: string;
  covered: ReadonlyArray<HistorySpan>;
  revision: string;
  observedAt: number;
  provenance: string;
  confidence?: "observed" | "estimated";
};
interface HistoryChange {
  metrics?: ReadonlyArray<string>;
}
interface HistoryProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  metrics: ReadonlyArray<HistoryMetric>;
  resolve(query: PeriodQuery, signal: AbortSignal): Promise<ReadonlyArray<HistoryResult>>;
  subscribe?(onChange: (change: HistoryChange) => void): Unsubscribe;
}
interface HistoryApi {
  registerHistoryProvider(d: HistoryProviderDescriptor): Unsubscribe;
  getRegisteredHistoryProviders(): ReadonlyArray<HistoryProviderDescriptor>;
}
interface I18nApi {
  registerTranslations(locale: string, dict: Record<string, string>): void;
}
type ImportTarget = "shelves" | "smart_shelves";
interface ExternalImportTypeDescriptor {
  id: string;
  label?: string;
  displayName?: string;
  version?: string | number;
  target?: ImportTarget;
  fileExtension?: string;
  icon?: unknown;
  importer?(): Promise<unknown> | unknown;
  parse?(raw: string): Promise<unknown>;
  runImport?(): void | Promise<void>;
}
interface ExportHandlerDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  fileExtension?: string;
  icon?: unknown;
  export(snapshotJson: string): string | Promise<string>;
}
interface ImportHandlerDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  fileExtension?: string;
  icon?: unknown;
  import(raw: string): string | Promise<string>;
}
interface ParsedImport {
  shelves?: Array<{
    title: string;
    source: {
      type: "external";
      sourceId: string;
    };
    limit?: number;
  }>;
  smartShelves?: Array<{
    title: string;
    mode: string;
    limit?: number;
  }>;
}
interface ImportExportApi {
  registerImportType(d: ExternalImportTypeDescriptor): Unsubscribe;
  getRegisteredImportTypes(): ReadonlyArray<ExternalImportTypeDescriptor>;
  getRegisteredImportTypesForTarget(target: ImportTarget): ReadonlyArray<ExternalImportTypeDescriptor>;
  registerExportHandler(d: ExportHandlerDescriptor): Unsubscribe;
  registerImportHandler(d: ImportHandlerDescriptor): Unsubscribe;
  getRegisteredExportHandlers(): ReadonlyArray<ExportHandlerDescriptor>;
  getRegisteredImportHandlers(): ReadonlyArray<ImportHandlerDescriptor>;
}
interface IntegrationInfo {
  id: string;
  displayName: string;
  installed: boolean;
  enabled: boolean;
}
interface IntegrationsApi {
  getIntegrations(): ReadonlyArray<IntegrationInfo>;
  subscribeIntegrations(cb: (integrations: ReadonlyArray<IntegrationInfo>) => void): Unsubscribe;
}
interface PublicProfile {
  id: string;
  name: string;
  createdAt: string;
  active: boolean;
}
interface ProfilesApi {
  getProfiles(): ReadonlyArray<PublicProfile>;
  getActiveProfile(): PublicProfile | null;
  subscribeProfiles(cb: (profiles: ReadonlyArray<PublicProfile>) => void): Unsubscribe;
}
interface ContextProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  snapshot(): unknown;
  subscribe(cb: (value: unknown) => void): () => void;
}
interface WidgetProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  render(size: {
    width: number;
    height: number;
  }): unknown;
  refreshPolicy?: number | "focus" | null;
  skeleton?(): unknown;
}
interface ShelfRendererDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  layout(params: {
    items: ReadonlyArray<{
      appid: number;
      name?: string;
    }>;
    focusedAppid: number | null;
    cardWidth: number;
    cardHeight: number;
    featured: boolean;
  }): unknown;
  cardMode?: "normal" | "featured" | "compact";
  virtualizeAfter?: number;
}
interface StatisticsProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  category?: string;
  resolve(): Promise<ReadonlyArray<StatisticsEntry>> | ReadonlyArray<StatisticsEntry>;
}
interface StatisticsEntry {
  id: string;
  label: string;
  value: string | number;
  unit?: string;
  category?: string;
}
interface RecommendationProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  category?: string;
  resolve(limit: number, signal?: AbortSignal): Promise<ReadonlyArray<RecommendationEntry>> | ReadonlyArray<RecommendationEntry>;
}
interface RecommendationEntry {
  appid: number;
  score?: number;
  reason?: string;
}
interface ProvidersApi {
  registerContextProvider(d: ContextProviderDescriptor): Unsubscribe;
  getRegisteredContextProviders(): ReadonlyArray<ContextProviderDescriptor>;
  registerWidgetProvider(d: WidgetProviderDescriptor): Unsubscribe;
  getRegisteredWidgetProviders(): ReadonlyArray<WidgetProviderDescriptor>;
  registerShelfRenderer(d: ShelfRendererDescriptor): Unsubscribe;
  getRegisteredShelfRenderers(): ReadonlyArray<ShelfRendererDescriptor>;
  registerStatisticsProvider(d: StatisticsProviderDescriptor): Unsubscribe;
  getRegisteredStatisticsProviders(): ReadonlyArray<StatisticsProviderDescriptor>;
  registerRecommendationProvider(d: RecommendationProviderDescriptor): Unsubscribe;
  getRegisteredRecommendationProviders(): ReadonlyArray<RecommendationProviderDescriptor>;
}
interface SearchProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  priority?: number;
  search(query: string, limit: number): Promise<SearchHit[]> | SearchHit[];
}
interface SearchHit {
  id: string;
  appid?: number;
  title?: string;
  subtitle?: string;
  score?: number;
  onActivate?: () => void;
}
interface SearchApi {
  registerSearchProvider(d: SearchProviderDescriptor): Unsubscribe;
  getRegisteredSearchProviders(): ReadonlyArray<SearchProviderDescriptor>;
}
interface PublicSettingsSnapshot {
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
}
interface EnvironmentInfo {
  pluginVersion: string;
  apiVersion: number;
  contractVersion: string;
  locale: string;
  isGamepadUi: boolean;
  os?: string;
}
interface SettingsApi {
  getSettingsSnapshot(): PublicSettingsSnapshot;
  subscribeSettingsSnapshot(cb: (snapshot: PublicSettingsSnapshot) => void): Unsubscribe;
  getEnvironment(): EnvironmentInfo;
}
interface SideMenuProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  resolve(context: SideMenuContext): Promise<SideMenuEntry[]> | SideMenuEntry[];
}
interface SideMenuContext {
  shelfId: string | null;
  focusedAppid: number | null;
}
interface SideMenuEntry {
  id: string;
  label: string;
  category?: string;
  icon?: unknown;
  disabled?: boolean;
  onActivate(): void | Promise<void>;
}
interface SideMenuApi {
  registerSideMenuProvider(d: SideMenuProviderDescriptor): Unsubscribe;
  getRegisteredSideMenuProviders(): ReadonlyArray<SideMenuProviderDescriptor>;
}
interface OrderProviderDescriptor {
  id: string;
  label?: string;
  displayName?: string;
  version?: string | number;
  order(ids: ReadonlyArray<number>, signal: AbortSignal): Promise<ReadonlyArray<number>>;
}
interface SortingApi {
  registerOrderProvider(d: OrderProviderDescriptor): Unsubscribe;
  getRegisteredOrderProviders(): ReadonlyArray<OrderProviderDescriptor>;
}
interface DeckShelvesPublicAPI extends ShelvesApi, FiltersApi, SortingApi, ImportExportApi, CatalogsApi, FocusApi, AssetsApi, ProfilesApi, IntegrationsApi, SettingsApi, SearchApi, SideMenuApi, ProvidersApi, I18nApi, DataApi, HistoryApi {
  readonly version: 5;
}
interface DeckShelvesIntegration {
  name: string;
  version?: string;
  apiRange?: string;
  onMount(api: DeckShelvesPublicAPI): void | Promise<void>;
  onUnmount?(): void | Promise<void>;
}
interface DeckShelvesGlobal {
  readonly version: number;
  readonly contractVersion: string;
  readonly api: DeckShelvesPublicAPI;
  register(integration: DeckShelvesIntegration): Unsubscribe;
}
interface DeckShelvesClientError {
  readonly code: "register-failed" | "unregister-failed" | "callback-failed";
  readonly message: string;
}
interface DeckShelvesClientOptions {
  onError?: (error: DeckShelvesClientError) => void;
}
export declare function register(integration: DeckShelvesIntegration, options?: DeckShelvesClientOptions): Unsubscribe;
export declare function getApi(): DeckShelvesGlobal["api"] | null;
export declare function isReady(): boolean;
export declare function onReady(cb: (api: DeckShelvesGlobal["api"]) => void, options?: DeckShelvesClientOptions): Unsubscribe;
export declare function onTeardown(cb: () => void, options?: DeckShelvesClientOptions): Unsubscribe;
export type { AccountScope, AliasChoice, AliasClockCondition, AliasCondition, AliasFieldCondition, AliasGroup, AliasMember, AliasOption, AliasSortPart, AliasValue, AssetType, ContextAwareShelfSourceDescriptor, ContextProviderDescriptor, DataCell, DataChange, DataEnvelope, DataProviderDescriptor, DataQuery, DeckShelvesClientError, DeckShelvesClientOptions, DeckShelvesGlobal, DeckShelvesIntegration, DeckShelvesPublicAPI, DistributionBucket, EnvironmentInfo, ExportHandlerDescriptor, ExternalImportTypeDescriptor, ExternalSavedFilterDescriptor, ExternalShelfSourceDescriptor, FieldDescriptor, FieldOperator, FieldOperators, FieldType, FilterAlias, FocusedCardInfo, HistoryChange, HistoryMetric, HistoryMetricKind, HistoryProviderDescriptor, HistoryResult, HistorySpan, HistoryValue, ImportHandlerDescriptor, ImportTarget, IntegrationInfo, OrderProviderDescriptor, ParsedImport, PeriodQuery, PublicCondition, PublicConditionGroup, PublicFieldCondition, PublicFilterCondition, PublicKeyboardShortcut, PublicProfile, PublicSavedFilter, PublicSavedSmartFilter, PublicSettingsSnapshot, PublicShelf, PublicShelfSource, PublicShelfTemplate, PublicShortcut, PublicSmartShelf, PublicTriggerKind, RankEntry, RecommendationEntry, RecommendationProviderDescriptor, RuleAlias, SearchHit, SearchProviderDescriptor, SeriesPoint, ShelfRendererDescriptor, ShelfResolveContext, SideMenuContext, SideMenuEntry, SideMenuProviderDescriptor, SmartShelfSourceDescriptor, SortAlias, StatisticsEntry, StatisticsProviderDescriptor, Unsubscribe, WidgetProviderDescriptor };
