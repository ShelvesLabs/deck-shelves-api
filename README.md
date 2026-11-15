# @deck-shelves/api

<div align="center">

<p>
  <img src="assets/logo.svg" alt="@deck-shelves/api" width="352">
</p>

[![CI](https://github.com/shelveslabs/deck-shelves-api/actions/workflows/ci.yml/badge.svg)](https://github.com/shelveslabs/deck-shelves-api/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/@deck-shelves/api?logo=npm&color=cb3837)](https://www.npmjs.com/package/@deck-shelves/api)

</div>

TypeScript API for integrating with [Deck Shelves](https://github.com/santojon/Deck-Shelves), the plugin that adds configurable shelves to the Steam Deck home screen.

Plugins register shelf sources, filters, sort options, import and export handlers, search and side-menu entries and several kinds of providers; Deck Shelves treats them as its own. They can also read profiles, integrations, the settings and the environment, and follow Deck Shelves loading and unloading.

## Install

```bash
pnpm add @deck-shelves/api   # or npm install / yarn add
```

The package has no runtime dependencies and ships ESM and CJS builds, each with its type declarations.

## Quick start

```ts
import { register } from "@deck-shelves/api";

const off = register({
  name: "my-plugin",
  version: "1.0.0",
  onMount(api) {
    api.registerShelfSource({
      id: "my-plugin/recently-rated",
      label: "Recently rated",
      async resolve(limit) {
        const data = await fetch("/api/my-plugin/ratings").then((r) => r.json());
        return data.appids.slice(0, limit);
      },
    });

    api.subscribeFocusedCard((info) => {
      if (info) console.log("focused", info.appid, "on shelf", info.shelfId);
    });
  },
  onUnmount() {
    // The api passed to onMount is stale from here on.
  },
});

// Call off() when your plugin unloads.
```

`register` works whether Deck Shelves loaded before or after your module: if it is not there yet, the integration waits in a queue and is registered on the `deck-shelves:ready` event. `off()` cancels it in either case.

## Errors

Errors the client catches, so they cannot break the renderer or another plugin, are silent unless you pass `onError`:

```ts
import { onTeardown, register } from "@deck-shelves/api";

const off = register(integration, {
  onError(error) {
    // error.code: "register-failed" | "unregister-failed" | "callback-failed"
    console.warn(`[my-plugin] ${error.code}: ${error.message}`);
  },
});

onTeardown(cleanup, { onError: (error) => console.warn(error.code, error.message) });
```

The message is for logs; pick your own text by `code` if you show something to the user. When Deck Shelves is already loaded, `register` throws its error to you instead.

## API

| Surface                | Method                              | Snapshot                  | Subscribe                  |
| ---------------------- | ----------------------------------- | ------------------------- | -------------------------- |
| Regular shelf sources  | `registerShelfSource`               | `getShelves`              | `subscribeShelves`         |
| Smart shelf sources    | `registerSmartShelfSource`          | `getSmartShelves`         | `subscribeSmartShelves`    |
| Context-aware shelf sources | `registerContextAwareShelfSource` | `getRegisteredContextAwareShelfSources` | —          |
| Filter types           | `registerFilterType`                | `getRegisteredFilterTypes`| —                          |
| Sort options           | `registerSortOption`                | `getRegisteredSortOptions`| —                          |
| Import / Export types  | `registerImportType` / `registerExportType` | `getRegisteredImportTypes` | —                  |
| Saved filters          | `registerSavedFilter`               | `getSavedFilters`         | `subscribeSavedFilters`    |
| Search providers  | `registerSearchProvider`            | `getRegisteredSearchProviders` | —                     |
| Side-menu entries | `registerSideMenuProvider`          | `getRegisteredSideMenuProviders` | —                   |
| Context providers | `registerContextProvider`           | `getRegisteredContextProviders` | —                    |
| Widget providers  | `registerWidgetProvider`            | `getRegisteredWidgetProviders`  | —                    |
| Shelf renderers   | `registerShelfRenderer`             | `getRegisteredShelfRenderers`   | —                    |
| Metadata providers| `registerMetadataProvider`          | `getRegisteredMetadataProviders`| —                    |
| Statistics providers   | `registerStatisticsProvider`        | `getRegisteredStatisticsProviders` | —                 |
| Recommendation providers | `registerRecommendationProvider`  | `getRegisteredRecommendationProviders` | —             |
| Profiles               | —                                   | `getProfiles` / `getActiveProfile` | `subscribeProfiles`  |
| Integrations           | —                                   | `getIntegrations`         | `subscribeIntegrations`    |
| Settings snapshot      | —                                   | `getSettingsSnapshot`     | `subscribeSettingsSnapshot`|
| Focus tracking         | —                                   | `getFocusedCard`          | `subscribeFocusedCard`     |
| Manual shelf refresh   | `refreshShelf(shelfId)`             | —                         | —                          |
| Asset URLs             | `getAssetUrls(appid, type)`         | —                         | —                          |
| Built-in catalogs    | `listTriggerCatalog` / `listShelfTemplates` / `listShortcuts` / `listKeyboardShortcuts` | — | — |
| Environment probes     | `getEnvironment` (incl. `.os`) | — | —              |
| Lifecycle helpers      | `onReady(cb)` / `onTeardown(cb)` (package exports), each with an optional `{ onError }` | — | —      |

The full surface is `DeckShelvesPublicAPI` in `src/contract.ts`. A context-aware source's `resolve` also gets the focused game and an `AbortSignal`, and Deck Shelves refreshes and cancels it as the focus moves. For short-lived scripts, `getApi()` and `isReady()` read the live API directly.

`api.version` (currently `5`) changes only on a breaking change; members added within a version are feature-detected.

## Development

```bash
pnpm install
pnpm check   # format and lint, typecheck, tests
pnpm build
```

Contributing, releases and security reports follow the organization's [defaults](https://github.com/shelveslabs/.github); issues with the plugin itself belong in the plugin's repository.

## License

[MIT](LICENSE) © [santojon](https://github.com/santojon)
