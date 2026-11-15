// The public API composed from one member group per feature, the integration, the runtime
// global and the client's error types.

import type { AssetsApi } from "./assets";
import type { CatalogsApi } from "./catalogs";
import type { FiltersApi } from "./filters";
import type { FocusApi } from "./focus";
import type { I18nApi } from "./i18n";
import type { ImportExportApi } from "./import-export";
import type { IntegrationsApi } from "./integrations";
import type { ProfilesApi } from "./profiles";
import type { ProvidersApi } from "./providers";
import type { SearchApi } from "./search";
import type { SettingsApi } from "./settings";
import type { ShelvesApi } from "./shelves";
import type { SideMenuApi } from "./side-menu";
import type { SortingApi } from "./sorting";
import type { Unsubscribe } from "./common";

export interface DeckShelvesPublicAPI
  extends ShelvesApi,
    FiltersApi,
    SortingApi,
    ImportExportApi,
    CatalogsApi,
    FocusApi,
    AssetsApi,
    ProfilesApi,
    IntegrationsApi,
    SettingsApi,
    SearchApi,
    SideMenuApi,
    ProvidersApi,
    I18nApi {
  /** Contract version, equal to the package's major version. Only a breaking
   *  change bumps it; consumers feature-detect members added within it. */
  readonly version: 5;
}

export interface DeckShelvesIntegration {
  /** Names the integration in diagnostics and on hot reload. */
  name: string;
  /** Semver, shown in diagnostics only. */
  version?: string;
  /** Called once the integration is registered, with the live API. */
  onMount(api: DeckShelvesPublicAPI): void | Promise<void>;
  /** Called on unload or unregister; drop cached API references here. A returned promise holds
   *  the next install until it settles. */
  onUnmount?(): void | Promise<void>;
}

/** The runtime global `window.deckShelves` the plugin installs. */
export interface DeckShelvesGlobal {
  readonly version: number;
  readonly api: DeckShelvesPublicAPI;
  register(integration: DeckShelvesIntegration): Unsubscribe;
}

/** An error the client isolated, for logs: a plugin that tells the user picks its own text by
 *  `code`. */
export interface DeckShelvesClientError {
  /** `register-failed`: registering a queued integration on the ready event;
   *  `unregister-failed`: the live unsubscribe of a canceled queued integration;
   *  `callback-failed`: a ready or teardown callback. */
  readonly code: "register-failed" | "unregister-failed" | "callback-failed";
  /** The error's message or the thrown value as text; empty when neither can be read. */
  readonly message: string;
}

/** The optional last argument of `register`, `onReady` and `onTeardown`. */
export interface DeckShelvesClientOptions {
  /** Hears each error the client isolates for this call; on the direct path of `register` the
   *  error is thrown instead. */
  onError?: (error: DeckShelvesClientError) => void;
}
