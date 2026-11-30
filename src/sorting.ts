// Order providers.

import type { Unsubscribe } from "./common";

/** Puts a shelf's apps in an order of its own, named as a sort key by its id. */
export interface OrderProviderDescriptor {
  id: string;
  label?: string;
  displayName?: string;
  version?: string | number;
  /** The candidates in the provider's order; ids it leaves out sort after the others. `signal`
   *  aborts when a newer request supersedes this one. */
  order(ids: ReadonlyArray<number>, signal: AbortSignal): Promise<ReadonlyArray<number>>;
}

export interface SortingApi {
  registerOrderProvider(d: OrderProviderDescriptor): Unsubscribe;
  getRegisteredOrderProviders(): ReadonlyArray<OrderProviderDescriptor>;
}
