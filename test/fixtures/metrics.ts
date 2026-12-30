// The metrics of a history provider, one with an official meaning and one with a text of its own.

import { type HistoryMetric, OFFICIAL_SEMANTICS, type OfficialSemantic } from "@deck-shelves/api";

const topGames: OfficialSemantic = "play.topGames";

export const metrics: HistoryMetric[] = [
  {
    id: "club.favorites",
    displayName: "Club favorites",
    kind: "rank",
    unit: "minutes",
    schemaVersion: 1,
    semantic: topGames,
    scopes: ["signed-in"],
  },
  {
    id: "club.meetings",
    displayName: "Club meetings",
    kind: "count",
    unit: "meetings",
    schemaVersion: 1,
    semantic: "club.meetings",
    scopes: ["signed-in"],
  },
];

export const official = metrics.filter(({ semantic }) =>
  OFFICIAL_SEMANTICS.some((id) => id === semantic),
);
