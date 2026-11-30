// Conditions and saved filters.

import type { Unsubscribe } from "./common";

/** What a filter source, a smart shelf or a saved filter keeps to choose apps. */
export type PublicCondition = PublicFilterCondition | PublicFieldCondition | PublicConditionGroup;

/** Passes the apps that the alias of the filter type `filter` passes with `options`; negated, the
 *  others. */
export interface PublicFilterCondition {
  filter: string;
  options?: Readonly<Record<string, unknown>>;
  negate?: boolean;
}

/** Passes an app when all or any of its conditions pass it. */
export interface PublicConditionGroup {
  match: "all" | "any";
  conditions: ReadonlyArray<PublicCondition>;
  negate?: boolean;
}

type Comparisons = {
  lessThan: number;
  lessThanOrEqual: number;
  greaterThan: number;
  greaterThanOrEqual: number;
};

type NumberOperators = Comparisons & {
  equals: number;
  between: readonly [low: number, high: number];
  isAnyOf: ReadonlyArray<number>;
};

// Days are `YYYY-MM-DD`.
type DayOperators = {
  before: string;
  after: string;
  between: readonly [first: string, last: string];
  withinLastDays: number;
};

/** The operators of each field type, each with the value it takes. `isKnown` and `isUnknown`
 *  apply to every type and take none. */
export interface FieldOperators {
  boolean: { equals: boolean };
  number: NumberOperators;
  percentage: NumberOperators;
  /** Numbers in the field's unit. */
  duration: NumberOperators;
  enum: { isAnyOf: ReadonlyArray<string> };
  /** `matches` takes a regular expression. */
  string: { contains: string; startsWith: string; matches: string; isAnyOf: ReadonlyArray<string> };
  date: DayOperators;
  /** The comparisons take a time in milliseconds since the epoch. */
  datetime: DayOperators & Comparisons;
  set: {
    has: string;
    hasAnyOf: ReadonlyArray<string>;
    hasAllOf: ReadonlyArray<string>;
    isEmpty: undefined;
  };
}

/** A field's type. */
export type FieldType = keyof FieldOperators;

type OperatorsOf<T extends FieldType> = FieldOperators[T] & {
  isKnown: undefined;
  isUnknown: undefined;
};

/** Any operator of any field type. */
export type FieldOperator = { [T in FieldType]: keyof OperatorsOf<T> }[FieldType];

/** Compares a field's value with `value`. Text compares without case unless `matchCase` is set,
 *  in the text and set operators. On a value that is not known the condition is unknown, and an
 *  app whose whole condition is unknown is left out; `isKnown` and `isUnknown` always decide. */
export type PublicFieldCondition<T extends FieldType = FieldType> = {
  [U in T]: {
    [O in keyof OperatorsOf<U>]: {
      field: string;
      operator: O;
      value?: OperatorsOf<U>[O];
      negate?: boolean;
      matchCase?: boolean;
    };
  }[keyof OperatorsOf<U>];
}[T];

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

/** A saved filter a plugin offers in Deck Shelves' filter list. */
export interface ExternalSavedFilterDescriptor {
  id: string;
  name: string;
  description?: string;
  version?: string | number;
  condition?: PublicCondition;
}

export interface FiltersApi {
  registerSavedFilter(d: ExternalSavedFilterDescriptor): Unsubscribe;
  getSavedFilters(): ReadonlyArray<PublicSavedFilter>;
  getSavedSmartFilters(): ReadonlyArray<PublicSavedSmartFilter>;
  subscribeSavedFilters(cb: (filters: ReadonlyArray<PublicSavedFilter>) => void): Unsubscribe;
}
