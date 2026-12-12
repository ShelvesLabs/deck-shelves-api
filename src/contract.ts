// The public API composed from one member group per concern, the integration, the runtime
// global and the client's error types.

import type { AssetsApi } from "./assets";
import type { CatalogsApi } from "./catalogs";
import type { DataApi } from "./data";
import type { FiltersApi } from "./filters";
import type { FocusApi } from "./focus";
import type { HistoryApi } from "./history";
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
    I18nApi,
    DataApi,
    HistoryApi {
  /** The contract's major, equal to the package's. Within an accepted range, feature-detect the
   *  members newer than its lower bound. */
  readonly version: 5;
}

export interface DeckShelvesIntegration {
  /** Names the integration in diagnostics; one name stands at a time. */
  name: string;
  /** Shown in diagnostics only. */
  version?: string;
  /** The contract versions the integration works with, such as ">=5.0.0 <6.0.0": comparators
   *  `>=`, `>`, `<=`, `<` or `=` with full versions, joined by spaces, and sets joined by `||`.
   *  Deck Shelves mounts it only when its contract version is in range. `register` fills in its
   *  own when this is left out. */
  apiRange?: string;
  /** Called each time Deck Shelves starts with the integration accepted, with an API that
   *  belongs to this mount. If it throws or rejects, what it registered is released. */
  onMount(api: DeckShelvesPublicAPI): void | Promise<void>;
  /** Called when the mount ends, on cancel or when Deck Shelves unloads; everything registered
   *  through the mount's API is released after it, and that API does nothing from then on. */
  onUnmount?(): void | Promise<void>;
}

/** The runtime global `deckShelves` that Deck Shelves installs. */
export interface DeckShelvesGlobal {
  /** The contract's major. */
  readonly version: number;
  /** The contract's version, such as "5.0.0". */
  readonly contractVersion: string;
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
