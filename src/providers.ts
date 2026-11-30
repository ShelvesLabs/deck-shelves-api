// Context, widget, shelf-renderer, statistics and recommendation providers.

import type { Unsubscribe } from "./common";

/** Context a plugin feeds to Deck Shelves. */
export interface ContextProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  snapshot(): unknown;
  subscribe(cb: (value: unknown) => void): () => void;
}

/** A widget a plugin draws. */
export interface WidgetProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  /** The widget's content, opaque, so the package names no UI library. */
  render(size: { width: number; height: number }): unknown;
  refreshPolicy?: number | "focus" | null;
  skeleton?(): unknown;
}

/** A layout a plugin draws a shelf with. */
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

/** Statistics Deck Shelves lists beside its own. */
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

/** Games a plugin recommends. */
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
  /** Kept and listed; Deck Shelves reads no context provider yet. */
  registerContextProvider(d: ContextProviderDescriptor): Unsubscribe;
  getRegisteredContextProviders(): ReadonlyArray<ContextProviderDescriptor>;
  /** Kept and listed; Deck Shelves draws no plugin widget yet. */
  registerWidgetProvider(d: WidgetProviderDescriptor): Unsubscribe;
  getRegisteredWidgetProviders(): ReadonlyArray<WidgetProviderDescriptor>;
  /** Kept and listed; Deck Shelves draws no shelf with a plugin renderer yet. */
  registerShelfRenderer(d: ShelfRendererDescriptor): Unsubscribe;
  getRegisteredShelfRenderers(): ReadonlyArray<ShelfRendererDescriptor>;

  registerStatisticsProvider(d: StatisticsProviderDescriptor): Unsubscribe;
  getRegisteredStatisticsProviders(): ReadonlyArray<StatisticsProviderDescriptor>;
  registerRecommendationProvider(d: RecommendationProviderDescriptor): Unsubscribe;
  getRegisteredRecommendationProviders(): ReadonlyArray<RecommendationProviderDescriptor>;
}
