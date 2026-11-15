// Translations from external integrations.

export interface I18nApi {
  /** Merges translations into a locale without overwriting built-in keys. Prefix your keys
   *  (`acme.*`) so plugins don't collide. */
  registerTranslations(locale: string, dict: Record<string, string>): void;
}
