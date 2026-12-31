type Unsubscribe = () => void;
type Listed<T> = T & {
  readonly owner?: string;
};
type AssetType = "hero" | "heroBlur" | "portrait" | "landscape" | "logo" | "icon" | "storeBackground";
interface AssetsApi {
  getAssetUrls(appid: number, type: AssetType): string[];
}
type ProviderKind = "shelfSource" | "smartShelfSource" | "contextAwareShelfSource" | "savedFilter" | "orderProvider" | "dataProvider" | "historyProvider" | "importType" | "exportHandler" | "importHandler" | "searchProvider" | "sideMenuProvider" | "contextProvider" | "widgetProvider" | "shelfRenderer" | "statisticsProvider" | "recommendationProvider" | "badgeProvider";
type CapabilityFeature = "statisticsChanges" | "filterOptions" | "shelfExplanations" | "widgetData" | "recommendationProvenance";
interface PublicCapabilities {
  contractVersion: string;
  providers: Readonly<Partial<Record<ProviderKind, "used" | "listed">>>;
  features: Readonly<Partial<Record<CapabilityFeature, boolean>>>;
  semantics: ReadonlyArray<string>;
}
interface CapabilitiesApi {
  getCapabilities(): PublicCapabilities;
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
  unlimited?: boolean;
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
  params?: Readonly<Record<string, ShelfSourceParameterValue>>;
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
  unlimited?: boolean;
  sort?: string | string[];
  sortReverse?: boolean | boolean[];
  smartParams?: Record<string, number>;
}
type ShelfSourceParameterValue = boolean | number | string | ReadonlyArray<string>;
type ShelfSourceParameter = {
  name: string;
  label: string;
} & ({
  type: "boolean";
  default: boolean;
} | {
  type: "number";
  min: number;
  max: number;
  step: number;
  unit?: string;
  default: number;
} | {
  type: "enum";
  values: ReadonlyArray<string>;
  default: string;
} | {
  type: "string";
  maxLength?: number;
  default: string;
} | {
  type: "set";
  values: ReadonlyArray<string>;
  default: ReadonlyArray<string>;
});
interface ExternalShelfSourceDescriptor {
  id: string;
  label?: string;
  displayName?: string;
  version?: string | number;
  parameters?: ReadonlyArray<ShelfSourceParameter>;
  resolve(limit: number, params?: Readonly<Record<string, ShelfSourceParameterValue>>): Promise<number[]> | number[];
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
interface PublicShelfResult {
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
}
interface PublicShelfResultPage {
  offset?: number;
  size?: number;
}
interface ShelvesApi {
  registerShelfSource(d: ExternalShelfSourceDescriptor): Unsubscribe;
  registerSmartShelfSource(d: SmartShelfSourceDescriptor): Unsubscribe;
  registerContextAwareShelfSource(d: ContextAwareShelfSourceDescriptor): Unsubscribe;
  getRegisteredContextAwareShelfSources(): ReadonlyArray<Listed<ContextAwareShelfSourceDescriptor>>;
  getRegisteredSources(): ReadonlyArray<Listed<ExternalShelfSourceDescriptor>>;
  getRegisteredSmartSources(): ReadonlyArray<Listed<SmartShelfSourceDescriptor>>;
  getShelves(): ReadonlyArray<PublicShelf>;
  getSmartShelves(): ReadonlyArray<PublicSmartShelf>;
  subscribeShelves(cb: (shelves: ReadonlyArray<PublicShelf>) => void): Unsubscribe;
  subscribeSmartShelves(cb: (shelves: ReadonlyArray<PublicSmartShelf>) => void): Unsubscribe;
  refreshShelf(shelfId: string): void;
  refreshShelfSource(sourceId: string): void;
  getShelfResult(shelfId: string, page?: PublicShelfResultPage): PublicShelfResult | null;
  subscribeShelfResult(shelfId: string, cb: (result: PublicShelfResult) => void): Unsubscribe;
}
interface PublicTriggerKind {
  kind: string;
  category: string;
  categoryTitleKey: string;
  defaults?: Readonly<Record<string, unknown>>;
  invertible: boolean;
}
interface PublicRule {
  kind: string;
  not?: boolean;
  readonly [option: string]: unknown;
}
interface PublicRuleList {
  mode: "all" | "any";
  rules: ReadonlyArray<PublicRule>;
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
  options?: ReadonlyArray<ShelfSourceParameter>;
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
  getRegisteredDataProviders(): ReadonlyArray<Listed<DataProviderDescriptor>>;
}
type ShelfExplanationStageKind = "source" | "hidden" | "condition" | "dedupe" | "limit" | "join" | "pinned";
interface ShelfExplanationCheck {
  field?: string;
  filter?: string;
  operator?: string;
  answer: boolean | "unknown";
}
interface ShelfExplanationStage {
  stage: ShelfExplanationStageKind;
  kept: boolean;
  checks?: ReadonlyArray<ShelfExplanationCheck>;
}
interface ShelfGameExplanation {
  shelfId: string;
  appid: number;
  included: boolean;
  position?: number;
  stages: ReadonlyArray<ShelfExplanationStage>;
}
interface ExplanationsApi {
  explainShelfGame(shelfId: string, appid: number, signal?: AbortSignal): Promise<ShelfGameExplanation | null>;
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
export declare const OFFICIAL_SEMANTICS: readonly ["play.sessions", "play.activeTime", "play.activeDays", "play.longestStreak", "play.hourOfDay", "play.devices", "play.achievements", "play.completions", "play.topGames", "play.longestSession", "play.averageSession", "play.monthlyTime", "library.genres", "library.stores"];
type OfficialSemantic = (typeof OFFICIAL_SEMANTICS)[number];
interface OfficialSemanticKinds {
  "play.sessions": "count";
  "play.activeTime": "duration";
  "play.activeDays": "count";
  "play.longestStreak": "count";
  "play.hourOfDay": "distribution";
  "play.devices": "count";
  "play.achievements": "count";
  "play.completions": "count";
  "play.topGames": "rank";
  "play.longestSession": "duration";
  "play.averageSession": "duration";
  "play.monthlyTime": "series";
  "library.genres": "distribution";
  "library.stores": "distribution";
}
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
  getRegisteredHistoryProviders(): ReadonlyArray<Listed<HistoryProviderDescriptor>>;
}
interface I18nApi {
  registerTranslations(locale: string, dict: Record<string, string>): Unsubscribe;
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
  getRegisteredImportTypes(): ReadonlyArray<Listed<ExternalImportTypeDescriptor>>;
  getRegisteredImportTypesForTarget(target: ImportTarget): ReadonlyArray<Listed<ExternalImportTypeDescriptor>>;
  registerExportHandler(d: ExportHandlerDescriptor): Unsubscribe;
  registerImportHandler(d: ImportHandlerDescriptor): Unsubscribe;
  getRegisteredExportHandlers(): ReadonlyArray<Listed<ExportHandlerDescriptor>>;
  getRegisteredImportHandlers(): ReadonlyArray<Listed<ImportHandlerDescriptor>>;
}
interface IntegrationInfo {
  id: string;
  displayName: string;
  installed: boolean;
  enabled: boolean;
  status?: "ready" | "failing" | "absent";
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
  }, data?: unknown): unknown;
  refreshPolicy?: number | "focus" | null;
  skeleton?(): unknown;
  data?(context: WidgetContext): WidgetDataStream<unknown>;
  sizes?: ReadonlyArray<WidgetSize>;
  places?: ReadonlyArray<WidgetPlace>;
  summary?(data: unknown): string;
  action?: WidgetAction;
  isEmpty?(data: unknown): boolean;
}
type WidgetSize = "1x1" | "2x1" | "2x2" | "card" | "featured" | "square" | "half-square";
type WidgetPlace = "row" | "top" | "hero" | "chip" | "side" | "showcase" | "screensaver" | "shelf" | "status" | "menu";
interface WidgetAction {
  label: string;
  activate(context: WidgetContext): void;
}
interface WidgetContext {
  focusedAppid: number | null;
  shelfId: string | null;
  size: WidgetSize;
  place: WidgetPlace;
  signal: AbortSignal;
  shelf: WidgetShelf | null;
  rules: WidgetRules;
}
interface WidgetShelf {
  id: string;
  title: string;
  appids: ReadonlyArray<number>;
}
interface WidgetRules {
  visibility?: PublicRuleList;
  pin?: PublicRuleList;
  collapse?: PublicRuleList;
}
interface WidgetDataStream<T> {
  snapshot(): T | undefined;
  subscribe(listener: (value: T) => void): Unsubscribe;
  refresh(): void;
  dispose(): void;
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
  subscribe?(onChange: () => void): Unsubscribe;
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
  provenance?: string;
  confidence?: "observed" | "estimated";
}
interface GameBadge {
  appid: number;
  label: string;
  icon?: unknown;
  tone?: "neutral" | "info" | "positive" | "warning";
}
interface BadgeProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  resolve(appids: ReadonlyArray<number>, signal: AbortSignal): Promise<ReadonlyArray<GameBadge>>;
  subscribe?(onChange: (appids?: ReadonlyArray<number>) => void): Unsubscribe;
}
interface ProvidersApi {
  registerContextProvider(d: ContextProviderDescriptor): Unsubscribe;
  getRegisteredContextProviders(): ReadonlyArray<Listed<ContextProviderDescriptor>>;
  registerWidgetProvider(d: WidgetProviderDescriptor): Unsubscribe;
  getRegisteredWidgetProviders(): ReadonlyArray<Listed<WidgetProviderDescriptor>>;
  registerShelfRenderer(d: ShelfRendererDescriptor): Unsubscribe;
  getRegisteredShelfRenderers(): ReadonlyArray<Listed<ShelfRendererDescriptor>>;
  registerStatisticsProvider(d: StatisticsProviderDescriptor): Unsubscribe;
  getRegisteredStatisticsProviders(): ReadonlyArray<Listed<StatisticsProviderDescriptor>>;
  registerRecommendationProvider(d: RecommendationProviderDescriptor): Unsubscribe;
  getRegisteredRecommendationProviders(): ReadonlyArray<Listed<RecommendationProviderDescriptor>>;
  registerBadgeProvider(d: BadgeProviderDescriptor): Unsubscribe;
  getRegisteredBadgeProviders(): ReadonlyArray<Listed<BadgeProviderDescriptor>>;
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
  getRegisteredSearchProviders(): ReadonlyArray<Listed<SearchProviderDescriptor>>;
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
  getRegisteredSideMenuProviders(): ReadonlyArray<Listed<SideMenuProviderDescriptor>>;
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
  getRegisteredOrderProviders(): ReadonlyArray<Listed<OrderProviderDescriptor>>;
}
interface DeckShelvesPublicAPI extends ShelvesApi, FiltersApi, SortingApi, ImportExportApi, CatalogsApi, FocusApi, AssetsApi, ProfilesApi, IntegrationsApi, SettingsApi, SearchApi, SideMenuApi, ProvidersApi, I18nApi, DataApi, HistoryApi, CapabilitiesApi, ExplanationsApi {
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
export type { AccountScope, AliasChoice, AliasClockCondition, AliasCondition, AliasFieldCondition, AliasGroup, AliasMember, AliasOption, AliasSortPart, AliasValue, AssetType, BadgeProviderDescriptor, CapabilityFeature, ContextAwareShelfSourceDescriptor, ContextProviderDescriptor, DataCell, DataChange, DataEnvelope, DataProviderDescriptor, DataQuery, DeckShelvesClientError, DeckShelvesClientOptions, DeckShelvesGlobal, DeckShelvesIntegration, DeckShelvesPublicAPI, DistributionBucket, EnvironmentInfo, ExportHandlerDescriptor, ExternalImportTypeDescriptor, ExternalSavedFilterDescriptor, ExternalShelfSourceDescriptor, FieldDescriptor, FieldOperator, FieldOperators, FieldType, FilterAlias, FocusedCardInfo, GameBadge, HistoryChange, HistoryMetric, HistoryMetricKind, HistoryProviderDescriptor, HistoryResult, HistorySpan, HistoryValue, ImportHandlerDescriptor, ImportTarget, IntegrationInfo, Listed, OfficialSemantic, OfficialSemanticKinds, OrderProviderDescriptor, ParsedImport, PeriodQuery, ProviderKind, PublicCapabilities, PublicCondition, PublicConditionGroup, PublicFieldCondition, PublicFilterCondition, PublicKeyboardShortcut, PublicProfile, PublicRule, PublicRuleList, PublicSavedFilter, PublicSavedSmartFilter, PublicSettingsSnapshot, PublicShelf, PublicShelfResult, PublicShelfResultPage, PublicShelfSource, PublicShelfTemplate, PublicShortcut, PublicSmartShelf, PublicTriggerKind, RankEntry, RecommendationEntry, RecommendationProviderDescriptor, RuleAlias, SearchHit, SearchProviderDescriptor, SeriesPoint, ShelfExplanationCheck, ShelfExplanationStage, ShelfExplanationStageKind, ShelfGameExplanation, ShelfRendererDescriptor, ShelfResolveContext, ShelfSourceParameter, ShelfSourceParameterValue, SideMenuContext, SideMenuEntry, SideMenuProviderDescriptor, SmartShelfSourceDescriptor, SortAlias, StatisticsEntry, StatisticsProviderDescriptor, Unsubscribe, WidgetAction, WidgetContext, WidgetDataStream, WidgetPlace, WidgetProviderDescriptor, WidgetRules, WidgetShelf, WidgetSize };
