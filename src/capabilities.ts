// What this Deck Shelves does with each kind of descriptor and the optional parts it reads.

/** A kind of descriptor an integration registers.
 *
 *  @since 5.1.0 */
export type ProviderKind =
  | "shelfSource"
  | "smartShelfSource"
  | "contextAwareShelfSource"
  | "savedFilter"
  | "orderProvider"
  | "dataProvider"
  | "historyProvider"
  | "importType"
  | "exportHandler"
  | "importHandler"
  | "searchProvider"
  | "sideMenuProvider"
  | "contextProvider"
  | "widgetProvider"
  | "shelfRenderer"
  | "statisticsProvider"
  | "recommendationProvider"
  | "badgeProvider";

/** An optional part of a descriptor or member that Deck Shelves may act on:
 *  `statisticsChanges`, a statistics provider's `subscribe`; `filterOptions`, a filter alias's
 *  `options`; `shelfExplanations`, `explainShelfGame`; `widgetData`, a widget's `data`;
 *  `recommendationProvenance`, a recommendation's `provenance` and `confidence`.
 *
 *  @since 5.1.0 */
export type CapabilityFeature =
  | "statisticsChanges"
  | "filterOptions"
  | "shelfExplanations"
  | "widgetData"
  | "recommendationProvenance";

/** What this Deck Shelves does with what an integration gives it.
 *
 *  @since 5.1.0 */
export interface PublicCapabilities {
  /** The contract's version, as the environment gives it. */
  contractVersion: string;
  /** For each kind: `used`, or `listed` when Deck Shelves keeps and lists it without effect. A
   *  kind missing here is one this Deck Shelves does not know. */
  providers: Readonly<Partial<Record<ProviderKind, "used" | "listed">>>;
  /** For each optional part, whether Deck Shelves acts on it; missing means it does not. */
  features: Readonly<Partial<Record<CapabilityFeature, boolean>>>;
  /** The official semantics the yearly recap shows. */
  semantics: ReadonlyArray<string>;
}

export interface CapabilitiesApi {
  /** What this Deck Shelves does with each kind of descriptor and optional part. Read it before
   *  spending work on something Deck Shelves only lists.
   *
   *  @since 5.1.0 */
  getCapabilities(): PublicCapabilities;
}
