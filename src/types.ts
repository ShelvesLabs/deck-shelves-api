// Every public type, re-exported by name so the features' member groups stay internal.
// Modules stay dependency-free so the package works with any bundler.

export type { PublicAppMeta, Unsubscribe } from "./common";
export type {
  ContextAwareShelfSourceDescriptor,
  ExternalShelfSourceDescriptor,
  PublicShelf,
  PublicShelfSource,
  PublicSmartShelf,
  ShelfResolveContext,
  SmartShelfSourceDescriptor,
} from "./shelves";
export type {
  ExternalFilterTypeDescriptor,
  ExternalSavedFilterDescriptor,
  PublicCondition,
  PublicConditionGroup,
  PublicFilterCondition,
  PublicSavedFilter,
  PublicSavedSmartFilter,
} from "./filters";
export type { ExternalSortOptionDescriptor } from "./sorting";
export type {
  ExportHandlerDescriptor,
  ExternalImportTypeDescriptor,
  ImportHandlerDescriptor,
  ImportTarget,
  ParsedImport,
} from "./import-export";
export type {
  PublicKeyboardShortcut,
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
  ContextProviderDescriptor,
  MetadataProviderDescriptor,
  RecommendationEntry,
  RecommendationProviderDescriptor,
  ShelfRendererDescriptor,
  StatisticsEntry,
  StatisticsProviderDescriptor,
  WidgetProviderDescriptor,
} from "./providers";
export type {
  DeckShelvesClientError,
  DeckShelvesClientOptions,
  DeckShelvesGlobal,
  DeckShelvesIntegration,
  DeckShelvesPublicAPI,
} from "./contract";
