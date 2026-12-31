# Migrating from 4.x

Version 5.0 is the contract of Deck Shelves 3.5. A plugin now gives its data as typed fields, and
Deck Shelves filters and sorts on them itself, so filter types and sort options that ran plugin code
are gone. The 4.x package stays on [npm](https://www.npmjs.com/package/@deck-shelves/api/v/4.1.1),
and Deck Shelves 3.4.x is the last line on contract 4.

## What stays the same

Most of the API: shelf sources, the shelf, profile and settings reads, import and export, search,
the side menu, statistics, focus, asset URLs and translations. A plugin that uses nothing the
tables below list as changed or removed installs version 5, declares `apiRange: ">=5.0.0 <6.0.0"`
and is done.

## Versions and `apiRange`

Deck Shelves 3.5 mounts an integration only when its `apiRange` accepts the running contract
version; one it refuses is listed in its diagnostics with the reason, and nothing of it is
registered. Deck Shelves 3.4.x does not read `apiRange`: it mounts every integration with API 4.

- Left out, `apiRange` is filled in by `register`: from the package's contract version up to the
  next major. That leaves the earlier contracts out, so declare the range:
  `apiRange: ">=5.0.0 <6.0.0"` takes every 5.x.
- The 4.x client hands no range, so Deck Shelves 3.5 refuses what it registers.
- A pre-release contract, such as `5.1.0-rc.1`, satisfies only a range that names a pre-release
  of the same version: `>=5.1.0-0 <6.0.0` does, and so does the range a pre-release client fills
  in; `>=5.1.0 <6.0.0` does not.
- A range is sets of comparators joined by `||`, the comparators of a set separated by spaces:
  `>=`, `>`, `<=`, `<`, `=` or no operator (`=`) before a version, with or without a space
  between. A version may start with `v`; its build metadata is ignored.
- Inside the range, feature-detect what is newer than its lower bound.
  `getEnvironment().contractVersion` gives the running version.

One build can run on both lines. Register through this package and pick the API by `api.version`:

```ts
import { register } from "@deck-shelves/api";
import type { DeckShelvesPublicAPI as Api4 } from "deck-shelves-api-4";

register({
  name: "my-plugin",
  apiRange: ">=4.0.0 <5.0.0 || >=5.0.0 <6.0.0",
  onMount(api) {
    const major: number = api.version;
    if (major === 4) mountOn4(api as unknown as Api4);
    else mountOn5(api);
  },
});
```

`deck-shelves-api-4` is the 4.x package under another name, for its types:
`pnpm add -D deck-shelves-api-4@npm:@deck-shelves/api@^4.1.1`. A type-only import adds nothing to
the bundle. Deck Shelves 3.4.x mounts the integration whatever the range says; naming both majors
states what the build supports.

## Equivalence table

Every member and type of 4.1.1, by what it is in 5.0.

### Unchanged

Code written against these compiles and behaves as before. Every descriptor's `version` also takes
text.

| 4.x | Notes |
| --- | --- |
| `register`, `onReady`, `onTeardown` | Each takes an optional last `{ onError }`; `register` fills in `apiRange` |
| `getApi`, `isReady`, `Unsubscribe` | |
| `DeckShelvesIntegration` | Adds `apiRange` |
| `DeckShelvesGlobal`, `EnvironmentInfo` | Add `contractVersion`; the major they report is 5 |
| `registerShelfSource`, `registerSmartShelfSource`, `registerContextAwareShelfSource`, `getRegisteredSources`, `getRegisteredSmartSources`, `getRegisteredContextAwareShelfSources`, `ExternalShelfSourceDescriptor`, `ContextAwareShelfSourceDescriptor`, `ShelfResolveContext` | |
| `SmartShelfSourceDescriptor` | `resolve` also gets the resolve context; adds `defaultWindows` |
| `getShelves`, `getSmartShelves`, `subscribeShelves`, `subscribeSmartShelves`, `refreshShelf` | Sources as `PublicShelfSource` below |
| `PublicShelf`, `PublicSmartShelf` | Add `sortReverse`; a smart shelf's `smartParams` hold numbers |
| `registerSavedFilter`, `getSavedFilters`, `getSavedSmartFilters`, `subscribeSavedFilters` | Saved filters as below |
| `registerImportType`, `getRegisteredImportTypes`, `getRegisteredImportTypesForTarget`, `registerExportHandler`, `registerImportHandler`, `getRegisteredExportHandlers`, `getRegisteredImportHandlers`, `ImportTarget`, `ExternalImportTypeDescriptor`, `ExportHandlerDescriptor`, `ImportHandlerDescriptor`, `ParsedImport` | |
| `listTriggerCatalog`, `listShelfTemplates`, `listShortcuts`, `listKeyboardShortcuts`, `PublicTriggerKind`, `PublicShelfTemplate`, `PublicShortcut`, `PublicKeyboardShortcut` | A template's `source` as `PublicShelfSource` below |
| `getFocusedCard`, `subscribeFocusedCard`, `FocusedCardInfo` | |
| `getAssetUrls`, `AssetType` | |
| `getProfiles`, `getActiveProfile`, `subscribeProfiles`, `PublicProfile` | |
| `getIntegrations`, `subscribeIntegrations`, `IntegrationInfo` | |
| `getSettingsSnapshot`, `subscribeSettingsSnapshot`, `getEnvironment` | The snapshot as `PublicSettingsSnapshot` below |
| `registerSearchProvider`, `getRegisteredSearchProviders`, `SearchProviderDescriptor`, `SearchHit` | |
| `registerSideMenuProvider`, `getRegisteredSideMenuProviders`, `SideMenuProviderDescriptor`, `SideMenuContext`, `SideMenuEntry` | |
| `registerContextProvider`, `getRegisteredContextProviders`, `registerWidgetProvider`, `getRegisteredWidgetProviders`, `registerShelfRenderer`, `getRegisteredShelfRenderers`, `ContextProviderDescriptor`, `WidgetProviderDescriptor` | Kept and listed with no effect, as before; the renderer as `ShelfRendererDescriptor` below |
| `registerStatisticsProvider`, `getRegisteredStatisticsProviders`, `registerRecommendationProvider`, `getRegisteredRecommendationProviders`, `StatisticsProviderDescriptor`, `StatisticsEntry`, `RecommendationProviderDescriptor`, `RecommendationEntry` | |
| `registerTranslations` | |

### Changed

| 4.x | 5.0 |
| --- | --- |
| `DeckShelvesPublicAPI` | `version` is `5`; the members under Removed are gone and six are new |
| `PublicFilterItem`: `{ type, params, inverted }` | `PublicFilterCondition`: `{ filter, options, negate }` |
| `PublicFilterGroup`: `{ mode: "and" \| "or", items }` | `PublicConditionGroup`: `{ match: "all" \| "any", conditions, negate }`, with any `PublicCondition` inside |
| `PublicShelfSource` | A filter source holds `condition` in place of `group`; a smart source's `smartParams` hold numbers; each source of a composite may carry its own `sort`, `sortReverse`, `limit` and `manualOrder`, and the composite a `postFilter` |
| `PublicSavedFilter` | `condition` in place of `group` |
| `PublicSavedSmartFilter` | `condition` in place of `filterGroup` |
| `ExternalSavedFilterDescriptor` | `condition`, a `PublicCondition`, in place of `filterGroup` and `group` |
| `PublicSettingsSnapshot` | Without the toggle that forced themes from another plugin |
| `ShelfRendererDescriptor` | `virtualiseAfter` is spelled `virtualizeAfter` |

### Removed

| 4.x | In 5.0 |
| --- | --- |
| `registerFilterType`, `ExternalFilterTypeDescriptor` | Fields on a data provider (`registerDataProvider`); a `FilterAlias` keeps the conditions users saved on the type |
| `getRegisteredFilterTypes` | `getRegisteredDataProviders()`: each provider with its fields and aliases, Deck Shelves' `game` provider among them |
| `registerSortOption`, `ExternalSortOptionDescriptor` | A field offered for sorts, a `SortAlias` over fields, or an order provider (`registerOrderProvider`) |
| `getRegisteredSortOptions` | `getRegisteredDataProviders()` and `getRegisteredOrderProviders()` |
| `registerMetadataProvider`, `MetadataProviderDescriptor` | `registerDataProvider`, with typed fields |
| `getRegisteredMetadataProviders` | `getRegisteredDataProviders()` |
| `PublicAppMeta` | Nothing: plugin code gets app ids, and a plugin's own app data enters as fields |
| The check for another plugin's library tabs | Nothing |

### New in 5.0

`registerDataProvider` and `getRegisteredDataProviders`, with `DataProviderDescriptor`,
`FieldDescriptor`, `DataQuery`, `DataEnvelope`, `DataCell` and `DataChange`; `registerOrderProvider`
and `getRegisteredOrderProviders`, with `OrderProviderDescriptor`; the field condition
`PublicFieldCondition` with `FieldOperators`, `FieldOperator` and `FieldType`, and the union
`PublicCondition`; `FilterAlias`, `SortAlias` and `RuleAlias`, built from the `Alias*` shapes;
`registerHistoryProvider` and `getRegisteredHistoryProviders`, with `HistoryProviderDescriptor`,
`HistoryMetric`, `PeriodQuery`, `HistoryResult` and the shapes they use; and the client's
`DeckShelvesClientError` and `DeckShelvesClientOptions`.

A 4.x statistics provider keeps working as it was. A plugin that keeps a history of its own and
wants Deck Shelves to show a period from it registers a history provider beside it: a statistics
entry has one value and no coverage, so it cannot tell a zero from a period it did not measure.

## Filter types and sort options as aliases

A plugin that rated games had this in 4.x:

```ts
// 4.x
api.registerFilterType({
  id: "my-plugin.top-rated",
  label: "Top rated",
  defaultParams: { stars: 4, days: 0 },
  evaluate(app, params) {
    const rating = ratings.get(app.appid);
    if (!rating) return false;
    const days = Number(params?.days ?? 0);
    const recent = days === 0 || rating.ratedAt > Date.now() - days * 86_400_000;
    return recent && rating.stars >= Number(params?.stars ?? 4);
  },
});

api.registerSortOption({
  id: "my-plugin.best-first",
  label: "Best rated first",
  sort: (ids) => [...ids].sort((a, b) => stars(b) - stars(a) || ratedAt(b) - ratedAt(a)),
});
```

In 5.0 it gives the ratings as fields, and the two ids become aliases on them:

```ts
import type { AliasCondition, FilterAlias, SortAlias } from "@deck-shelves/api";

const ANY_TIME: AliasCondition = { match: "all", conditions: [] };

const topRated: FilterAlias = {
  filterType: "my-plugin.top-rated",
  displayName: "Top rated",
  condition: {
    match: "all",
    conditions: [
      {
        field: "my-plugin.stars",
        operator: "greaterThanOrEqual",
        value: { option: "stars", default: 4 },
        ifUnknown: false,
      },
      {
        option: "days",
        ifMissing: ANY_TIME,
        cases: { "0": ANY_TIME },
        otherwise: {
          field: "my-plugin.ratedAt",
          operator: "greaterThan",
          value: { secondsAgo: { option: "days", times: 86_400 } },
          ifUnknown: false,
        },
      },
    ],
  },
};

const bestFirst: SortAlias = {
  sortKey: "my-plugin.best-first",
  displayName: "Best rated first",
  parts: [
    { field: "my-plugin.stars", descending: true, unknownAs: 0 },
    { field: "my-plugin.ratedAt", descending: true, unknownAs: 0 },
  ],
};

api.registerDataProvider({
  id: "my-plugin",
  displayName: "My ratings",
  fields: [
    {
      id: "my-plugin.stars",
      scope: "game",
      type: "number",
      displayName: "Stars",
      uses: ["filter", "sort"],
      dependsOnAccount: false,
    },
    {
      id: "my-plugin.ratedAt",
      scope: "game",
      type: "datetime",
      displayName: "Rated on",
      uses: ["filter", "sort"],
      dependsOnAccount: false,
    },
  ],
  aliases: [topRated, bestFirst],
  resolve: (query, signal) => ratingCells(query.entities, signal), // as in the README
});
```

Each alias's `displayName` is the name the editor shows for the type or key, as `label` was; a
text registered as `integration_<id>`, such as `integration_my-plugin.top-rated`, translates it
(every key is in the [README](README.md#names-in-the-users-language)).

Deck Shelves 3.5 reads a condition saved on the 4.x type as
`{ filter: "my-plugin.top-rated", options, negate }`: the type's `params` as `options`, `inverted`
as `negate`. The alias turns it into conditions on the fields:

- `{ option: "stars", default: 4 }` is the stored option, or 4 when it is missing or of another
  kind. `times` multiplies a number, and `map` turns stored values, as text, into the field's.
- A choice picks a condition by the option's value as text, with `ifMissing`, `ifEmpty` and
  `otherwise` for the rest; when none applies, it passes.
- `{ secondsAgo: … }` is the time that many seconds before now, for `datetime` fields.
- `ifUnknown: false` answers for a game the plugin has no value for, before the stored negation,
  which negates the whole alias. A negated condition then keeps the unrated games, as an `evaluate`
  that returned `false` did. `unknownAs` tests a stand-in value instead.

Give each option a default, or read it inside a choice that handles the missing case. A shelf whose
condition names a type no alias holds, or one its alias cannot read, shows no games and keeps its
settings as saved until an alias reads it. An alias names only its own provider's fields: Deck
Shelves refuses the whole provider when an alias names another provider's field, or claims one of
Deck Shelves' own filter types, sort keys or rule kinds, or an id another provider's alias holds.

When the 4.x `evaluate` read its params loosely, a stored option can say so: `trim` trims stored
text, `strictNumbers` reads `"30"` as text rather than a number, and `dropUnmapped` skips list
members `map` does not name. `ifUnreadable` on the alias answers for a stored condition it still
cannot read, as `evaluate` returned `true` or `false` for bad params, instead of showing no games.

A sort alias orders by its parts in turn, each ascending unless `descending`, with `unknownAs` for a
game without a value. A part can also be `{ condition, descending }`: the games it passes sort after
the others, or before them when descending. Reversing the shelf's sort reverses the whole order.
`sourceTypes` limits the parts to some kinds of source, such as `["wishlist", "store"]`; on any
other the key orders by name.
For a new sort, a field with `"sort"` in its `uses` is a sort key already; the alias only keeps a
stored key working. A sort that needs code over the whole set, not values per game, is an order
provider.

Deck Shelves' own filter types and sort keys are aliases of its `game` provider, which
`getRegisteredDataProviders()` lists. Two of them:

```ts
const playedWithinDays: FilterAlias = {
  filterType: "playedWithinDays",
  condition: {
    field: "game.lastPlayed",
    operator: "greaterThanOrEqual",
    value: { secondsAgo: { option: "days", default: 7, times: 86_400 } },
    unknownAs: 0,
  },
};

const closestToCompletion: SortAlias = {
  sortKey: "closest_to_completion",
  parts: [
    {
      condition: {
        field: "game.achievementPercent",
        operator: "lessThan",
        value: 100,
        ifUnknown: false,
      },
      descending: true,
    },
    { field: "game.achievementPercent", descending: true, unknownAs: 100 },
  ],
};
```

A game never played counts as played at time 0, so no number of days covers it. Games short of
100% come first, the closest first; the complete ones and those without progress follow as equals.

## Conditions and saved filters

A group of filter items is a condition in 5.0, and a condition can test a field:

```ts
// 4.x
api.registerSavedFilter({
  id: "my-plugin.forgotten-favorites",
  name: "Forgotten favorites",
  filterGroup: {
    mode: "and",
    items: [
      { type: "favorites" },
      { type: "playedWithinDays", inverted: true, params: { days: 365 } },
    ],
  },
});

// 5.0
api.registerSavedFilter({
  id: "my-plugin.forgotten-favorites",
  name: "Forgotten favorites",
  condition: {
    match: "all",
    conditions: [
      { filter: "favorites" },
      { filter: "playedWithinDays", options: { days: 365 }, negate: true },
      { field: "my-plugin.stars", operator: "greaterThanOrEqual", value: 4 },
    ],
  },
});
```

`FieldOperators` lists the operators of each field type and the value each takes.

## Lifecycle

- One name stands at a time: a second object registered under a name already registered is
  refused, so a plugin that reloads calls its `off()` first.
- When `onMount` throws or rejects, what it registered is released.
- Deck Shelves 3.5 keeps a registration across its own restarts and calls `onMount` each time it
  starts; there is no need to register again after `onTeardown`.
- The client still isolates the errors it catches; pass `onError` to hear them (see Errors in the
  [README](README.md#errors)).

## What 4.x did that 5.0 does not cover

- **Code per game.** `evaluate` and `sort` ran for each game, with Deck Shelves' app data. In 5.0
  no plugin code runs per game, plugins get no app data, and an alias names only its own fields. A
  filter type becomes an alias only when its answer is a condition on values the plugin gives per
  game, read from its options through defaults, tables, factors and choices. One that mixed Deck
  Shelves' app data with the plugin's has to give that data as fields of its own.
- **A filter type that draws its own editor.** `defaultParams`, `invertible` and `renderEditor`
  went with it. Deck Shelves offers a plugin's alias under its `displayName`, or its id without
  one. On contract 5.0 it has no options there, so a condition added in the editor reads the
  default the alias gives each option; since 5.1 the alias declares its `options`, the editor
  draws a row for each, and a condition that stores no value for one reads the declared `default`.
  New conditions belong on fields, which have a display name and may bring `renderEditor`.
- **Untyped metadata.** A field's value is a flag, a number, text or a list of texts.
- **Two reads about other plugins:** the check for a library tab plugin and the theme toggle of the
  settings snapshot have no replacement.

## From 5.0 to 5.1

Version 5.1 only adds to 5.0. A plugin built with the 5.0 package has nothing to change: its range
accepts 5.1, Deck Shelves mounts it as before, and every member it calls answers as it did.

### New in 5.1

| Member or type | What it is |
| --- | --- |
| `refreshShelfSource(sourceId)` | Tells Deck Shelves that a source the plugin registered has other games now: the shelves on show that use it resolve again, inside a composite too, without the cue of a manual refresh |
| `getShelfResult(shelfId, page?)` | One page of what a shelf shows now, or `null` when Deck Shelves holds no result for it; a read never makes the shelf resolve |
| `subscribeShelfResult(shelfId, cb)` | Keeps the shelf resolved and calls back with the first page of its result, each time it changes |
| `PublicShelfResult`, `PublicShelfResultPage` | What a shelf shows (the app ids in its order, the state, the count, the total when the source tells it, a revision) and the page a read asks for |
| `PublicShelf.unlimited`, `PublicSmartShelf.unlimited` | True on a shelf or a smart shelf that shows every game of its result; `limit` keeps its value beside it |
| `ExternalShelfSourceDescriptor.parameters`, `ShelfSourceParameter`, `ShelfSourceParameterValue` | What the user sets on each shelf over a plain or context-aware source; `resolve` gets the values as `params` |
| `params` on an external `PublicShelfSource` | The values the user set on that shelf, by name |
| `OFFICIAL_SEMANTICS`, `OfficialSemantic`, `OfficialSemanticKinds` | The official meanings a history metric's `semantic` may name, as a list in the package, the type of one id, and the metric kind each one takes |
| `getCapabilities()`, `PublicCapabilities` | What this Deck Shelves does with each kind of provider (`used` or only `listed`), which 5.1 features it acts on, and the semantics its recap reads |
| `explainShelfGame(shelfId, appid, signal?)`, `ShelfGameExplanation` | Why a game is or is not on a shelf: each stage of the shelf's resolution the game met, whether it kept the game, and the conditions it read with their answers; `null` for a shelf Deck Shelves does not have |
| `owner` on every `getRegistered*` entry (`Listed<T>`) | The name of the integration that registered the descriptor, or `deck-shelves` for Deck Shelves' own |
| `IntegrationInfo.status` | `ready`, `failing` (its last mount failed) or `absent` (refused, or ended) |
| `registerTranslations` returns an `Unsubscribe` | Takes the dictionary back out; the texts also go when the mount ends |
| `StatisticsProviderDescriptor.subscribe` | Tells Deck Shelves the provider's statistics changed, so an open statistics page reads them again |
| `FilterAlias.options` | The options a filter alias reads, declared as source parameters are, so an editor can draw them |
| `WidgetProviderDescriptor.data`, `WidgetContext`, `WidgetDataStream` | A stream of the values a widget draws, for the game in focus and the shelf it is drawn on; `render` gets the latest value |
| `WidgetProviderDescriptor.sizes`, `places`, `WidgetSize`, `WidgetPlace` | The sizes a widget can be drawn at (`1x1`, `2x1`, `2x2`, `card`, `featured`, `square`, `half-square`, measured on the cards at the size the client draws them) and the places it fits, from a row of widgets and a chip beside a shelf's title to a spot between a shelf's games |
| `WidgetProviderDescriptor.summary`, `action`, `WidgetAction` | What a screen reader reads for a value, and what pressing A on the widget does: a label and `activate(context)` |
| `WidgetContext.size`, `place`, `signal` | Where and how large the widget is drawn, and a signal that aborts when it leaves |
| `WidgetContext.shelf`, `rules`, `WidgetShelf`, `WidgetRules`, `PublicRule`, `PublicRuleList` | Inside a shelf, its id, title and games; and when the user has the widget show, come first and collapse, as rule lists of the same shape a shelf keeps, to be judged before Deck Shelves asks for data once widgets are drawn |
| Rule kinds `docked`, `lowStorage` | In `listTriggerCatalog`, for shelves and widgets: `docked` is an external display and charging at once, `lowStorage` the free space of the library's drive at most `below` percent, 10 by default; before their reading neither holds, their inverses do, and none counts as a profile trigger |
| `WidgetProviderDescriptor.isEmpty` | Whether the latest value has nothing to show now: once widgets are drawn, the widget leaves the screen, or keeps its place empty when the user asked for that |
| `RecommendationEntry.provenance`, `RecommendationEntry.confidence` | Where a recommendation comes from, and whether it rests on what was observed or on an estimate |
| `registerBadgeProvider`, `getRegisteredBadgeProviders`, `GameBadge` | Short labels a plugin gives games, resolved in lots by app id |
| `@deck-shelves/api/testing` | `checkIntegration` mounts an integration twice on a stand-in API and reports what Deck Shelves would refuse, fail or release |

`refreshShelf` stays, for the plugin that means one shelf.

On contract 5.1, Deck Shelves draws the badges on the cards on show, up to two a card, and asks
again for the games a provider says changed. It draws a row in the condition editor for each of a
filter alias's `options`. Its built-in Recommended source (`recommended`) joins the recommendation
providers' games, the highest score first, without the ones the user put off with "Not now" for a
day, a week, a month or for good; the focused card's status line, the game menu and the hero say
why, each where the user turned it on, with the provenance and confidence in "Why is it here". On
5.0 the recommendation providers are only listed, and there is no badge provider to register.
Widgets are kept and listed, and drawn nowhere yet. `getCapabilities()` says which parts a given
build acts on, so a plugin can read it instead of guessing from the version:

```ts
function drawsBadges(api: DeckShelvesPublicAPI) {
  return api.getCapabilities?.().providers.badgeProvider === "used";
}
```

### Following a shelf's result

`subscribeShelfResult` calls back twice when a shelf's games change: with the earlier result, now
`stale`, once the shelf starts to resolve again, and then with the new one. A plugin that shows only
settled results skips the first:

```ts
function followSettled(
  api: DeckShelvesPublicAPI,
  shelfId: string,
  show: (ids: ReadonlyArray<number>) => void,
) {
  return api.subscribeShelfResult(shelfId, (result) => {
    if (!result.stale) show(result.ids);
  });
}
```

While the user has the integration turned off, nothing comes, `getShelfResult` gives `null` and
`refreshShelfSource` does nothing. The subscription takes up again when it is turned back on.

### Parameters of a source

A parameter is declared as data, one of five types: `boolean`, `number`, `enum`, `string` or `set`.
Deck Shelves draws its row in the shelf's editor and keeps the value with the shelf; the plugin
draws nothing. On contract 5.1 `resolve` receives a value for each parameter, by name: the one kept
with the shelf when the parameter takes it, else its default. Contract 5.0 offers no parameters and
passes the limit alone, so a source that also accepts 5.0 handles a missing `params`:

```ts
const topPicks: ExternalShelfSourceDescriptor = {
  id: "my-plugin/top-picks",
  label: "Top picks",
  parameters: [
    {
      name: "stars",
      label: "Stars, at least",
      type: "number",
      min: 1,
      max: 5,
      step: 1,
      default: 4,
    },
    { name: "played", label: "Include played games", type: "boolean", default: true },
  ],
  resolve(limit, params) {
    const stars = Number(params?.stars ?? 4);
    const played = params?.played !== false;
    return ratedAtLeast(stars, played).slice(0, limit);
  },
};
```

A smart shelf source keeps `paramMeta` and `defaultParams`, with numbers only.

### Official semantics

A history metric's `semantic` says what it measures. Deck Shelves' yearly recap shows a plugin's
metric only when its `semantic` is one of these, which the package now exports as
`OFFICIAL_SEMANTICS`. `semantic` stays text, so a metric written for 5.0 needs no change.

| Id | Meaning |
| --- | --- |
| `play.sessions` | How many sessions |
| `play.activeTime` | The time actively played |
| `play.activeDays` | How many days with play |
| `play.longestStreak` | The most days in a row with play |
| `play.hourOfDay` | Play over the 24 hours of the day |
| `play.devices` | How many devices |
| `play.achievements`, `play.completions` | Achievements and completions |
| `play.topGames` | The games ranked by active time |
| `play.longestSession` | The active time of the longest session |
| `play.averageSession` | The active time per session |
| `play.monthlyTime` | The active time by month, as a series |
| `library.genres`, `library.stores` | Games by genre and by store |

Each one has a kind, which `OfficialSemanticKinds` gives, and a counting rule, in the JSDoc of
`OFFICIAL_SEMANTICS`: a session counts in the period its start falls in, a day is a local day of
the query's time zone, and an answer that covers part of the period is `partial`, one that covers
none `unknown`, never 0. A game the user marked finished is not an official meaning.

### Checking an integration

`@deck-shelves/api/testing` makes the checks Deck Shelves makes at a mount, with no Deck Shelves:

```ts
import { checkIntegration } from "@deck-shelves/api/testing";

const report = await checkIntegration(integration);
// report.problems: [{ code: "duplicate-id", message: "registerShelfSource my-plugin/picks" }]
```

It refuses a range outside the grammar or one that does not take the contract, and an integration
without `apiRange` by the range `register` fills in for it. Then it mounts the
integration on a stand-in API, unmounts it, mounts it again, and reports a mount or unmount that
throws or does not settle, ids that are empty, repeated or outside the plugin's own, calls after
the end, and a second mount that registers other ids. `createStandInApi` gives the stand-in alone.
Version 5.2 [checks more](#a-stricter-check).

### Supporting both versions

A plugin that installs 5.1 and leaves `apiRange` out asks for 5.1: `register` fills in the range
from the package's own version, and a Deck Shelves on contract 5.0 refuses it. To support both,
name the range and feature-detect the new members:

```ts
const PICKS = "my-plugin/picks";

register({
  name: "my-plugin",
  apiRange: ">=5.0.0 <6.0.0",
  onMount(api) {
    api.registerShelfSource({ id: PICKS, label: "Picks", resolve: (limit) => picks(limit) });
    onPicksChanged(() => picksChanged(api));
  },
});

function picksChanged(api: DeckShelvesPublicAPI) {
  if (api.refreshShelfSource) return api.refreshShelfSource(PICKS);
  // Contract 5.0: refresh each shelf on the source.
  for (const shelf of api.getShelves()) {
    if (isOnPicks(shelf)) api.refreshShelf(shelf.id);
  }
}

function isOnPicks({ source }: PublicShelf) {
  return source.type === "external" && source.sourceId === PICKS;
}
```

## From 5.1 to 5.2

Version 5.2 only adds to 5.1. A plugin built with an earlier 5.x package has nothing to change, and
nothing it registered looks different. One that installs 5.2 names its `apiRange` to stay on the
earlier contracts, [as with 5.1](#supporting-both-versions).

### New in 5.2

| Member or type | What it is |
| --- | --- |
| `DeckShelvesIntegration.displayName` | The name Deck Shelves shows for the plugin, and `getIntegrations` and `subscribeIntegrations` give, in place of `name`; a text registered under `integration_<name>` comes before it |
| `FilterAlias.listed`, `SortAlias.listed` | `false` keeps a filter type or a sort key out of what the editor offers, while the shelves that use it go on, named and editable |
| `FieldDescriptor.uses` may be empty | A field only the provider's own aliases read, which no editor lists |
| `refused` in `ConformanceCode` | A data provider or a source's parameters that Deck Shelves would refuse, with its reason |

An earlier contract ignores `displayName` and `listed`, so a plugin that supports it may set them.
An empty `uses` is another matter: a contract before 5.2 refuses the whole provider for it. Fill it
in there:

```ts
function tieBreakUses(api: DeckShelvesPublicAPI): FieldDescriptor["uses"] {
  const minor = Number(api.getEnvironment().contractVersion.split(".")[1]);
  return minor < 2 ? ["sort"] : [];
}
```

### Retiring a filter type or a sort key

A plugin that moved a filter type to a field keeps the alias, so the conditions users saved go on,
and stops offering it for new ones:

```ts
const topRated: FilterAlias = {
  filterType: "my-plugin.top-rated",
  displayName: "Top rated",
  listed: false,
  condition: {
    field: "my-plugin.stars",
    operator: "greaterThanOrEqual",
    value: { option: "stars", default: 4 },
  },
};
```

### A stricter check

`checkIntegration` used to pass some providers that Deck Shelves refuses, so a test that passed on
5.1 may report `refused` on 5.2: a repeated field, an `enum` without values, a `duration` without a
unit, an alias that reads a field the provider does not declare, or an option or a parameter out of
its shape. Deck Shelves already refused each of them. A mount or an unmount that fails only the
second time is now `mount-failed` or `unmount-failed` too, and the message says so.

`createStandInApi` and `checkIntegration` also follow the contract version they are given. On
`"5.0.0"` the stand-in lacks the members that came with 5.1 and `registerTranslations` returns
nothing, as in the real API. A member no contract has is `undefined`, so a plugin that calls one
fails its mount.
