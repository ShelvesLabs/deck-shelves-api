// History providers: what a plugin measured over a period, which Deck Shelves asks for and shows.
// The provider keeps its own history; Deck Shelves only reads the answers.

import type { Unsubscribe } from "./common";

/** Whose history a query asks for: `signed-in`, the account signed in to the client now, which
 *  the provider reads on its own; `device`, every account on the device added together. */
export type AccountScope = "signed-in" | "device";

/** A half-open span of time, in milliseconds since the epoch: `from` included, `to` excluded. */
export interface HistorySpan {
  from: number;
  to: number;
}

export interface RankEntry {
  /** An app id in decimal, or another id the metric names. */
  entity: string;
  value: number;
  /** From 1. */
  position: number;
}

export interface SeriesPoint extends HistorySpan {
  value: number;
}

export interface DistributionBucket {
  label: string;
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

/** One thing a history provider can answer about a period. */
export type HistoryMetric = KindOf & {
  /** `<provider id>.<name>`. */
  id: string;
  displayName: string;
  /** Rises when the metric's meaning or shape changes, so a kept answer is not read as a new
   *  one. */
  schemaVersion: number;
  /** An official meaning Deck Shelves lists, such as `play.sessions`. */
  semantic?: string;
  /** The account scopes the provider answers this metric for. */
  scopes: ReadonlyArray<AccountScope>;
};

/** What Deck Shelves asks a history provider about. */
export interface PeriodQuery extends HistorySpan {
  /** An IANA name, such as "America/Sao_Paulo": local days and months are counted in it. */
  timeZone: string;
  metrics: ReadonlyArray<string>;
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
  metrics?: ReadonlyArray<string>;
}

/** Answers questions about a period from a history the plugin keeps. */
export interface HistoryProviderDescriptor {
  /** Prefixes every metric id, joined by a dot. */
  id: string;
  displayName: string;
  version?: string | number;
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
