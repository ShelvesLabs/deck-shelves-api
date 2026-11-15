// Conditions, filter types and saved filters.

import type { PublicAppMeta, Unsubscribe } from "./common";

/** What a filter source, a smart shelf or a saved filter keeps to choose apps. */
export type PublicCondition = PublicFilterCondition | PublicConditionGroup;

/** Passes the apps that the filter type `filter` passes with `options`; negated, the others. */
export interface PublicFilterCondition {
  filter: string;
  options?: Readonly<Record<string, unknown>>;
  negate?: boolean;
}

/** Passes an app when all or any of its conditions pass it. An empty group passes every app,
 *  negated or not. */
export interface PublicConditionGroup {
  match: "all" | "any";
  conditions: ReadonlyArray<PublicCondition>;
  negate?: boolean;
}

export interface PublicSavedFilter {
  id: string;
  name: string;
  description?: string;
  condition?: PublicCondition;
}

export interface PublicSavedSmartFilter {
  id: string;
  name: string;
  description?: string;
  mode?: string;
  smartParams?: Record<string, number>;
  condition?: PublicCondition;
  sort?: string | ReadonlyArray<string>;
  sortReverse?: boolean | ReadonlyArray<boolean>;
  limit?: number;
  visibleHours?: ReadonlyArray<number>;
  visibleDaysOfWeek?: ReadonlyArray<number>;
}

export interface ExternalFilterTypeDescriptor {
  id: string;
  label?: string;
  displayName?: string;
  version?: string | number;
  defaultOptions?: Readonly<Record<string, unknown>>;
  renderEditor?: (props: {
    options: Readonly<Record<string, unknown>>;
    onChange: (next: Record<string, unknown>) => void;
  }) => unknown;
  evaluate(app: PublicAppMeta, options?: Record<string, unknown>): boolean;
}

export interface ExternalSavedFilterDescriptor {
  id: string;
  name: string;
  description?: string;
  version?: string | number;
  condition?: PublicCondition;
}

export interface FiltersApi {
  registerFilterType(d: ExternalFilterTypeDescriptor): Unsubscribe;
  registerSavedFilter(d: ExternalSavedFilterDescriptor): Unsubscribe;
  getRegisteredFilterTypes(): ReadonlyArray<ExternalFilterTypeDescriptor>;
  getSavedFilters(): ReadonlyArray<PublicSavedFilter>;
  getSavedSmartFilters(): ReadonlyArray<PublicSavedSmartFilter>;
  subscribeSavedFilters(cb: (filters: ReadonlyArray<PublicSavedFilter>) => void): Unsubscribe;
}
