// Search providers: plugins that add hits to Deck Shelves' search.

import type { Listed, Unsubscribe } from "./common";

/** A source of hits for Deck Shelves' search. */
export interface SearchProviderDescriptor {
  /** The provider's id, unique among search providers. */
  id: string;
  /** The name shown wherever the provider is listed. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** Orders providers; the higher goes first. */
  priority?: number;
  /** Up to `limit` hits for `query`. */
  search(query: string, limit: number): Promise<SearchHit[]> | SearchHit[];
}

/** A result of a search. */
export interface SearchHit {
  /** The hit's id, unique within the results. */
  id: string;
  /** The game the hit opens, when it is one. */
  appid?: number;
  /** The hit's main text. */
  title?: string;
  /** Text under the title. */
  subtitle?: string;
  /** Orders the hits; the higher goes first. */
  score?: number;
  /** Called when the user picks the hit. */
  onActivate?: () => void;
}

export interface SearchApi {
  registerSearchProvider(d: SearchProviderDescriptor): Unsubscribe;
  getRegisteredSearchProviders(): ReadonlyArray<Listed<SearchProviderDescriptor>>;
}
