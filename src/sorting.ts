// Order providers.

import type { Listed, Unsubscribe } from "./common";

/** Puts a shelf's apps in an order of its own, named as a sort key by its id. */
export interface OrderProviderDescriptor {
  /** The id the provider is named by as a sort key. */
  id: string;
  /** The name shown for the sort. */
  label?: string;
  /** The name shown for the sort; takes the place of `label`. */
  displayName?: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** The candidates in the provider's order; ids it leaves out sort after the others. `signal`
   *  aborts when a newer request supersedes this one. */
  order(ids: ReadonlyArray<number>, signal: AbortSignal): Promise<ReadonlyArray<number>>;
}

export interface SortingApi {
  registerOrderProvider(d: OrderProviderDescriptor): Unsubscribe;
  getRegisteredOrderProviders(): ReadonlyArray<Listed<OrderProviderDescriptor>>;
}
