// Search providers: plugins that add hits to Deck Shelves' search.

import type { Unsubscribe } from "./common";

export interface SearchProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  priority?: number;
  search(query: string, limit: number): Promise<SearchHit[]> | SearchHit[];
}

export interface SearchHit {
  id: string;
  appid?: number;
  title?: string;
  subtitle?: string;
  score?: number;
  onActivate?: () => void;
}

export interface SearchApi {
  registerSearchProvider(d: SearchProviderDescriptor): Unsubscribe;
  getRegisteredSearchProviders(): ReadonlyArray<SearchProviderDescriptor>;
}
