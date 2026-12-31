// The public API composed from one member group per concern, the integration, the runtime
// global and the client's error types.

import type { AssetsApi } from "./assets";
import type { CapabilitiesApi } from "./capabilities";
import type { CatalogsApi } from "./catalogs";
import type { DataApi } from "./data";
import type { ExplanationsApi } from "./explanations";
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

/** Everything an integration can register with and read from Deck Shelves. It is the `api` an
 *  integration's `onMount` receives, and it belongs to that mount: what the mount registers is
 *  released when the mount ends. Listeners it takes (`subscribe...`) return their cancel.
 *
 *  @example
 *  ```ts
 *  register({
 *    name: "my-plugin",
 *    apiRange: ">=5.0.0 <6.0.0",
 *    onMount(api) {
 *      api.registerShelfSource({ id: "my-plugin/picks", label: "Picks", resolve: () => [220, 620] });
 *      api.subscribeShelves((shelves) => console.log(shelves.length));
 *    },
 *  });
 *  ```
 */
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
    HistoryApi,
    CapabilitiesApi,
    ExplanationsApi {
  /** The contract's major, equal to the package's. Within an accepted range, feature-detect the
   *  members newer than its lower bound. */
  readonly version: 5;
}

/** What a plugin hands to `register`: its name, the contract versions it supports and the code
 *  that runs while Deck Shelves is loaded.
 *
 *  @example
 *  ```ts
 *  const integration: DeckShelvesIntegration = {
 *    name: "my-plugin",
 *    apiRange: ">=5.0.0 <6.0.0",
 *    onMount(api) {
 *      api.registerSearchProvider({ id: "my-plugin", displayName: "Mine", search: () => [] });
 *    },
 *  };
 *  ```
 */
export interface DeckShelvesIntegration {
  /** Names the integration in diagnostics; one name stands at a time. */
  name: string;
  /** The name Deck Shelves shows for the plugin, and the one `getIntegrations` and
   *  `subscribeIntegrations` give; `name` when left out. A text registered under
   *  `integration_<name>` translates it.
   *
   *  @since 5.2.0 */
  displayName?: string;
  /** Shown in diagnostics only. */
  version?: string;
  /** The contract versions the integration works with, such as ">=5.0.0 <6.0.0": comparators
   *  `>=`, `>`, `<=`, `<` or `=` with full versions, joined by spaces, and sets joined by `||`.
   *  Deck Shelves mounts it only when its contract version is in range. When this is left out,
   *  `register` fills in its own, which starts at this package's version and so leaves the earlier
   *  contracts out: declare it.
   *
   *  A pre-release contract, such as `5.1.0-rc.1`, is in range only when the range names a
   *  pre-release of the same version, as `>=5.1.0-0 <6.0.0` does. */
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
  /** The API of the running contract. */
  readonly api: DeckShelvesPublicAPI;
  /** Registers an integration with Deck Shelves now; returns its cancel. Plugins use the
   *  package's `register`, which also covers the time before Deck Shelves loads. */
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
