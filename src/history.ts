// History providers: what a plugin measured over a period, which Deck Shelves asks for and shows.
// The provider keeps its own history; Deck Shelves only reads the answers.

import type { Unsubscribe } from "./common";

/** Whose history a query asks for: `signed-in`, the account signed in to the client now, which
 *  the provider reads on its own; `device`, every account on the device added together. */
export type AccountScope = "signed-in" | "device";

/** A half-open span of time, in milliseconds since the epoch: `from` included, `to` excluded. */
export interface HistorySpan {
  /** The start of the span, included. */
  from: number;
  /** The end of the span, excluded. */
  to: number;
}

/** One place of a ranking. */
export interface RankEntry {
  /** An app id in decimal, or another id the metric names. */
  entity: string;
  /** The entity's value, in the metric's unit. */
  value: number;
  /** From 1. */
  position: number;
}

/** One value over a span of the period. */
export interface SeriesPoint extends HistorySpan {
  /** The value over the span, in the metric's unit. */
  value: number;
}

/** One bucket of a distribution. */
export interface DistributionBucket {
  /** The bucket's name, as display text. */
  label: string;
  /** The bucket's value, in the metric's unit. */
  value: number;
}

interface ValueOfKind {
  count: number;
  /** In the metric's unit. */
  duration: number;
  /** From 0 to 1. */
  ratio: number;
  rank: ReadonlyArray<RankEntry>;
  series: ReadonlyArray<SeriesPoint>;
  distribution: ReadonlyArray<DistributionBucket>;
}

/** The shape of the value a metric answers: a `count`, a `duration`, a `ratio`, a `rank`, a
 *  `series` or a `distribution`. */
export type HistoryMetricKind = keyof ValueOfKind;

/** The value a metric of that kind answers. `0` is a known value. */
export type HistoryValue<K extends HistoryMetricKind = HistoryMetricKind> = ValueOfKind[K];

type KindOf =
  | {
      kind: Exclude<HistoryMetricKind, "duration">;
      /** Display text, such as "sessions". */
      unit: string;
    }
  | { kind: "duration"; unit: "seconds" | "minutes" | "hours" };

/** The official meanings of a metric. Deck Shelves' yearly recap shows a plugin's metric only when
 *  its `semantic` is one of these.
 *
 *  - `play.sessions`: how many sessions;
 *  - `play.activeTime`: the time actively played;
 *  - `play.activeDays`: how many days with play;
 *  - `play.longestStreak`: the most days in a row with play;
 *  - `play.hourOfDay`: play over the 24 hours of the day;
 *  - `play.devices`: how many devices;
 *  - `play.achievements` and `play.completions`: achievements and completions;
 *  - `play.topGames`: the games ranked by active time;
 *  - `library.genres`: games by genre;
 *  - `library.stores`: games by store.
 *
 *  @since 5.1.0 */
export const OFFICIAL_SEMANTICS = [
  "play.sessions",
  "play.activeTime",
  "play.activeDays",
  "play.longestStreak",
  "play.hourOfDay",
  "play.devices",
  "play.achievements",
  "play.completions",
  "play.topGames",
  "library.genres",
  "library.stores",
] as const;

/** The id of one of the {@link OFFICIAL_SEMANTICS}.
 *
 *  @since 5.1.0 */
export type OfficialSemantic = (typeof OFFICIAL_SEMANTICS)[number];

/** One thing a history provider can answer about a period. */
export type HistoryMetric = KindOf & {
  /** `<provider id>.<name>`. */
  id: string;
  displayName: string;
  /** Rises when the metric's meaning or shape changes, so a kept answer is not read as a new
   *  one. */
  schemaVersion: number;
  /** An official meaning Deck Shelves lists, such as `play.sessions`: one of
   *  {@link OFFICIAL_SEMANTICS}, or one a later version adds. */
  semantic?: string;
  /** The account scopes the provider answers this metric for. */
  scopes: ReadonlyArray<AccountScope>;
};

/** What Deck Shelves asks a history provider about. */
export interface PeriodQuery extends HistorySpan {
  /** An IANA name, such as "America/Sao_Paulo": local days and months are counted in it. */
  timeZone: string;
  /** The ids of the metrics asked, all of this provider's. */
  metrics: ReadonlyArray<string>;
  /** Whose history to answer from. */
  scope: AccountScope;
}

type Answer<K extends HistoryMetricKind> =
  | { status: "known" | "partial"; value: HistoryValue<K> }
  | { status: "unknown" | "unavailable" | "error"; value?: undefined };

/** A provider's answer for one metric: `partial` when only part of the period is covered. */
export type HistoryResult<K extends HistoryMetricKind = HistoryMetricKind> = Answer<K> & {
  /** The metric's id. */
  id: string;
  /** The spans of the period the answer covers. */
  covered: ReadonlyArray<HistorySpan>;
  /** Changes whenever the answer for the same query would. */
  revision: string;
  /** When the provider read it, in milliseconds since the epoch. */
  observedAt: number;
  /** Where the value comes from, as display text. */
  provenance: string;
  confidence?: "observed" | "estimated";
};

/** The metrics whose answers changed: left out means all of them. */
export interface HistoryChange {
  /** The ids of the metrics; left out means all of them. */
  metrics?: ReadonlyArray<string>;
}

/** Answers questions about a period from a history the plugin keeps. */
export interface HistoryProviderDescriptor {
  /** Prefixes every metric id, joined by a dot. */
  id: string;
  /** The name shown wherever the provider is listed. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** Every metric the provider answers. */
  metrics: ReadonlyArray<HistoryMetric>;
  /** Answers every metric asked in one call; `signal` aborts when the answer is no longer
   *  needed. */
  resolve(query: PeriodQuery, signal: AbortSignal): Promise<ReadonlyArray<HistoryResult>>;
  /** Tells Deck Shelves which answers to ask for again. */
  subscribe?(onChange: (change: HistoryChange) => void): Unsubscribe;
}

export interface HistoryApi {
  /** Deck Shelves' own history is registered the same way. */
  registerHistoryProvider(d: HistoryProviderDescriptor): Unsubscribe;
  getRegisteredHistoryProviders(): ReadonlyArray<HistoryProviderDescriptor>;
}
