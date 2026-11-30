// Shelf sources, shelves and smart shelves.

import type { Unsubscribe } from "./common";
import type { PublicCondition } from "./filters";

/** A shelf, as plain data. A sort key is an official key (`source_order` keeps the source's own
 *  order), the id of a field offered for sorts, or an order provider's id; each reverse flag turns
 *  its key descending. */
export interface PublicShelf {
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
  /** Picks this source's apps under any shelf sort; without it the source follows the shelf's. */
  sort?: string | string[];
  sortReverse?: boolean | boolean[];
  /** How many of this source's first apps it gives, from 1. */
  limit?: number;
  /** Under a manual sort, the apps placed first. */
  manualOrder?: number[];
};

/** Where a shelf's apps come from. */
export type PublicShelfSource =
  | { type: "collection"; collectionId: string }
  | { type: "tab"; tab: string }
  | { type: "filter"; filter?: { sort?: string; condition?: PublicCondition } }
  | { type: "external"; sourceId: string }
  | { type: "smart"; mode: string; smartParams?: Record<string, number> }
  | { type: "wishlist" }
  | { type: "store" }
  | {
      type: "composite";
      combine: "union" | "intersection";
      sources: CompositeEntry[];
      /** Applied to the joined set. */
      postFilter?: PublicCondition;
    };

export interface PublicSmartShelf {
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

/** A shelf source a plugin offers: `resolve` returns up to `limit` app ids. */
export interface ExternalShelfSourceDescriptor {
  id: string;
  label?: string;
  displayName?: string;
  version?: string | number;
  resolve(limit: number): Promise<number[]> | number[];
}

/** A smart shelf mode a plugin offers, with numeric parameters the user tunes. */
export interface SmartShelfSourceDescriptor {
  id: string;
  label?: string;
  displayName?: string;
  version?: string | number;
  category?: string;
  paramMeta?: Readonly<
    Record<string, { label: string; min: number; max: number; step: number; unit?: string }>
  >;
  /** `context` holds the focused app and the shelf's id; in a smart shelf of several modes, the
   *  id is `<shelf id>:<mode>`, so a recipe that rotates or cools down keeps that per shelf. */
  resolve(
    limit: number,
    params?: Readonly<Record<string, number>>,
    context?: ShelfResolveContext,
  ): number[] | Promise<number[]>;
  defaultParams?: Readonly<Record<string, number>>;
  /** The hours its smart shelves show at when they set none, as smart shelves store them. */
  defaultWindows?: ReadonlyArray<{ start: number; end: number; days?: ReadonlyArray<number> }>;
}

/** Deck Shelves' UI state handed to a context-aware source's `resolve()`, as plain data that
 *  only grows. The reverse of `ContextProviderDescriptor`, which feeds context to Deck Shelves. */
export interface ShelfResolveContext {
  /** The focused game, or null. */
  focusedAppid: number | null;
  /** The shelf holding the focus, or null outside the shelves. */
  shelfId: string | null;
}

/** A shelf source whose `resolve()` also gets the {@link ShelfResolveContext} and an
 *  `AbortSignal`, for results that follow the focus. Deck Shelves follows the context and
 *  invalidates, debounces and cancels the calls. It has its own registry, apart from
 *  `registerShelfSource`. */
export interface ContextAwareShelfSourceDescriptor extends ExternalShelfSourceDescriptor {
  context?: {
    /** When true, Deck Shelves may skip `resolve` while nothing is focused. */
    requiresFocusedApp?: boolean;
  };
  /** Call-compatible with `resolve(limit)`. `signal` aborts when a newer request for the same
   *  source and shelf supersedes this one; the source should stop and may return a partial
   *  result. */
  resolve(
    limit: number,
    params?: Record<string, unknown>,
    context?: ShelfResolveContext,
    signal?: AbortSignal,
  ): Promise<number[]> | number[];
}

export interface ShelvesApi {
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
  /** Re-resolves a shelf now, with the same cue as a manual refresh. Context-aware sources
   *  don't need it. No-op for an unknown id. */
  refreshShelf(shelfId: string): void;
}
