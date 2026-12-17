// Context, widget, shelf-renderer, statistics and recommendation providers.

import type { Unsubscribe } from "./common";

/** Context a plugin feeds to Deck Shelves. */
export interface ContextProviderDescriptor {
  /** The provider's id, unique among context providers. */
  id: string;
  /** The name shown wherever the provider is listed. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** The context's current value. */
  snapshot(): unknown;
  /** Calls `cb` on every change; returns its cancel. */
  subscribe(cb: (value: unknown) => void): () => void;
}

/** A widget a plugin draws. */
export interface WidgetProviderDescriptor {
  /** The widget's id, unique among widget providers. */
  id: string;
  /** The name shown wherever the provider is listed. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** The widget's content, opaque, so the package names no UI library. */
  render(size: { width: number; height: number }): unknown;
  /** When the widget draws again: after a number of milliseconds, or on a focus change. */
  refreshPolicy?: number | "focus" | null;
  /** A placeholder for the widget's content. */
  skeleton?(): unknown;
}

/** A layout a plugin draws a shelf with. */
export interface ShelfRendererDescriptor {
  /** The renderer's id, unique among shelf renderers. */
  id: string;
  /** The name shown wherever the renderer is listed. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** Draws the shelf's items as a layout, opaque so the package names no UI library. */
  layout(params: {
    items: ReadonlyArray<{ appid: number; name?: string }>;
    focusedAppid: number | null;
    cardWidth: number;
    cardHeight: number;
    featured: boolean;
  }): unknown;
  /** The style of the shelf's cards. */
  cardMode?: "normal" | "featured" | "compact";
  /** The item count from which the shelf is virtualized. */
  virtualizeAfter?: number;
}

/** Statistics Deck Shelves lists beside its own. */
export interface StatisticsProviderDescriptor {
  /** The provider's id, unique among statistics providers. */
  id: string;
  /** The name shown wherever the provider is listed. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** Groups the entries in the UI, e.g. "Library", "Playtime", "Online". */
  category?: string;
  /** The provider's entries, listed beside Deck Shelves' own. */
  resolve(): Promise<ReadonlyArray<StatisticsEntry>> | ReadonlyArray<StatisticsEntry>;
}

/** One value a statistics provider lists. */
export interface StatisticsEntry {
  /** The entry's id, unique within the provider. */
  id: string;
  /** The name shown for the value. */
  label: string;
  /** What is shown: text, or a number the display formats. */
  value: string | number;
  /** Display text after the value, such as "h". */
  unit?: string;
  /** Groups the entry; the provider's category when left out. */
  category?: string;
}

/** Games a plugin recommends. */
export interface RecommendationProviderDescriptor {
  /** The provider's id, unique among recommendation providers. */
  id: string;
  /** The name shown wherever the provider is listed. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** The section header the host groups this provider under. */
  category?: string;
  /** Up to `limit` recommended games. `signal` aborts when a newer request supersedes this one. */
  resolve(
    limit: number,
    signal?: AbortSignal,
  ): Promise<ReadonlyArray<RecommendationEntry>> | ReadonlyArray<RecommendationEntry>;
}

/** One recommended game. */
export interface RecommendationEntry {
  /** The recommended game's app id. */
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
