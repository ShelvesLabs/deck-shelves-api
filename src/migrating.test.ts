import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { register } from "./client";
import type {
  AliasCondition,
  DataEnvelope,
  DataProviderDescriptor,
  DeckShelvesGlobal,
  DeckShelvesIntegration,
  DeckShelvesPublicAPI,
  ExternalSavedFilterDescriptor,
  FilterAlias,
  SortAlias,
} from "./types";

// The 5.0 examples of MIGRATING.md, written as the guide shows them, so it keeps compiling.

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

  it.each([4, 5])("mounts the API %i path from one integration", (major) => {
    const mounted: number[] = [];
    installDeckShelves(major);
    registerOnBothLines(
      (api) => mounted.push(api.version),
      (api) => mounted.push(api.version),
    );
    expect(mounted).toEqual([major]);
  });
});
