// Shelf sources, shelves and smart shelves.

import type { Unsubscribe } from "./common";
import type { PublicCondition } from "./filters";

/** A shelf, as plain data. A sort key is an official key (`source_order` keeps the source's own
 *  order), the id of a field offered for sorts, or an order provider's id; each reverse flag turns
 *  its key descending. */
export interface PublicShelf {
  /** The shelf's id. */
  id: string;
  /** The title the user gave it. */
  title: string;
  /** Whether the shelf is on. */
  enabled: boolean;
  /** Whether the shelf is kept out of the home screen. */
  hidden: boolean;
  /** Where the shelf's apps come from. */
  source: PublicShelfSource;
  /** The most apps the shelf shows. */
  limit?: number;
  /** A sort key, or several applied in turn. */
  sort?: string | string[];
  /** Whether each sort key is descending, or one flag for all of them. */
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

/** A smart shelf, as plain data: a mode that picks its apps, with numeric parameters. */
export interface PublicSmartShelf {
  /** The smart shelf's id. */
  id: string;
  /** The title the user gave it. */
  title: string;
  /** The mode that picks its apps. */
  mode: string;
  /** Whether the shelf is on. */
  enabled: boolean;
  /** Whether the shelf is kept out of the home screen. */
  hidden: boolean;
  /** The most apps the shelf shows. */
  limit?: number;
  /** A sort key, or several applied in turn. */
  sort?: string | string[];
  /** Whether each sort key is descending, or one flag for all of them. */
  sortReverse?: boolean | boolean[];
  /** The mode's parameters, by name. */
  smartParams?: Record<string, number>;
}

/** A shelf source a plugin offers: `resolve` returns up to `limit` app ids. */
export interface ExternalShelfSourceDescriptor {
  /** The source's id, unique among shelf sources. */
  id: string;
  /** The name shown for the source. */
  label?: string;
  /** The name shown for the source; takes the place of `label`. */
  displayName?: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** Up to `limit` app ids, in the order the shelf shows them. */
  resolve(limit: number): Promise<number[]> | number[];
}

/** A smart shelf mode a plugin offers, with numeric parameters the user tunes. */
export interface SmartShelfSourceDescriptor {
  /** The mode's id, unique among smart shelf modes. */
  id: string;
  /** The name shown for the mode. */
  label?: string;
  /** The name shown for the mode; takes the place of `label`. */
  displayName?: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** Groups the mode in the UI. */
  category?: string;
  /** The parameters the user tunes: name, label, range and step, and a unit as display text. */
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
  /** The value of each parameter when the user has not set it. */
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
  /** How the source uses the focus. */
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
