// Translations from external integrations.

import type { Unsubscribe } from "./common";

export interface I18nApi {
  /** Merges translations into a locale without overwriting built-in keys. The keys that name what
   *  a plugin registers start with `integration_`, and the README lists them under "Names in the
   *  user's language". Returns the call that takes the texts back out; they also go when the mount
   *  ends.
   *
   *  The returned cancel is new in 5.1.0: on 5.0, the call returns nothing. */
  registerTranslations(locale: string, dict: Record<string, string>): Unsubscribe;
}
