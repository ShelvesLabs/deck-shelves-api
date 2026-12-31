// A plugin as its author wrote it for contract 5.1, on what that version brought. It stays as it
// was: every later 5.x has to compile it.

import {
  type BadgeProviderDescriptor,
  type DeckShelvesIntegration,
  type DeckShelvesPublicAPI,
  type FieldDescriptor,
  type FilterAlias,
  type HistoryMetric,
  OFFICIAL_SEMANTICS,
  type PublicShelfResult,
  type RecommendationEntry,
  register,
  type ShelfGameExplanation,
  type ShelfSourceParameter,
  type SortAlias,
  type Unsubscribe,
  type WidgetProviderDescriptor,
} from "@deck-shelves/api";

const CLUB_TOP = "club/top";

const clubPlaces = new Map([
  ["220", 4],
  ["620", 2],
]);

const clubPlace: FieldDescriptor = {
  id: "club.place",
  scope: "game",
  type: "number",
  displayName: "Club place",
  uses: ["filter", "sort"],
  maxAge: 3600,
  dependsOnAccount: false,
};

const placesOption: ShelfSourceParameter = {
  name: "places",
  label: "Places",
  type: "number",
  min: 1,
  max: 50,
  step: 1,
  unit: "games",
  default: 10,
};

const parameters: ReadonlyArray<ShelfSourceParameter> = [
  placesOption,
  { name: "season", label: "Season", type: "enum", values: ["now", "last"], default: "now" },
  { name: "lists", label: "Lists", type: "set", values: ["club", "guests"], default: ["club"] },
  { name: "guest", label: "Guest", type: "string", maxLength: 40, default: "" },
  { name: "finished", label: "Finished too", type: "boolean", default: false },
];

const clubTop: FilterAlias = {
  filterType: "club.top",
  displayName: "Club top",
  condition: {
    field: "club.place",
    operator: "lessThanOrEqual",
    value: { option: "places", default: 10 },
  },
  options: [placesOption],
};

const clubOrder: SortAlias = { sortKey: "club.order", parts: [{ field: "club.place" }] };

const meetings: HistoryMetric = {
  id: "club.meetings",
  displayName: "Club meetings",
  kind: "count",
  unit: "meetings",
  schemaVersion: 1,
  scopes: ["signed-in"],
  semantic: "play.sessions",
};

const badges: BadgeProviderDescriptor = {
  id: "club",
  displayName: "Game club",
  resolve: async (appids) =>
    appids
      .filter((appid) => clubPlaces.has(String(appid)))
      .map((appid) => ({ appid, label: "Club", tone: "info" as const })),
};

const widget: WidgetProviderDescriptor = {
  id: "club/next",
  displayName: "Next meeting",
  sizes: ["1x1", "2x1"],
  places: ["row", "status"],
  render: (size, data) => [size.width, data],
  summary: (data) => `Next: ${String(data)}`,
  isEmpty: (data) => data === undefined,
  data: ({ shelf, rules, signal }) => ({
    snapshot: () => (signal.aborted ? undefined : (shelf?.title ?? rules.pin?.mode)),
    subscribe: () => () => {},
    refresh() {},
    dispose() {},
  }),
  action: { label: "Open", activate: ({ focusedAppid }) => console.info(focusedAppid) },
};

function recommended(limit: number): RecommendationEntry[] {
  const reason = "On the club list";
  return [{ appid: 620, reason, provenance: "Game club", confidence: "observed" as const }].slice(
    0,
    limit,
  );
}

function registerAll(api: DeckShelvesPublicAPI): Unsubscribe {
  api.registerShelfSource({
    id: CLUB_TOP,
    label: "Club top",
    parameters,
    resolve: (limit, params) => (params?.finished === true ? [620, 220] : [620]).slice(0, limit),
  });
  api.registerDataProvider({
    id: "club",
    displayName: "Game club",
    fields: [clubPlace],
    aliases: [clubTop, clubOrder],
    resolve: async () => ({ cells: {}, complete: true }),
  });
  api.registerHistoryProvider({
    id: "club",
    displayName: "Game club",
    metrics: [meetings],
    resolve: async () => [],
  });
  api.registerBadgeProvider(badges);
  api.registerWidgetProvider(widget);
  api.registerRecommendationProvider({
    id: "club",
    displayName: "Game club",
    resolve: recommended,
  });
  api.registerStatisticsProvider({
    id: "club",
    displayName: "Game club",
    resolve: () => [{ id: "listed", label: "Listed", value: clubPlaces.size }],
    subscribe: () => () => {},
  });
  return api.registerTranslations("de-DE", { "integration_club/top.places": "Plätze" });
}

function shown({ ids, state, stale, total }: PublicShelfResult): string {
  return `${state}${stale ? " (stale)" : ""}: ${ids.join(", ")} of ${total ?? ids.length}`;
}

const failed = (found: ShelfGameExplanation | null) =>
  found?.stages.filter((stage) => !stage.kept).map((stage) => stage.stage) ?? [];

async function explain(api: DeckShelvesPublicAPI): Promise<void> {
  const { features, semantics } = api.getCapabilities();
  if (!features.shelfExplanations) return;
  const [shelf] = api.getShelves().filter((s) => s.unlimited);
  if (shelf) console.info(semantics.length, failed(await api.explainShelfGame(shelf.id, 620)));
}

const stops: Unsubscribe[] = [];

export const integration: DeckShelvesIntegration = {
  name: "club",
  version: "9.0.0",
  apiRange: ">=5.0.0 <6.0.0",
  onMount(api) {
    stops.push(registerAll(api));
    for (const { id } of api.getShelves())
      stops.push(api.subscribeShelfResult(id, (result) => console.info(shown(result))));
    const owners = api.getRegisteredBadgeProviders().map((provider) => provider.owner);
    const ready = api.getIntegrations().filter((found) => found.status === "ready");
    console.info(OFFICIAL_SEMANTICS.length, owners, ready.length);
    api.refreshShelfSource(CLUB_TOP);
    return explain(api);
  },
  onUnmount() {
    for (const stop of stops.splice(0)) stop();
  },
};

export const off = register(integration);
