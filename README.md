# @deck-shelves/api

<div align="center">

<p>
  <img src="assets/logo.svg" alt="@deck-shelves/api" width="352">
</p>

[![CI](https://github.com/shelveslabs/deck-shelves-api/actions/workflows/ci.yml/badge.svg)](https://github.com/shelveslabs/deck-shelves-api/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/@deck-shelves/api?logo=npm&color=cb3837)](https://www.npmjs.com/package/@deck-shelves/api)
[![Types](https://img.shields.io/npm/types/@deck-shelves/api?logo=typescript&logoColor=white)](src/types.ts)
[![License](https://img.shields.io/npm/l/@deck-shelves/api?color=blue)](LICENSE)

</div>

TypeScript API for integrating with [Deck Shelves](https://github.com/santojon/Deck-Shelves), the plugin that adds configurable shelves to the Steam Deck home screen.

Plugins register shelf sources, data providers with typed fields, order providers, saved filters, import and export handlers, search and side-menu entries, statistics and recommendation providers, and history providers that answer questions about a period. Deck Shelves filters and sorts on the fields itself, asking a provider for many games in one call, so stored shelves never hold plugin code. Plugins can also read the shelves, profiles, integrations, settings and environment, and follow Deck Shelves loading and unloading.

## Install

```bash
pnpm add @deck-shelves/api   # or npm install / yarn add
```

Coming from 4.x, read [MIGRATING.md](MIGRATING.md) first.

The package has no runtime dependencies and ships ESM and CJS builds, each with its type declarations.

## Quick start

```ts
import { type DataCell, register } from "@deck-shelves/api";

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

    api.registerDataProvider({
      id: "club",
      displayName: "Game club",
      fields: [
        {
          id: "club.place",
          scope: "game",
          type: "number",
          displayName: "Club place",
          uses: ["filter", "sort"],
          dependsOnAccount: false,
        },
      ],
      async resolve(query, signal) {
        const places = await fetchPlaces(query.entities, signal); // app id -> place on the list
        const cells: Record<string, Record<string, DataCell>> = {};
        for (const id of query.entities) {
          const place = places[id];
          cells[id] = {
            "club.place": place === undefined ? { known: false } : { known: true, value: place },
          };
        }
        return { cells, complete: true };
      },
    });
  },
  onUnmount() {
    // The api passed to onMount does nothing from here on.
  },
});

// Call off() when your plugin unloads.
```

The user can then keep a shelf of the games in the club's first ten places, or sort a shelf by `club.place`. `register` works whether Deck Shelves loaded before or after your module: if it is not there yet, the integration waits in a queue and is registered on the `deck-shelves:ready` event. `off()` cancels it in either case.

## Versions

The contract is versioned apart from Deck Shelves: an additive change raises its minor, a breaking one its major. An integration states the contract versions it works with in `apiRange`, such as `">=5.0.0 <6.0.0"`, and Deck Shelves mounts it only when its own contract version is in range; one out of range is listed as refused in its diagnostics, with nothing registered. A pre-release contract, such as `5.1.0-rc.1`, is in range only when the range names a pre-release of the same version, as `>=5.1.0-0 <6.0.0` does. Without an `apiRange`, `register` fills in this package's: from its version up to the next major. A range is sets of comparators joined by `||`, the comparators of a set separated by spaces, each `>=`, `>`, `<=`, `<`, `=` or no operator before a version, a space after the operator allowed; a version may start with `v`, and its build metadata is ignored. Inside the range, feature-detect members newer than its lower bound. `getEnvironment()` gives the running contract's `contractVersion`.

## Migrating from 4.x

Version 4.x is the contract of Deck Shelves 3.4.x and stays on npm. [MIGRATING.md](MIGRATING.md) lists what stays, changes and goes in 5.0, shows how to turn filter types and sort options into aliases over fields, and how one build runs on both lines. It ends with what 5.1 adds to 5.0, which changes nothing for a plugin built for 5.0.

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

| Surface | Register | Read | Subscribe |
| --- | --- | --- | --- |
| Shelf sources | `registerShelfSource`, `registerSmartShelfSource`, `registerContextAwareShelfSource` | `getRegisteredSources`, `getRegisteredSmartSources`, `getRegisteredContextAwareShelfSources` | — |
| Shelves | — | `getShelves`, `getSmartShelves`, `getShelfResult(shelfId, page)`, `refreshShelf(shelfId)`, `refreshShelfSource(sourceId)` | `subscribeShelves`, `subscribeSmartShelves`, `subscribeShelfResult` |
| Data providers | `registerDataProvider` | `getRegisteredDataProviders` | — |
| Order providers | `registerOrderProvider` | `getRegisteredOrderProviders` | — |
| Saved filters | `registerSavedFilter` | `getSavedFilters`, `getSavedSmartFilters` | `subscribeSavedFilters` |
| Import and export | `registerImportType`, `registerExportHandler`, `registerImportHandler` | `getRegisteredImportTypes`, `getRegisteredImportTypesForTarget`, `getRegisteredExportHandlers`, `getRegisteredImportHandlers` | — |
| Search | `registerSearchProvider` | `getRegisteredSearchProviders` | — |
| Side menu | `registerSideMenuProvider` | `getRegisteredSideMenuProviders` | — |
| Statistics, recommendations | `registerStatisticsProvider`, `registerRecommendationProvider` | `getRegisteredStatisticsProviders`, `getRegisteredRecommendationProviders` | a statistics provider's own `subscribe` |
| History providers | `registerHistoryProvider` | `getRegisteredHistoryProviders` | — |
| Context, widgets, shelf renderers, badges | `registerContextProvider`, `registerWidgetProvider`, `registerShelfRenderer`, `registerBadgeProvider` | `getRegisteredContextProviders`, `getRegisteredWidgetProviders`, `getRegisteredShelfRenderers`, `getRegisteredBadgeProviders` | a widget's `data` stream |
| Translations | `registerTranslations(locale, dict)`, which returns its removal | — | — |
| Focus | — | `getFocusedCard` | `subscribeFocusedCard` |
| Asset URLs | — | `getAssetUrls(appid, type)` | — |
| Profiles, integrations | — | `getProfiles`, `getActiveProfile`, `getIntegrations` | `subscribeProfiles`, `subscribeIntegrations` |
| Settings, environment, capabilities | — | `getSettingsSnapshot`, `getEnvironment`, `getCapabilities` | `subscribeSettingsSnapshot` |
| Explanations | — | `explainShelfGame(shelfId, appid)` | — |
| Built-in catalogs | — | `listTriggerCatalog`, `listShelfTemplates`, `listShortcuts`, `listKeyboardShortcuts` | — |

The full surface is `DeckShelvesPublicAPI`. A condition is a filter condition (`{ filter, options }`), a field condition (`{ field, operator, value }`, with the operators of the field's type in `FieldOperators`) or a group of them; a sort key is one an alias defines, a field offered for sorts, an order provider's id, or `manual`, `random` or `source_order`. A data provider's `aliases` say, as data, how a filter type reads as conditions on its fields (`FilterAlias`), how a sort key orders by them (`SortAlias`) and how a visibility or trigger rule kind reads as conditions on its device fields and the clock (`RuleAlias`); a filter or sort alias may carry a `displayName`, which the editor shows in place of its id. A group in an alias (`AliasGroup`) passes when all, any, a weighted share or a count of its conditions pass: `{ match: "count", atLeast: 2, conditions }` over three conditions is at least two of three. Deck Shelves' own filter types, sort keys and rule kinds are aliases of the same shapes, and a plugin's earlier filter types become aliases too. A history provider declares its metrics (a count, a duration, a ratio, a ranking, a series or a distribution, each with the account scopes it answers) and answers a `PeriodQuery`, a half-open span in milliseconds since the epoch with an IANA time zone, with a `HistoryResult` per metric: `known` or `partial` with a value of the metric's kind and the spans it covers, or `unknown`, `unavailable` or `error` without one. Deck Shelves' own history is a provider of the same shape. A metric's `semantic` names an official meaning, one of `OFFICIAL_SEMANTICS`, such as `play.sessions`: the yearly recap shows a plugin's metric only when it names one ([the list](MIGRATING.md#official-semantics)). A shelf's result (`PublicShelfResult`) is what the shelf shows now: its app ids in order, a page at a time, with a state, the count, the total when the source tells it and a revision that changes with them; `getShelfResult` reads the one Deck Shelves holds, and `subscribeShelfResult` keeps the shelf resolved and follows it. `refreshShelfSource` tells Deck Shelves that a source the plugin registered has other games now. A plain or context-aware source may declare `parameters` (`ShelfSourceParameter`: a flag, a number in a range, one of a list of values, text, or several of a list), which the user sets on each shelf over it: they are data, Deck Shelves draws their rows in the editor and the plugin draws nothing, and on contract 5.1 `resolve` receives a value for each one, the one kept with the shelf when it fits, else the default. The three members of a result and a refresh, the `unlimited` flag of a shelf and of a smart shelf, the parameters and the `OFFICIAL_SEMANTICS` list are new in 5.1: when your range starts at 5.0, feature-detect the members and expect a `resolve` without `params`. Each entry a `getRegistered*` read lists carries `owner`, the name of the integration that registered it, or `deck-shelves` for Deck Shelves' own, and each integration `getIntegrations` lists carries a `status`: `ready`, `failing` or `absent`. `getCapabilities()` tells what this Deck Shelves does with each kind of provider, which of the 5.1 features it acts on and which semantics its recap reads; `explainShelfGame` tells, when asked, each stage of a shelf's resolution a game met and the conditions it read, with their answers. A statistics provider may `subscribe` Deck Shelves to its changes, and `registerTranslations` returns the call that takes its texts back out; they also go when the mount ends. These, the badge providers, a widget's `data`, `sizes`, `places`, `summary`, `action` and `isEmpty`, the shelf it is drawn in and its rule lists in `WidgetContext` (`PublicRuleList`, the lists a shelf has), a filter alias's `options`, a recommendation's `provenance` and `confidence`, and the `play.longestSession`, `play.averageSession` and `play.monthlyTime` semantics are new in 5.1. Deck Shelves draws a badge provider's badges on the cards on show, up to two a card; draws a row in the condition editor for each of a filter alias's `options`; and joins the recommendation providers' games in its built-in Recommended source, the highest score first, without the ones the user put off with "Not now", saying why on the focused card, in the game menu and in the hero where the user turned that on. Context providers, widgets and shelf renderers are registered and listed, and have no effect yet. Besides `register`, the package exports `onReady(cb)` and `onTeardown(cb)`, each with an optional `{ onError }`, and `getApi()` and `isReady()` for short-lived scripts.

## Testing an integration

`@deck-shelves/api/testing` checks an integration as Deck Shelves would mount it, in a unit test and with no Deck Shelves loaded:

```ts
import { checkIntegration } from "@deck-shelves/api/testing";

const report = await checkIntegration(integration);
expect(report.problems).toEqual([]);
```

It reports a range Deck Shelves refuses, a mount or unmount that throws or does not settle, ids that are empty, repeated or outside the plugin's own, calls after the end, and a second mount that registers other ids. `createStandInApi` gives the stand-in API it mounts on.

## Development

```bash
pnpm install
pnpm check   # format and lint, typecheck, tests
pnpm build
pnpm check:pack   # package lint, type resolution and the built files
```

Contributing, releases and security reports follow the organization's [defaults](https://github.com/shelveslabs/.github); issues with the plugin itself belong in the plugin's repository.

## License

[MIT](LICENSE) © [santojon](https://github.com/santojon)

## About

Part of [Deck Shelves](https://github.com/santojon/Deck-Shelves).
