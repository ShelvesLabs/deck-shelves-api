// Every public type, re-exported by name so the features' member groups stay internal.
// Modules stay dependency-free so the package works with any bundler.

export type { Listed, Unsubscribe } from "./common";
export type {
  ContextAwareShelfSourceDescriptor,
  ExternalShelfSourceDescriptor,
  PublicShelf,
  PublicShelfResult,
  PublicShelfResultPage,
  PublicShelfSource,
  PublicSmartShelf,
  ShelfResolveContext,
  ShelfSourceParameter,
  ShelfSourceParameterValue,
  SmartShelfSourceDescriptor,
} from "./shelves";
export type {
  ExternalSavedFilterDescriptor,
  FieldOperator,
  FieldOperators,
  FieldType,
  PublicCondition,
  PublicConditionGroup,
  PublicFieldCondition,
  PublicFilterCondition,
  PublicSavedFilter,
  PublicSavedSmartFilter,
} from "./filters";
export type {
  AliasChoice,
  AliasClockCondition,
  AliasCondition,
  AliasFieldCondition,
  AliasGroup,
  AliasMember,
  AliasOption,
  AliasSortPart,
  AliasValue,
  DataCell,
  DataChange,
  DataEnvelope,
  DataProviderDescriptor,
  DataQuery,
  FieldDescriptor,
  FilterAlias,
  RuleAlias,
  SortAlias,
} from "./data";
export type {
  AccountScope,
  DistributionBucket,
  HistoryChange,
  HistoryMetric,
  HistoryMetricKind,
  HistoryProviderDescriptor,
  HistoryResult,
  HistorySpan,
  HistoryValue,
  OfficialSemantic,
  OfficialSemanticKinds,
  PeriodQuery,
  RankEntry,
  SeriesPoint,
} from "./history";
export type { OrderProviderDescriptor } from "./sorting";
export type {
  ExportHandlerDescriptor,
  ExternalImportTypeDescriptor,
  ImportHandlerDescriptor,
  ImportTarget,
  ParsedImport,
} from "./import-export";
export type {
  PublicKeyboardShortcut,
  PublicRule,
  PublicRuleList,
  PublicShelfTemplate,
  PublicShortcut,
  PublicTriggerKind,
} from "./catalogs";
export type { FocusedCardInfo } from "./focus";
export type { AssetType } from "./assets";
export type { PublicProfile } from "./profiles";
export type { IntegrationInfo } from "./integrations";
export type { EnvironmentInfo, PublicSettingsSnapshot } from "./settings";
export type { SearchHit, SearchProviderDescriptor } from "./search";
export type { SideMenuContext, SideMenuEntry, SideMenuProviderDescriptor } from "./side-menu";
export type {
  BadgeProviderDescriptor,
  ContextProviderDescriptor,
  GameBadge,
  RecommendationEntry,
  RecommendationProviderDescriptor,
  ShelfRendererDescriptor,
  StatisticsEntry,
  StatisticsProviderDescriptor,
  WidgetAction,
  WidgetContext,
  WidgetDataStream,
  WidgetPlace,
  WidgetProviderDescriptor,
  WidgetRules,
  WidgetShelf,
  WidgetSize,
} from "./providers";
export type { CapabilityFeature, ProviderKind, PublicCapabilities } from "./capabilities";
export type {
  ShelfExplanationCheck,
  ShelfExplanationStage,
  ShelfExplanationStageKind,
  ShelfGameExplanation,
} from "./explanations";
export type {
  DeckShelvesClientError,
  DeckShelvesClientOptions,
  DeckShelvesGlobal,
  DeckShelvesIntegration,
  DeckShelvesPublicAPI,
} from "./contract";
