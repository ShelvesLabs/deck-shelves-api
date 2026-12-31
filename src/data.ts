// Data providers: typed fields whose values Deck Shelves asks for many at a time and filters, sorts
// and shows on itself.

import type { Listed, Unsubscribe } from "./common";
import type { FieldOperator, PublicFieldCondition } from "./filters";
import type { PublicShelfSource, ShelfSourceParameter } from "./shelves";

type FieldScope = "game" | "device";

type FieldValueType =
  | { type: "boolean" }
  | {
      type: "number";
      /** Display text, such as "fps". */
      unit?: string;
    }
  | { type: "percentage" }
  | { type: "enum"; values: ReadonlyArray<string> }
  | { type: "string" }
  | { type: "duration"; unit: "seconds" | "minutes" | "hours" }
  | { type: "date" }
  | { type: "datetime" }
  | { type: "set"; values?: ReadonlyArray<string> };

/** A field a data provider gives values for. */
export type FieldDescriptor = FieldValueType & {
  /** `<provider id>.<name>`. */
  id: string;
  /** What the field describes: a game, or the device. A consumer skips a scope it does not
   *  know. */
  scope: FieldScope;
  displayName: string;
  /** Where Deck Shelves offers the field: conditions, sorts, widgets. Empty for a field that only
   *  the provider's own aliases read, which no editor lists. A contract before 5.2 asks for one or
   *  more, and refuses the whole provider for an empty list. */
  uses: ReadonlyArray<"filter" | "sort" | "widget">;
  /** Seconds after which a known value counts as old: it is asked for again the next time it is
   *  read. Without it, a value holds until `subscribe` names it. */
  maxAge?: number;
  /** Whether the value differs between accounts; only then does a query carry the account. */
  dependsOnAccount: boolean;
  /** Draws a condition editor for a field the generated one does not cover. */
  renderEditor?(props: {
    condition: PublicFieldCondition;
    onChange: (next: PublicFieldCondition) => void;
  }): unknown;
};

/** What Deck Shelves asks a data provider for. Entity ids are app ids in decimal for `game` and
 *  `local` for `device`. */
export interface DataQuery {
  /** Whether the entities are games or the device. */
  scope: FieldScope;
  /** The entities to answer for. */
  entities: ReadonlyArray<string>;
  /** The ids of the fields asked, all of this provider's. */
  fields: ReadonlyArray<string>;
  /** The signed-in account, opaque, when a field asked depends on it; null otherwise. */
  account: unknown;
  /** Rises each time Deck Shelves invalidates some of the provider's values. */
  revision: number;
}

/** One field of one entity. A known value is a flag for `boolean`; a number for `number`,
 *  `percentage` and `duration`, in the field's unit; text for `string` and `enum`; a day as
 *  `YYYY-MM-DD` for `date`; milliseconds since the epoch for `datetime`; distinct texts for `set`.
 *  `false`, `0`, `""` and `[]` are known values. */
export type DataCell =
  | { known: true; value: boolean | number | string | ReadonlyArray<string> }
  | { known: false; value?: undefined };

/** A data provider's answer to a query. */
export interface DataEnvelope {
  /** By entity id, then field id. */
  cells: Readonly<Record<string, Readonly<Record<string, DataCell>>>>;
  /** False when a cell asked for is missing; Deck Shelves reads it as unknown. */
  complete: boolean;
  /** True when the provider could not reach its source. The answer is kept as any other: name its
   *  values through `subscribe` once the source is back. */
  offline?: boolean;
}

/** The values that changed: a list left out means all of them. */
export interface DataChange {
  /** The entity ids whose values changed. */
  entities?: ReadonlyArray<string>;
  /** The field ids whose values changed. */
  fields?: ReadonlyArray<string>;
}

type Constant = boolean | number | string | ReadonlyArray<string> | ReadonlyArray<number>;

/** A value read from the stored condition's options. */
export interface AliasOption {
  /** The name of the stored option. */
  option: string;
  /** Stands for a missing option, and for a stored value of another kind than it. */
  default?: Constant;
  /** From the option's values, as text, to the field's; a list is read member by member. A value
   *  the table does not name leaves the stored condition unread. */
  map?: Readonly<Record<string, Constant>>;
  /** Multiplies a number. */
  times?: number;
  /** Trims a stored text, and each text of a stored list, before it is read. */
  trim?: boolean;
  /** Reads only a stored number as a number: numeric text is then of another kind. */
  strictNumbers?: boolean;
  /** Leaves out the members of a stored list that `map` does not name, instead of leaving the
   *  stored condition unread; a list left with none is unreadable. */
  dropUnmapped?: boolean;
}

/** A property of the member a group on a stored list is reading. */
export interface AliasMember {
  /** The member's property to read. */
  member: string;
}

/** A constant, a stored option, a member's property, a list of those, or the time that many
 *  seconds before now. */
export type AliasValue =
  | Constant
  | AliasOption
  | AliasMember
  | ReadonlyArray<Constant | AliasOption | AliasMember>
  | { secondsAgo: number | AliasOption };

/** A field condition whose value may come from the stored options. */
export interface AliasFieldCondition {
  /** The field's id. */
  field: string;
  /** How the field is compared with `value`. */
  operator: FieldOperator;
  /** What the field is compared with; left out for `isKnown` and `isUnknown`. */
  value?: AliasValue;
  /** Passes when the comparison fails. */
  negate?: boolean;
  /** Compares text with case when true. */
  matchCase?: boolean;
  /** False compares text without case, marks or punctuation. */
  matchMarks?: boolean;
  /** Tested in place of a value that is not known. */
  unknownAs?: Constant;
  /** The answer, before `negate`, for a value that is not known. */
  ifUnknown?: boolean;
}

/** Tests the clock in local time: the `hour` (0 to 23), the `weekday` (0 for Sunday), the
 *  `month` (1 to 12) or the `day` as `MM-DD`. `within` takes a first and a last value: hours up to
 *  the last, days through it, past midnight or the new year when the last comes first, every hour
 *  when the two hours are equal. */
export interface AliasClockCondition {
  /** What of the clock is tested. */
  clock: "hour" | "weekday" | "month" | "day";
  /** `within` takes a first and a last value; `isAnyOf` takes a list. */
  operator: "within" | "isAnyOf";
  /** What the clock is compared with. */
  value?: AliasValue;
  /** Passes when the test fails. */
  negate?: boolean;
}

interface AliasJoin {
  /** The conditions, the stored option that holds stored conditions, or one condition for each
   *  member of a stored list: the member as its value, or the value the template reads from the
   *  member's properties, the member failing when one is missing. */
  conditions:
    | ReadonlyArray<AliasCondition>
    | { option: string }
    | { option: string; each: AliasFieldCondition | AliasClockCondition };
  negate?: boolean;
}

/** All, any, a weighted share or a count of its conditions. Without conditions, `all` passes and
 *  `any` fails. A weighted group passes when the weights of the conditions that pass reach
 *  `threshold` (1 unset); each weight is 1 unset. A count group passes when the conditions that
 *  pass number from `atLeast` to `atMost`, each a whole number; a bound left unset is no bound. */
export type AliasGroup =
  | (AliasJoin & { match: "all" | "any" })
  | (AliasJoin & {
      match: "weighted";
      weights?: ReadonlyArray<number> | { option: string };
      threshold?: AliasValue;
    })
  | (AliasJoin & {
      match: "count";
      /** The fewest conditions that may pass. */
      atLeast?: AliasValue;
      /** The most conditions that may pass. */
      atMost?: AliasValue;
    });

/** The condition for the stored option's value, as text; then the one for a missing option, for
 *  an empty text or list, and for any other value. With none that applies, it passes. */
export interface AliasChoice {
  /** The stored option whose value picks the case. */
  option: string;
  /** The condition for each value of the option, as text. */
  cases?: Readonly<Record<string, AliasCondition>>;
  /** The condition for a missing option. */
  ifMissing?: AliasCondition;
  /** The condition for an empty text or list. */
  ifEmpty?: AliasCondition;
  /** The condition for any other value. */
  otherwise?: AliasCondition;
}

/** Any condition an alias is made of: on a field, on the clock, a group or a choice. */
export type AliasCondition = AliasFieldCondition | AliasClockCondition | AliasGroup | AliasChoice;

/** Reads a stored condition on `filterType` as conditions on the provider's fields, with the
 *  stored condition's options. The stored negation negates the whole condition. */
export interface FilterAlias {
  /** The id of the filter type the alias reads. */
  filterType: string;
  /** The name the editor shows for the filter type; its id when left out. A text registered under
   *  `integration_<filterType>` translates it. */
  displayName?: string;
  /** What a stored condition on the type reads as. */
  condition: AliasCondition;
  /** Whether a composite's condition on its joined result may hold this type. */
  joined?: boolean;
  /** The answer, before the stored negation, for a stored condition whose options cannot be read;
   *  without it, the condition is left unread. */
  ifUnreadable?: boolean;
  /** The options a condition on the type stores, in the order an editor shows them, with the
   *  shapes of a source's parameters: the editor draws one row for each, a condition that stores
   *  no value for one reads its `default`, and a stored value outside its option's shape reads as
   *  unreadable. A label translates under `integration_<filterType>.<name>`.
   *
   *  @since 5.1.0 */
  options?: ReadonlyArray<ShelfSourceParameter>;
  /** False keeps the type out of what the editor offers: conditions saved on it are read, named
   *  and edited as before, and no new one starts on it. Offered when left out.
   *
   *  @since 5.2.0 */
  listed?: false;
}

/** One part of a sort alias: a field's value, or whether an app passes a condition (those that
 *  pass sort after the others). Ascending unless `descending`. */
export type AliasSortPart =
  | { field: string; descending?: boolean; unknownAs?: Constant }
  | { condition: AliasCondition; descending?: boolean };

/** Orders by its parts in turn when a shelf sorts by `sortKey`; reversed alone, the whole order
 *  reverses. */
export interface SortAlias {
  /** The sort key the alias reads. */
  sortKey: string;
  /** The name the editor shows for the sort key; its id when left out. A text registered under
   *  `integration_<sortKey>` translates it. */
  displayName?: string;
  /** The parts the order is made of. */
  parts: ReadonlyArray<AliasSortPart>;
  /** The kinds of source the parts order: the shelf's source, or a composite entry's with a sort
   *  of its own, a composite's joined set counting as `composite`. On any other, the key orders
   *  by name. Every kind when left out. */
  sourceTypes?: ReadonlyArray<PublicShelfSource["type"]>;
  /** False keeps the key out of what the editor offers: a shelf that sorts by it goes on so, with
   *  its name shown. Offered when left out.
   *
   *  @since 5.2.0 */
  listed?: false;
}

/** Reads a stored visibility or trigger rule of `ruleKind` as conditions on the provider's device
 *  fields, the rule's own fields as the options; the rule's `not` negates it. A profile trigger
 *  counts the rule only while `evidence`, when given, holds. */
export interface RuleAlias {
  /** The kind of the rule the alias reads. */
  ruleKind: string;
  /** What a stored rule of the kind reads as. */
  condition: AliasCondition;
  /** Holds while a profile trigger may count the rule. */
  evidence?: AliasCondition;
}

/** Gives the values of its fields for games or the device. */
export interface DataProviderDescriptor {
  /** Holds no dot; prefixes every field id. */
  id: string;
  /** The name shown wherever the provider is listed. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** Every field the provider gives values for. */
  fields: ReadonlyArray<FieldDescriptor>;
  /** Answers every entity and field asked in one call; `signal` aborts when the answer is no
   *  longer needed. Deck Shelves keeps the answer, unknown values included, and asks only for what
   *  it does not hold, what is past its `maxAge` and what `subscribe` named. */
  resolve(query: DataQuery, signal: AbortSignal): Promise<DataEnvelope>;
  /** Tells Deck Shelves which values to ask for again. The shelves on show that read them resolve
   *  again on their own, with no refresh call. */
  subscribe?(onChange: (change: DataChange) => void): Unsubscribe;
  /** Filter types, sort keys and rule kinds read as conditions and sorts on the provider's
   *  fields. */
  aliases?: ReadonlyArray<FilterAlias | SortAlias | RuleAlias>;
}

export interface DataApi {
  registerDataProvider(d: DataProviderDescriptor): Unsubscribe;
  getRegisteredDataProviders(): ReadonlyArray<Listed<DataProviderDescriptor>>;
}
