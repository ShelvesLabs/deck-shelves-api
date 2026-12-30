// Translations from external integrations.

import type { Unsubscribe } from "./common";

export interface I18nApi {
  /** Merges translations into a locale without overwriting built-in keys. Prefix your keys
   *  (`acme.*`) so plugins don't collide. Returns the call that takes them back out; they also
   *  go when the mount ends.
   *
   *  The returned cancel is new in 5.1.0: on 5.0, the call returns nothing. */
  registerTranslations(locale: string, dict: Record<string, string>): Unsubscribe;
}
