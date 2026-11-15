// Context, widget, shelf-renderer, metadata, statistics and recommendation providers.

import type { Unsubscribe } from "./common";

export interface ContextProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  snapshot(): unknown;
  subscribe(cb: (value: unknown) => void): () => void;
}

export interface WidgetProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  /** The widget's content: `unknown` keeps the package free of React; any ReactNode works. */
  render(size: { width: number; height: number }): unknown;
  refreshPolicy?: number | "focus" | null;
  skeleton?(): unknown;
}

export interface ShelfRendererDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  layout(params: {
    items: ReadonlyArray<{ appid: number; name?: string }>;
    focusedAppid: number | null;
    cardWidth: number;
    cardHeight: number;
    featured: boolean;
  }): unknown;
  cardMode?: "normal" | "featured" | "compact";
  virtualizeAfter?: number;
}

export interface MetadataProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  fields: ReadonlyArray<string>;
  resolve(
    appids: ReadonlyArray<number>,
    signal?: AbortSignal,
  ): Promise<Record<number, Record<string, unknown>>>;
}

export interface StatisticsProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  /** Groups the entries in the UI, e.g. "Library", "Playtime", "Online". */
  category?: string;
  resolve(): Promise<ReadonlyArray<StatisticsEntry>> | ReadonlyArray<StatisticsEntry>;
}

export interface StatisticsEntry {
  id: string;
  label: string;
  value: string | number;
  unit?: string;
  category?: string;
}

export interface RecommendationProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  /** The section header the host groups this provider under. */
  category?: string;
  resolve(
    limit: number,
    signal?: AbortSignal,
  ): Promise<ReadonlyArray<RecommendationEntry>> | ReadonlyArray<RecommendationEntry>;
}

export interface RecommendationEntry {
  appid: number;
  /** Higher sorts first; 0 when omitted. */
  score?: number;
  /** Shown under the card. */
  reason?: string;
}

export interface ProvidersApi {
  registerContextProvider(d: ContextProviderDescriptor): Unsubscribe;
  getRegisteredContextProviders(): ReadonlyArray<ContextProviderDescriptor>;
  registerWidgetProvider(d: WidgetProviderDescriptor): Unsubscribe;
  getRegisteredWidgetProviders(): ReadonlyArray<WidgetProviderDescriptor>;
  registerShelfRenderer(d: ShelfRendererDescriptor): Unsubscribe;
  getRegisteredShelfRenderers(): ReadonlyArray<ShelfRendererDescriptor>;
  registerMetadataProvider(d: MetadataProviderDescriptor): Unsubscribe;
  getRegisteredMetadataProviders(): ReadonlyArray<MetadataProviderDescriptor>;

  registerStatisticsProvider(d: StatisticsProviderDescriptor): Unsubscribe;
  getRegisteredStatisticsProviders(): ReadonlyArray<StatisticsProviderDescriptor>;
  registerRecommendationProvider(d: RecommendationProviderDescriptor): Unsubscribe;
  getRegisteredRecommendationProviders(): ReadonlyArray<RecommendationProviderDescriptor>;
}
