// Sort options.

import type { PublicAppMeta, Unsubscribe } from "./common";

export interface ExternalSortOptionDescriptor {
  id: string;
  label?: string;
  displayName?: string;
  version?: string | number;
  sort(ids: number[] | ReadonlyArray<number>, apps: ReadonlyArray<PublicAppMeta>): number[];
}

export interface SortingApi {
  registerSortOption(d: ExternalSortOptionDescriptor): Unsubscribe;
  getRegisteredSortOptions(): ReadonlyArray<ExternalSortOptionDescriptor>;
}
