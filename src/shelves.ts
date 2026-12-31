// Shelf sources, shelves and smart shelves, and what a shelf shows.

import type { Listed, Unsubscribe } from "./common";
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
  /** True on a shelf that shows every game of its result; `limit` keeps its value beside it and
   *  is not applied.
   *
   *  @since 5.1.0 */
  unlimited?: boolean;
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
  | {
      type: "external";
      sourceId: string;
      /** The values the user set for the source's parameters, by name.
       *
       *  @since 5.1.0 */
      params?: Readonly<Record<string, ShelfSourceParameterValue>>;
    }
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
  /** True on a smart shelf that shows every game of its result; `limit` keeps its value beside it
   *  and is not applied.
   *
   *  @since 5.1.0 */
  unlimited?: boolean;
  /** A sort key, or several applied in turn. */
  sort?: string | string[];
  /** Whether each sort key is descending, or one flag for all of them. */
  sortReverse?: boolean | boolean[];
  /** The mode's parameters, by name. */
  smartParams?: Record<string, number>;
}

/** A value of a {@link ShelfSourceParameter}: a flag, a number, text, or the texts of a set.
 *
 *  @since 5.1.0 */
export type ShelfSourceParameterValue = boolean | number | string | ReadonlyArray<string>;

/** A value the user sets on each shelf over a source. It is declared as data: Deck Shelves draws
 *  its row in the editor, keeps the value with the shelf and hands it to `resolve`.
 *
 *  @since 5.1.0 */
export type ShelfSourceParameter = {
  /** The key of the value in `params`, unique in the source: 1 to 40 characters. */
  name: string;
  /** The name shown for the parameter. A text registered under `integration_<source id>.<name>`
   *  translates it, and one under `integration_<source id>.<name>.<value>` a value of an `enum` or
   *  a `set`. */
  label: string;
} & (
  | { type: "boolean"; default: boolean }
  | {
      type: "number";
      min: number;
      max: number;
      step: number;
      /** Display text, such as "games". */
      unit?: string;
      default: number;
    }
  | {
      type: "enum";
      /** 1 to 32 distinct texts of up to 64 characters. */
      values: ReadonlyArray<string>;
      default: string;
    }
  | {
      type: "string";
      /** The most characters the text takes, from 1 to 256; 256 when left out. */
      maxLength?: number;
      default: string;
    }
  | {
      type: "set";
      /** 1 to 32 distinct texts of up to 64 characters. */
      values: ReadonlyArray<string>;
      default: ReadonlyArray<string>;
    }
);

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
  /** What the user sets on each shelf over the source, in the order the editor shows it: up to 16
   *  parameters.
   *
   *  @since 5.1.0 */
  parameters?: ReadonlyArray<ShelfSourceParameter>;
  /** Up to `limit` app ids, in the order the shelf shows them. Since contract 5.1, `params` holds a
   *  value for each parameter the source declares, by name: the one kept with the shelf when the
   *  parameter takes it, else its default. Contract 5.0 passes the limit alone. */
  resolve(
    limit: number,
    params?: Readonly<Record<string, ShelfSourceParameterValue>>,
  ): Promise<number[]> | number[];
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
  /** Call-compatible with `resolve(limit)`. `params` holds the values of the source's parameters,
   *  as for a plain source. `signal` aborts when a newer request for the same
   *  source and shelf supersedes this one; the source should stop and may return a partial
   *  result. */
  resolve(
    limit: number,
    params?: Record<string, unknown>,
    context?: ShelfResolveContext,
    signal?: AbortSignal,
  ): Promise<number[]> | number[];
}

/** What a shelf shows now, as plain data: one page of its games, under a revision. It is the
 *  signed-in account's, under the active profile.
 *
 *  @since 5.1.0 */
export interface PublicShelfResult {
  /** The shelf's id. */
  shelfId: string;
  /** Changes when the ids, the total or the state change. */
  revision: string;
  /** `ready` with games and `empty` with none; `absent` while a source, a mode, a filter type or
   *  a sort key the shelf names is not registered; `error` when a provider failed; `loading`
   *  while the data the shelf reads is still loading; `offline` when the shelf's source could not
   *  reach the network. */
  state: "ready" | "empty" | "absent" | "error" | "loading" | "offline";
  /** True while Deck Shelves resolves the shelf again and this is the earlier result. */
  stale: boolean;
  /** Which of the shelf's games these are: `shown`, the ones it shows, in its order, cut at its
   *  limit. A later version may add a view: treat one you do not know as not meant for you. */
  view: "shown";
  /** The page's app ids, in the shelf's order. */
  ids: ReadonlyArray<number>;
  /** Where the page starts among the games shown, from 0. */
  offset: number;
  /** How many games the shelf shows, over every page. */
  count: number;
  /** How many games the shelf matches before its limit, when its source tells. */
  total?: number;
  /** The limit the games were cut at; left out on a shelf or a smart shelf with `unlimited`
   *  on. */
  limit?: number;
  /** Whether the games shown are every game the shelf matches. */
  complete: boolean;
}

/** The page of a shelf's result that a read asks for.
 *
 *  @since 5.1.0 */
export interface PublicShelfResultPage {
  /** Where the page starts, from 0; 0 when left out. */
  offset?: number;
  /** The most games the page holds, from 1 to 100; 100 when left out. */
  size?: number;
}

export interface ShelvesApi {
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
  /** Re-resolves a shelf now, with the same cue as a manual refresh. For one shelf by its id: a
   *  source with other games takes `refreshShelfSource`, a field's new values their provider's
   *  `subscribe`, and a context-aware source needs none when the focus moves. No-op for an unknown
   *  id. */
  refreshShelf(shelfId: string): void;
  /** Tells Deck Shelves that a source this mount registered, of any kind, has other games now:
   *  each shelf on show that uses it, inside a composite too, resolves again, without the cue of
   *  a manual refresh. It asks no data provider for values again. No-op for any other id, and
   *  while the user has the integration turned off.
   *
   *  @since 5.1.0 */
  refreshShelfSource(sourceId: string): void;
  /** One page of what a shelf or a smart shelf shows now, the first without `page`. Null when
   *  Deck Shelves holds no result for the id: it holds one only while a row or
   *  `subscribeShelfResult` shows the shelf, and a read never makes it resolve. Null too while the
   *  user has the integration turned off. With Deck Shelves' own Home turned off no row shows a
   *  shelf, and a subscription still holds its result.
   *
   *  @since 5.1.0 */
  getShelfResult(shelfId: string, page?: PublicShelfResultPage): PublicShelfResult | null;
  /** Keeps a shelf resolved, as a row on show does, and hands `cb` the first page of its result:
   *  at once when there is one, then whenever its `revision` or `stale` changes. A change comes as
   *  two calls: the earlier result with `stale` true, then the new one. Nothing comes while no
   *  shelf has the id, or while the user has the integration turned off; the subscription takes up
   *  again when it is turned back on. It follows a shelf that is off or hidden, and with Deck
   *  Shelves' own Home turned off.
   *
   *  @since 5.1.0 */
  subscribeShelfResult(shelfId: string, cb: (result: PublicShelfResult) => void): Unsubscribe;
}
