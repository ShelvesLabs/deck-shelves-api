import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { register } from "./client";
import { checkIntegration } from "./testing";
import type {
  AliasCondition,
  DataEnvelope,
  DataProviderDescriptor,
  DeckShelvesGlobal,
  DeckShelvesIntegration,
  DeckShelvesPublicAPI,
  ExternalSavedFilterDescriptor,
  ExternalShelfSourceDescriptor,
  FieldDescriptor,
  FilterAlias,
  PublicShelf,
  PublicShelfResult,
  SortAlias,
} from "./types";

// The examples of MIGRATING.md, written as the guide shows them, so it keeps compiling.

type Api4 = { readonly version: 4 }; // the 4.x package's types stand in here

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

async function ratingCells(
  entities: ReadonlyArray<string>,
  _signal: AbortSignal,
): Promise<DataEnvelope> {
  return { cells: Object.fromEntries(entities.map((id) => [id, {}])), complete: false };
}

function registerRatings(api: DeckShelvesPublicAPI) {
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
    resolve: (query, signal) => ratingCells(query.entities, signal),
  });
}

function registerForgottenFavorites(api: DeckShelvesPublicAPI) {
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
}

function registerOnBothLines(
  mountOn4: (api: Api4) => void,
  mountOn5: (api: DeckShelvesPublicAPI) => void,
) {
  return register({
    name: "my-plugin",
    apiRange: ">=4.0.0 <5.0.0 || >=5.0.0 <6.0.0",
    onMount(api) {
      const major: number = api.version;
      if (major === 4) mountOn4(api as unknown as Api4);
      else mountOn5(api);
    },
  });
}

function followSettled(
  api: DeckShelvesPublicAPI,
  shelfId: string,
  show: (ids: ReadonlyArray<number>) => void,
) {
  return api.subscribeShelfResult(shelfId, (result) => {
    if (!result.stale) show(result.ids);
  });
}

const ratings = [
  { appid: 220, stars: 5, played: true },
  { appid: 400, stars: 4, played: false },
  { appid: 620, stars: 3, played: false },
];

function ratedAtLeast(stars: number, played: boolean): number[] {
  return ratings
    .filter((game) => game.stars >= stars && (played || !game.played))
    .map((game) => game.appid);
}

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

const PICKS = "my-plugin/picks";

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

function drawsBadges(api: DeckShelvesPublicAPI) {
  return api.getCapabilities?.().providers.badgeProvider === "used";
}

function tieBreakUses(api: DeckShelvesPublicAPI): FieldDescriptor["uses"] {
  const minor = Number(api.getEnvironment().contractVersion.split(".")[1]);
  return minor < 2 ? ["sort"] : [];
}

const retiredTopRated: FilterAlias = {
  filterType: "my-plugin.top-rated",
  displayName: "Top rated",
  listed: false,
  condition: {
    field: "my-plugin.stars",
    operator: "greaterThanOrEqual",
    value: { option: "stars", default: 4 },
  },
};

function shelfOn(id: string, source: PublicShelf["source"]): PublicShelf {
  return { id, title: id, enabled: true, hidden: false, source };
}

function resultWith(ids: number[], stale: boolean): PublicShelfResult {
  return {
    shelfId: "picks",
    revision: ids.join(),
    state: "ready",
    stale,
    view: "shown",
    ids,
    offset: 0,
    count: ids.length,
    complete: true,
  };
}

// What a running Deck Shelves of either line hands its integrations: the global of 3.4.x has no
// contract version text and reads no range.
function installDeckShelves(major: number) {
  const api = { version: major } as unknown as DeckShelvesPublicAPI;
  const deckShelves = {
    version: major,
    api,
    register(integration: DeckShelvesIntegration) {
      void integration.onMount(api);
      return () => {};
    },
  };
  (globalThis as unknown as { deckShelves: DeckShelvesGlobal }).deckShelves =
    deckShelves as DeckShelvesGlobal;
}

afterEach(() => {
  delete (globalThis as { deckShelves?: unknown }).deckShelves;
});

describe("the migration guide's examples", () => {
  it("registers the ratings as fields, with the earlier ids as aliases", () => {
    const registerDataProvider = vi.fn<(d: DataProviderDescriptor) => () => void>();
    registerRatings({ registerDataProvider } as unknown as DeckShelvesPublicAPI);
    const [provider] = registerDataProvider.mock.calls[0] ?? [];
    expect(provider?.aliases).toEqual([topRated, bestFirst]);
  });

  it("writes a saved filter's group as one condition with a field in it", () => {
    const registerSavedFilter = vi.fn<(d: ExternalSavedFilterDescriptor) => () => void>();
    registerForgottenFavorites({ registerSavedFilter } as unknown as DeckShelvesPublicAPI);
    expect(registerSavedFilter.mock.calls[0]?.[0].condition).toMatchObject({
      match: "all",
      conditions: [{ filter: "favorites" }, { negate: true }, { field: "my-plugin.stars" }],
    });
  });

  it("types the official examples as aliases", () => {
    expectTypeOf([playedWithinDays, closestToCompletion]).toExtend<
      ReadonlyArray<FilterAlias | SortAlias>
    >();
  });

  it("shows only the settled results of the shelf it follows", () => {
    const api = {
      subscribeShelfResult(_shelfId: string, cb: (result: PublicShelfResult) => void) {
        cb(resultWith([220], false));
        cb(resultWith([220], true));
        cb(resultWith([620, 220], false));
        return () => {};
      },
    } as unknown as DeckShelvesPublicAPI;
    const show = vi.fn<(ids: ReadonlyArray<number>) => void>();

    followSettled(api, "picks", show);

    expect(show.mock.calls).toEqual([[[220]], [[620, 220]]]);
  });

  it("resolves with its parameters' values on 5.1, and with the limit alone on 5.0", () => {
    expect(topPicks.resolve(10, { stars: 3, played: false })).toEqual([400, 620]);
    expect(topPicks.resolve(10)).toEqual([220, 400]);
  });

  it("refreshes its source on 5.1, and each shelf on it on 5.0", () => {
    const shelves = [
      shelfOn("on-picks", { type: "external", sourceId: PICKS }),
      shelfOn("favorites", { type: "collection", collectionId: "favorite" }),
    ];
    const refreshShelf = vi.fn<(shelfId: string) => void>();
    const refreshShelfSource = vi.fn<(sourceId: string) => void>();
    const on50 = { getShelves: () => shelves, refreshShelf } as unknown as DeckShelvesPublicAPI;

    picksChanged(on50);
    picksChanged({ ...on50, refreshShelfSource });

    expect(refreshShelf.mock.calls).toEqual([["on-picks"]]);
    expect(refreshShelfSource.mock.calls).toEqual([[PICKS]]);
  });

  it.each([4, 5])("mounts the API %i path from one integration", (major) => {
    const mounted: number[] = [];
    installDeckShelves(major);
    registerOnBothLines(
      (api) => mounted.push(api.version),
      (api) => mounted.push(api.version),
    );
    expect(mounted).toEqual([major]);
  });

  it("reads whether badges are drawn, and none from a 5.0 core", () => {
    const of = (badgeProvider?: "used" | "listed") =>
      ({ getCapabilities: () => ({ providers: { badgeProvider } }) }) as DeckShelvesPublicAPI;
    expect([of("used"), of("listed"), {} as DeckShelvesPublicAPI].map(drawsBadges)).toEqual([
      true,
      false,
      false,
    ]);
  });

  it.each([
    ["5.0.0", ["sort"]],
    ["5.1.0", ["sort"]],
    ["5.2.0", []],
  ])("fills in the uses of a field only an alias reads on %s", (contractVersion, uses) => {
    const api = { getEnvironment: () => ({ contractVersion }) } as unknown as DeckShelvesPublicAPI;
    expect(tieBreakUses(api)).toEqual(uses);
  });

  it.each(["5.0.0", "5.1.0", "5.2.0"])(
    "registers a retired filter type on %s",
    async (contract) => {
      const report = await checkIntegration(
        {
          name: "my-plugin",
          apiRange: ">=5.0.0 <6.0.0",
          onMount(api) {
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
                  id: "my-plugin.votes",
                  scope: "game",
                  type: "number",
                  displayName: "Votes",
                  uses: tieBreakUses(api),
                  dependsOnAccount: false,
                },
              ],
              aliases: [retiredTopRated],
              resolve: (query, signal) => ratingCells(query.entities, signal),
            });
          },
        },
        { contractVersion: contract },
      );
      expect(report.problems).toEqual([]);
    },
  );

  it("checks an integration with no Deck Shelves", async () => {
    const twice: DeckShelvesIntegration = {
      name: "my-plugin",
      apiRange: ">=5.0.0 <6.0.0",
      onMount(api) {
        api.registerShelfSource({ id: PICKS, label: "Picks", resolve: () => [] });
        api.registerShelfSource({ id: PICKS, label: "Picks", resolve: () => [] });
      },
    };
    const report = await checkIntegration(twice);
    expect(report.problems).toEqual([
      { code: "duplicate-id", message: `registerShelfSource ${PICKS}` },
    ]);
  });
});
