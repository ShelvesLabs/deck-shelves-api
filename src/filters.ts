// Conditions and saved filters.

import type { Unsubscribe } from "./common";

/** What a filter source, a smart shelf or a saved filter keeps to choose apps. */
export type PublicCondition = PublicFilterCondition | PublicFieldCondition | PublicConditionGroup;

/** Passes the apps that the alias of the filter type `filter` passes with `options`; negated, the
 *  others. */
export interface PublicFilterCondition {
  /** The id of the filter type. */
  filter: string;
  /** The options stored with the condition, which the type's alias reads. */
  options?: Readonly<Record<string, unknown>>;
  /** Passes the apps the type does not. */
  negate?: boolean;
}

/** Passes an app when all or any of its conditions pass it. */
export interface PublicConditionGroup {
  /** `all` passes an app that passes every condition, `any` one that passes at least one. */
  match: "all" | "any";
  /** The conditions inside; a group may hold groups. */
  conditions: ReadonlyArray<PublicCondition>;
  /** Passes the apps the group does not. */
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
  /** The operators of `boolean` fields. */
  boolean: { equals: boolean };
  /** The operators of `number` fields. */
  number: NumberOperators;
  /** The operators of `percentage` fields; values from 0 to 100. */
  percentage: NumberOperators;
  /** Numbers in the field's unit. */
  duration: NumberOperators;
  /** The operators of `enum` fields: one of the field's listed values. */
  enum: { isAnyOf: ReadonlyArray<string> };
  /** `matches` takes a regular expression. */
  string: { contains: string; startsWith: string; matches: string; isAnyOf: ReadonlyArray<string> };
  /** The operators of `date` fields. */
  date: DayOperators;
  /** The comparisons take a time in milliseconds since the epoch. */
  datetime: DayOperators & Comparisons;
  /** The operators of `set` fields. */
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

/** A saved filter as Deck Shelves lists it. */
export interface PublicSavedFilter {
  /** The filter's id. */
  id: string;
  /** The name shown in the filter list. */
  name: string;
  /** Shown under the name. */
  description?: string;
  /** What an app must pass to be kept. */
  condition?: PublicCondition;
}

/** A saved filter of a smart shelf: its mode and parameters, condition, sort and visible times. */
export interface PublicSavedSmartFilter {
  /** The filter's id. */
  id: string;
  /** The name shown in the filter list. */
  name: string;
  /** Shown under the name. */
  description?: string;
  /** The smart shelf mode the filter applies to. */
  mode?: string;
  /** The mode's parameters, by name. */
  smartParams?: Record<string, number>;
  /** What an app must pass to be kept. */
  condition?: PublicCondition;
  /** A sort key, or several applied in turn. */
  sort?: string | ReadonlyArray<string>;
  /** Whether each sort key is descending, or one flag for all of them. */
  sortReverse?: boolean | ReadonlyArray<boolean>;
  /** The most apps the shelf shows. */
  limit?: number;
  /** The hours of the day, 0 to 23, the shelf shows at. */
  visibleHours?: ReadonlyArray<number>;
  /** The days of the week, 0 for Sunday, the shelf shows on. */
  visibleDaysOfWeek?: ReadonlyArray<number>;
}

/** A saved filter a plugin offers in Deck Shelves' filter list. */
export interface ExternalSavedFilterDescriptor {
  /** The filter's id, unique among the plugin's filters. */
  id: string;
  /** The name shown in the filter list. */
  name: string;
  /** Shown under the name. */
  description?: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** What an app must pass to be kept. */
  condition?: PublicCondition;
}

export interface FiltersApi {
  registerSavedFilter(d: ExternalSavedFilterDescriptor): Unsubscribe;
  getSavedFilters(): ReadonlyArray<PublicSavedFilter>;
  getSavedSmartFilters(): ReadonlyArray<PublicSavedSmartFilter>;
  subscribeSavedFilters(cb: (filters: ReadonlyArray<PublicSavedFilter>) => void): Unsubscribe;
}
