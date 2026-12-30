import { describe, expectTypeOf, it } from "vitest";
import type { OFFICIAL_SEMANTICS } from "./index";
import type {
  BadgeProviderDescriptor,
  CapabilityFeature,
  DeckShelvesPublicAPI,
  FilterAlias,
  GameBadge,
  HistoryMetricKind,
  Listed,
  OfficialSemantic,
  OfficialSemanticKinds,
  ProviderKind,
  PublicCapabilities,
  PublicRuleList,
  ShelfExplanationStageKind,
  ShelfGameExplanation,
  ShelfSourceParameter,
  StatisticsProviderDescriptor,
  Unsubscribe,
  WidgetAction,
  WidgetContext,
  WidgetPlace,
  WidgetRules,
  WidgetShelf,
  WidgetSize,
  WidgetDataStream,
  WidgetProviderDescriptor,
} from "./types";

type Api = DeckShelvesPublicAPI;

describe("what contract 5.1 adds", () => {
  it("gives every official semantic one kind of metric", () => {
    expectTypeOf<keyof OfficialSemanticKinds>().toEqualTypeOf<OfficialSemantic>();
    expectTypeOf<OfficialSemanticKinds[OfficialSemantic]>().toExtend<HistoryMetricKind>();
    expectTypeOf<OfficialSemanticKinds["play.monthlyTime"]>().toEqualTypeOf<"series">();
    expectTypeOf<OfficialSemanticKinds["play.averageSession"]>().toEqualTypeOf<"duration">();
    expectTypeOf<(typeof OFFICIAL_SEMANTICS)[number]>().toEqualTypeOf<OfficialSemantic>();
  });

  it("lists descriptors with an optional, read-only owner", () => {
    expectTypeOf<Listed<{ id: string }>>().toEqualTypeOf<
      { id: string } & { readonly owner?: string }
    >();
    expectTypeOf<Api["getRegisteredSources"]>().returns.toExtend<ReadonlyArray<{ id: string }>>();
    const listed = {} as Listed<{ id: string }>;
    // @ts-expect-error the owner is Deck Shelves' to set
    listed.owner = "mine";
  });

  it("takes an optional change subscription on a statistics provider", () => {
    expectTypeOf<StatisticsProviderDescriptor["subscribe"]>().toEqualTypeOf<
      ((onChange: () => void) => Unsubscribe) | undefined
    >();
    const plain: StatisticsProviderDescriptor = { id: "a", displayName: "A", resolve: () => [] };
    expectTypeOf(plain).toExtend<StatisticsProviderDescriptor>();
  });

  it("feeds a widget through a data stream it ends", () => {
    expectTypeOf<WidgetContext>().toEqualTypeOf<{
      focusedAppid: number | null;
      shelfId: string | null;
      size: WidgetSize;
      place: WidgetPlace;
      signal: AbortSignal;
      shelf: WidgetShelf | null;
      rules: WidgetRules;
    }>();
    expectTypeOf<WidgetDataStream<number>>().toEqualTypeOf<{
      snapshot(): number | undefined;
      subscribe(listener: (value: number) => void): Unsubscribe;
      refresh(): void;
      dispose(): void;
    }>();
    expectTypeOf<WidgetProviderDescriptor["data"]>().toEqualTypeOf<
      ((context: WidgetContext) => WidgetDataStream<unknown>) | undefined
    >();
    const older: WidgetProviderDescriptor = {
      id: "w",
      displayName: "W",
      render: (size) => size.width,
    };
    expectTypeOf(older).toExtend<WidgetProviderDescriptor>();
  });

  it("says where and how large a widget is drawn, what it reads out and what A does", () => {
    expectTypeOf<WidgetSize>().toEqualTypeOf<
      "1x1" | "2x1" | "2x2" | "card" | "featured" | "square" | "half-square"
    >();
    expectTypeOf<WidgetPlace>().toEqualTypeOf<
      | "row"
      | "top"
      | "hero"
      | "chip"
      | "side"
      | "showcase"
      | "screensaver"
      | "shelf"
      | "status"
      | "menu"
    >();
    expectTypeOf<"header">().not.toExtend<WidgetPlace>();
    expectTypeOf<WidgetAction["activate"]>().toEqualTypeOf<(context: WidgetContext) => void>();
    const played: WidgetProviderDescriptor = {
      id: "played",
      displayName: "Played",
      render: () => null,
      sizes: ["1x1", "2x1"],
      places: ["row", "shelf"],
      summary: (data) => `Played ${String(data)}`,
      action: { label: "Open", activate: (context) => context.signal.aborted },
    };
    expectTypeOf(played).toExtend<WidgetProviderDescriptor>();
  });

  it("gives a widget the shelf it is in and the rule lists a shelf has", () => {
    expectTypeOf<WidgetShelf>().toEqualTypeOf<{
      id: string;
      title: string;
      appids: ReadonlyArray<number>;
    }>();
    expectTypeOf<WidgetRules>().toEqualTypeOf<{
      visibility?: PublicRuleList;
      pin?: PublicRuleList;
      collapse?: PublicRuleList;
    }>();
    expectTypeOf<PublicRuleList["mode"]>().toEqualTypeOf<"all" | "any">();
    const docked: PublicRuleList = {
      mode: "all",
      rules: [{ kind: "docked" }, { kind: "lowStorage", below: 10, not: true }],
    };
    expectTypeOf(docked).toExtend<PublicRuleList>();
    expectTypeOf<WidgetProviderDescriptor["isEmpty"]>().toEqualTypeOf<
      ((data: unknown) => boolean) | undefined
    >();
  });

  it("keeps and lists badge providers", () => {
    expectTypeOf<GameBadge["tone"]>().toEqualTypeOf<
      "neutral" | "info" | "positive" | "warning" | undefined
    >();
    expectTypeOf<GameBadge["icon"]>().toEqualTypeOf<unknown>();
    expectTypeOf<BadgeProviderDescriptor["resolve"]>().toEqualTypeOf<
      (appids: ReadonlyArray<number>, signal: AbortSignal) => Promise<ReadonlyArray<GameBadge>>
    >();
    expectTypeOf<Api["registerBadgeProvider"]>().toEqualTypeOf<
      (d: BadgeProviderDescriptor) => Unsubscribe
    >();
    expectTypeOf<Api["getRegisteredBadgeProviders"]>().returns.toEqualTypeOf<
      ReadonlyArray<Listed<BadgeProviderDescriptor>>
    >();
  });

  it("describes a filter type's options with the shapes of a source's parameters", () => {
    expectTypeOf<FilterAlias["options"]>().toEqualTypeOf<
      ReadonlyArray<ShelfSourceParameter> | undefined
    >();
    const alias: FilterAlias = {
      filterType: "club.rated",
      condition: { field: "club.rating", operator: "greaterThan", value: { option: "min" } },
      options: [
        { name: "min", label: "At least", type: "number", min: 0, max: 5, step: 1, default: 3 },
      ],
    };
    expectTypeOf(alias).toExtend<FilterAlias>();
    const wrong: FilterAlias = {
      ...alias,
      // @ts-expect-error an option of a type outside the five
      options: [{ name: "d", label: "D", type: "date", default: "" }],
    };
    expectTypeOf(wrong).toExtend<FilterAlias>();
  });

  it("tells what this Deck Shelves does with each kind", () => {
    expectTypeOf<Api["getCapabilities"]>().toEqualTypeOf<() => PublicCapabilities>();
    expectTypeOf<PublicCapabilities["providers"]>().toEqualTypeOf<
      Readonly<Partial<Record<ProviderKind, "used" | "listed">>>
    >();
    expectTypeOf<PublicCapabilities["features"]>().toEqualTypeOf<
      Readonly<Partial<Record<CapabilityFeature, boolean>>>
    >();
    expectTypeOf<"badgeProvider">().toExtend<ProviderKind>();
    expectTypeOf<"shelfExplanations">().toExtend<CapabilityFeature>();
  });

  it("explains one game on one shelf on demand", () => {
    expectTypeOf<Api["explainShelfGame"]>().toEqualTypeOf<
      (shelfId: string, appid: number, signal?: AbortSignal) => Promise<ShelfGameExplanation | null>
    >();
    expectTypeOf<ShelfGameExplanation["position"]>().toEqualTypeOf<number | undefined>();
    expectTypeOf<"limit">().toExtend<ShelfExplanationStageKind>();
    expectTypeOf<"recipe">().not.toExtend<ShelfExplanationStageKind>();
    expectTypeOf<ShelfGameExplanation["stages"][number]["checks"]>().toEqualTypeOf<
      | ReadonlyArray<{
          field?: string;
          filter?: string;
          operator?: string;
          answer: boolean | "unknown";
        }>
      | undefined
    >();
  });
});
