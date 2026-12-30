// A plugin as its author wrote it for contract 5.0. It stays as it was: every later 5.x has to
// compile it.

import {
  type DataCell,
  type DeckShelvesClientError,
  type DeckShelvesPublicAPI,
  type FilterAlias,
  getApi,
  type HistoryResult,
  isReady,
  onTeardown,
  type PublicShelf,
  register,
  type SortAlias,
  type Unsubscribe,
} from "@deck-shelves/api";

const CLUB_TOP = "club/top";

const clubPlaces = new Map([
  ["220", 4],
  ["620", 2],
]);

const clubTop: FilterAlias = {
  filterType: "club.top",
  displayName: "Club top",
  condition: {
    field: "club.place",
    operator: "lessThanOrEqual",
    value: { option: "places", default: 10 },
    ifUnknown: false,
  },
};

const clubOrder: SortAlias = {
  sortKey: "club.order",
  displayName: "Club order",
  parts: [{ field: "club.place", unknownAs: 0 }],
};

function placeCell(id: string): DataCell {
  const place = clubPlaces.get(id);
  return place === undefined ? { known: false } : { known: true, value: place };
}

function registerSources(api: DeckShelvesPublicAPI): void {
  api.registerShelfSource({
    id: CLUB_TOP,
    label: "Club top",
    resolve: (limit) => [620, 220].slice(0, limit),
  });
  api.registerSmartShelfSource({
    id: "club/shortlist",
    displayName: "Club shortlist",
    paramMeta: { places: { label: "Places", min: 1, max: 12, step: 1, unit: "games" } },
    defaultParams: { places: 3 },
    resolve: (limit, params) => ((params?.places ?? 3) >= 2 ? [620].slice(0, limit) : []),
  });
  api.registerContextAwareShelfSource({
    id: "club/listed-with-this",
    label: "Listed with this one",
    context: { requiresFocusedApp: true },
    async resolve(limit, _params, context, signal) {
      if (signal?.aborted || !context?.focusedAppid) return [];
      return [context.focusedAppid].slice(0, limit);
    },
  });
}

function registerList(api: DeckShelvesPublicAPI): void {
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
    aliases: [clubTop, clubOrder],
    async resolve(query) {
      const cells = query.entities.map((id) => [id, { "club.place": placeCell(id) }] as const);
      return { cells: Object.fromEntries(cells), complete: true };
    },
  });
  api.registerSavedFilter({
    id: "club.next",
    name: "Next for the club",
    condition: {
      match: "all",
      conditions: [
        { filter: "club.top", options: { places: 15 } },
        { filter: "favorites", negate: true },
        { field: "club.place", operator: "isKnown" },
      ],
    },
  });
  api.registerOrderProvider({
    id: "club/agenda",
    displayName: "Club agenda",
    order: async (ids) => [...ids].reverse(),
  });
}

function registerHistory(api: DeckShelvesPublicAPI): void {
  api.registerHistoryProvider({
    id: "club",
    displayName: "Game club",
    metrics: [
      {
        id: "club.meetings",
        displayName: "Club meetings",
        kind: "count",
        unit: "meetings",
        schemaVersion: 1,
        scopes: ["signed-in"],
      },
    ],
    async resolve(query) {
      return query.metrics.map(
        (id): HistoryResult => ({
          id,
          status: "unknown",
          covered: [],
          revision: "0",
          observedAt: query.to,
          provenance: "Game club",
        }),
      );
    },
  });
}

function registerMenus(api: DeckShelvesPublicAPI): void {
  api.registerSearchProvider({
    id: "club",
    displayName: "Game club",
    search: (query, limit) => [{ id: "club:620", appid: 620, title: query }].slice(0, limit),
  });
  api.registerSideMenuProvider({
    id: "club",
    displayName: "Game club",
    resolve: ({ focusedAppid }) =>
      focusedAppid === null ? [] : [{ id: "place", label: "Club place", onActivate() {} }],
  });
  api.registerStatisticsProvider({
    id: "club",
    displayName: "Game club",
    resolve: () => [{ id: "listed", label: "Games on the club list", value: clubPlaces.size }],
  });
  api.registerTranslations("pt-BR", { "integration_club.top": "Topo do clube" });
}

function shownTitles(shelves: ReadonlyArray<PublicShelf>): string[] {
  return shelves
    .filter((shelf) => shelf.enabled && !shelf.hidden)
    .map((shelf) => `${shelf.title} (${shelf.limit ?? 20})`);
}

// In 5.0 a plugin whose list changed finds the shelves on its source and refreshes each.
function refreshClubTop(api: DeckShelvesPublicAPI): void {
  for (const { id, source } of api.getShelves()) {
    if (source.type === "external" && source.sourceId === CLUB_TOP) api.refreshShelf(id);
  }
}

function said(error: DeckShelvesClientError): string {
  switch (error.code) {
    case "register-failed":
      return "Game club could not start";
    case "unregister-failed":
      return "Game club could not stop";
    case "callback-failed":
      return "Game club hit a problem";
  }
}

let stop: Unsubscribe = () => {};

export const off = register(
  {
    name: "club",
    version: "8.2.0",
    apiRange: ">=5.0.0 <6.0.0",
    onMount(api) {
      const major: 5 = api.version;
      console.info(major, api.getEnvironment().contractVersion);
      registerSources(api);
      registerList(api);
      registerHistory(api);
      registerMenus(api);
      stop = api.subscribeShelves((shelves) => console.info(shownTitles(shelves)));
    },
    onUnmount: () => stop(),
  },
  { onError: (error) => console.warn(said(error)) },
);

onTeardown(() => clubPlaces.clear());

export function setClubPlace(appid: number, place: number): void {
  clubPlaces.set(String(appid), place);
  const api = isReady() ? getApi() : null;
  if (api) refreshClubTop(api);
}
