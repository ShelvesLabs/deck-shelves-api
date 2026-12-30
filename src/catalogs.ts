// Built-in catalogs: discover what Deck Shelves ships.

import type { PublicShelfSource } from "./shelves";

/** A built-in visibility / profile-trigger rule kind (see `listTriggerCatalog`). */
export interface PublicTriggerKind {
  /** Rule kind id, e.g. "battery", "weekend", "gameRunning". */
  kind: string;
  /** Category id: "time" | "session" | "power" | "connectivity" | "display" | "perf" | "peripherals". */
  category: string;
  /** i18n key for the category label. */
  categoryTitleKey: string;
  /** Default params seeded when the rule is added. */
  defaults?: Readonly<Record<string, unknown>>;
  /** Whether the rule can be negated. */
  invertible: boolean;
}

/** A rule as a shelf stores it in a rule list: its kind, the kind's own options, and `not` for
 *  the inverse. Among the built-in kinds, `docked` holds with an external display and charging
 *  at once, and `lowStorage` with the free space of the library's drive at most `below` percent
 *  (10 by default). Before the reading each needs, it does not hold, its inverse does, and
 *  neither counts as a profile trigger.
 *
 *  @since 5.1.0 */
export interface PublicRule {
  /** A kind from `listTriggerCatalog`, or one a plugin's `RuleAlias` defines. */
  kind: string;
  /** Holds when the kind does not. */
  not?: boolean;
  readonly [option: string]: unknown;
}

/** When a shelf or a widget shows, comes first or collapses: its rules, joined by `all` or
 *  `any`.
 *
 *  @since 5.1.0 */
export interface PublicRuleList {
  mode: "all" | "any";
  rules: ReadonlyArray<PublicRule>;
}

/** A built-in shelf template (see `listShelfTemplates`). */
export interface PublicShelfTemplate {
  /** Template id. */
  id: string;
  /** i18n key for the template title. */
  titleKey: string;
  /** "status" | "time" | "platform" | "online". */
  category: string;
  /** Whether the template needs the online features. */
  requiresOnline: boolean;
  /** The sort key a shelf made from it starts with. */
  defaultSort?: string;
  /** The source a shelf made from it gets. */
  source: PublicShelfSource;
}

/** A built-in gamepad shortcut / button binding (see `listShortcuts`). */
export interface PublicShortcut {
  /** Action id, e.g. "navSearch", "cardQuickLaunch". */
  action: string;
  /** Default combo, e.g. "L1+R1", "DPAD_RIGHT+DPAD_RIGHT"; null if unbound. */
  defaultCombo: string | null;
  /** Current user-configured combo (falls back to the default). */
  combo: string | null;
}

/** A built-in action's keyboard shortcut, a slot apart from its gamepad one (see
 *  `listKeyboardShortcuts`). Unbound by default. */
export interface PublicKeyboardShortcut {
  /** Action id, from the same set as `PublicShortcut.action`. */
  action: string;
  /** Current combo, e.g. "KeyF", "ControlLeft+KeyF", "KeyS+KeyS" (double tap); null if
   *  unbound. */
  combo: string | null;
}

export interface CatalogsApi {
  /** Every built-in visibility and profile-trigger rule kind. */
  listTriggerCatalog(): ReadonlyArray<PublicTriggerKind>;
  /** Every built-in shelf template (status / time / platform / online). */
  listShelfTemplates(): ReadonlyArray<PublicShelfTemplate>;
  /** Every built-in gamepad shortcut, with its default and current combo. */
  listShortcuts(): ReadonlyArray<PublicShortcut>;
  /** Every built-in action's independent keyboard shortcut, if bound. */
  listKeyboardShortcuts(): ReadonlyArray<PublicKeyboardShortcut>;
}
