import { describe, expect, it } from "vitest";
import type { DeckShelvesPublicAPI } from "./contract";
import type { DataProviderDescriptor, FieldDescriptor } from "./data";
import type { ShelfSourceParameter } from "./shelves";
import { checkIntegration } from "./testing";

const refusedOn = async (contractVersion: string, onMount: (api: DeckShelvesPublicAPI) => void) => {
  const integration = { name: "club", apiRange: ">=5.0.0 <6.0.0", onMount };
  const { problems } = await checkIntegration(integration, { contractVersion });
  return problems.map((p) => `${p.code} ${p.message}`);
};

const place = {
  id: "club.place",
  scope: "game",
  type: "number",
  displayName: "Place",
  uses: ["sort"],
  dependsOnAccount: false,
} as const;

const places = {
  name: "places",
  label: "Places",
  type: "number",
  min: 1,
  max: 5,
  step: 1,
} as const;

const provider = (fields: readonly unknown[], aliases?: readonly unknown[]) =>
  ({
    id: "club",
    displayName: "Club",
    fields: fields as FieldDescriptor[],
    resolve: async () => ({ cells: {}, complete: true }),
    aliases,
  }) as DataProviderDescriptor;

const refusedFor = (d: DataProviderDescriptor, contractVersion = "5.2.0") =>
  refusedOn(contractVersion, (api) => void api.registerDataProvider(d));

const said = (...reasons: string[]) =>
  reasons.map((reason) => `refused registerDataProvider club: ${reason}`);

describe("a data provider Deck Shelves refuses", () => {
  it.each([
    ["field-repeated", {}],
    ["field-scope", { id: "club.x", scope: "shelf" }],
    ["field-type", { id: "club.x", type: "money" }],
    ["field-enum-values", { id: "club.x", type: "enum" }],
    ["field-enum-values", { id: "club.x", type: "enum", values: [] }],
    ["field-duration-unit", { id: "club.x", type: "duration" }],
    ["field-uses", { id: "club.x", uses: ["show"] }],
    ["field-uses", { id: "club.x", uses: undefined }],
  ])("%s", async (reason, over) => {
    const field = { ...place, ...over };
    expect(await refusedFor(provider([place, field]))).toEqual(said(`${reason} ${field.id}`));
  });

  it("has to resolve and to list its fields", async () => {
    const { resolve: _, ...without } = provider([place]);
    expect(await refusedFor(without as DataProviderDescriptor)).toEqual(said("invalid"));
  });

  it("passes with every type a field takes", async () => {
    const types = [
      { type: "boolean" },
      { type: "number", unit: "fps" },
      { type: "percentage" },
      { type: "enum", values: ["a"] },
      { type: "string" },
      { type: "duration", unit: "minutes" },
      { type: "date" },
      { type: "datetime" },
      { type: "set" },
    ];
    const fields = types.map((type, i) => ({ ...place, ...type, id: `club.f${i}` }));
    expect(await refusedFor(provider(fields))).toEqual([]);
  });

  it("needs a use for each field before contract 5.2", async () => {
    const quiet = provider([{ ...place, uses: [] }]);
    expect(await refusedFor(quiet, "5.1.0")).toEqual(said("field-uses club.place"));
    expect(await refusedFor(quiet)).toEqual([]);
  });
});

describe("an alias Deck Shelves refuses", () => {
  const onPlace = { field: "club.place", operator: "isKnown" };
  const onName = { field: "game.name", operator: "isKnown" };

  it.each([
    ["no kind of alias", null],
    ["no condition", { filterType: "club.top" }],
    ["a condition of no kind", { filterType: "club.top", condition: { option: 1 } }],
    ["an empty name", { filterType: "", condition: onPlace }],
    ["parts that are no list", { sortKey: "club.order", parts: onPlace }],
    ["evidence of no kind", { ruleKind: "club.rule", condition: onPlace, evidence: {} }],
  ])("for %s", async (_, alias) => {
    expect(await refusedFor(provider([place], [alias]))).toEqual(said("alias-invalid"));
  });

  it.each([{}, 5, "club.top", false])("for aliases that are no list: %o", async (aliases) => {
    const d = (fields: unknown[]) => provider(fields, aliases as unknown as []);
    expect(await refusedFor(d([place]))).toEqual(said("alias-invalid"));
    const money = { ...place, type: "money" };
    expect(await refusedFor(d([money]))).toEqual(said("field-type club.place", "alias-invalid"));
  });

  it("passes with aliases left out or null", async () => {
    expect(await refusedFor(provider([place]))).toEqual([]);
    expect(await refusedFor(provider([place], null as unknown as []))).toEqual([]);
  });

  it.each([
    ["a condition", { filterType: "club.x", condition: onName }],
    [
      "a group",
      { filterType: "club.x", condition: { match: "any", conditions: [onPlace, onName] } },
    ],
    [
      "each member of a stored list",
      {
        filterType: "club.x",
        condition: { match: "any", conditions: { option: "names", each: onName } },
      },
    ],
    ["a case", { filterType: "club.x", condition: { option: "by", cases: { name: onName } } }],
    ["a missing option", { filterType: "club.x", condition: { option: "by", ifMissing: onName } }],
    ["evidence", { ruleKind: "club.x", condition: onPlace, evidence: onName }],
    [
      "a sort part",
      { sortKey: "club.x", parts: [{ field: "club.place" }, { field: "game.name" }] },
    ],
    ["a sort part's condition", { sortKey: "club.x", parts: [{ condition: onName }] }],
  ])("for a field the provider does not declare, in %s", async (_, alias) => {
    expect(await refusedFor(provider([place], [alias]))).toEqual(said("alias-field club.x"));
  });

  const stray = { conditions: [onName], cases: { a: onName }, otherwise: onName };

  it.each([
    ["a filter type", { filterType: "club.x", condition: onPlace, evidence: onName }],
    ["a filter type", { filterType: "club.x", condition: onPlace, parts: [onName] }],
    ["a sort key", { sortKey: "club.x", parts: [{ ...stray, field: "club.place" }], ...stray }],
    ["a sort part", { sortKey: "club.x", parts: [{ condition: onPlace, field: "game.name" }] }],
    ["a field", { filterType: "club.x", condition: { ...stray, ...onPlace } }],
    [
      "the clock",
      {
        ruleKind: "club.x",
        condition: { ...stray, clock: "hour", operator: "within", value: [1] },
      },
    ],
    [
      "a group",
      { filterType: "club.x", condition: { ...stray, match: "all", conditions: [onPlace] } },
    ],
  ])("passes with a member that %s does not read", async (_, alias) => {
    expect(await refusedFor(provider([place], [alias]))).toEqual([]);
  });

  it.each([
    ["a group without conditions", { filterType: "club.x", condition: { match: "all" } }],
    ["an empty sort part", { sortKey: "club.x", parts: [{}, null] }],
  ])("is not judged for %s", async (_, alias) => {
    expect(await refusedFor(provider([place], [alias]))).toEqual([]);
  });

  it("passes when it reads the provider's fields, whatever its values hold", async () => {
    const top = {
      filterType: "club.top",
      condition: {
        match: "all",
        conditions: [
          { ...onPlace, operator: "isAnyOf", value: { option: "field", map: { field: 1 } } },
          { clock: "hour", operator: "within", value: [1, 2] },
        ],
      },
      options: [{ ...places, default: 3 }],
    };
    expect(await refusedFor(provider([place], [top]))).toEqual([]);
  });

  it("for an option out of its shape, from contract 5.1 on", async () => {
    const top = {
      filterType: "club.top",
      condition: onPlace,
      options: [{ ...places, default: 9 }],
    };
    const d = provider([place], [top]);
    expect(await refusedFor(d)).toEqual(said("parameter-default places of club.top"));
    expect(await refusedFor(d, "5.0.0")).toEqual([]);
  });
});

describe("a source's parameters Deck Shelves refuses", () => {
  const text = { name: "t", label: "T", type: "string", default: "" };
  const pick = { name: "p", label: "P", type: "enum", values: ["a", "b"], default: "a" };
  const some = { ...pick, type: "set", default: ["a"] };

  const refusedWith = (parameters: unknown, contractVersion = "5.1.0") =>
    refusedOn(contractVersion, (api) => {
      const source = {
        id: "club/picks",
        parameters: parameters as ShelfSourceParameter[],
        resolve: () => [],
      };
      api.registerShelfSource(source);
      api.registerContextAwareShelfSource(source);
    });

  const both = (reason: string) => [
    `refused registerShelfSource club/picks: ${reason}`,
    `refused registerContextAwareShelfSource club/picks: ${reason}`,
  ];

  it.each([
    ["parameter-list", {}],
    ["parameter-count", Array.from({ length: 17 }, (_, i) => ({ ...text, name: `t${i}` }))],
    ["parameter-invalid 0", [null]],
    ["parameter-name ", [{ ...text, name: "" }]],
    ["parameter-name __proto__", [{ ...text, name: "__proto__" }]],
    [`parameter-name ${"x".repeat(41)}`, [{ ...text, name: "x".repeat(41) }]],
    ["parameter-repeated t", [text, text]],
    ["parameter-type t", [{ ...text, type: "money" }]],
    ["parameter-type t", [{ ...text, type: "constructor" }]],
    ["parameter-range places", [{ ...places, min: 5, default: 5 }]],
    ["parameter-range places", [{ ...places, min: "1", default: 3 }]],
    ["parameter-step places", [{ ...places, step: 0, default: 3 }]],
    ["parameter-default places", [{ ...places, default: 9 }]],
    ["parameter-default places", [{ ...places, default: "3" }]],
    ["parameter-values p", [{ ...pick, values: [] }]],
    ["parameter-values p", [{ ...pick, values: ["a", "a"] }]],
    ["parameter-values p", [{ ...pick, values: ["a", "x".repeat(65)] }]],
    ["parameter-default p", [{ ...pick, default: "c" }]],
    ["parameter-default p", [{ ...some, default: ["a", "a"] }]],
    ["parameter-default p", [{ ...some, default: ["c"] }]],
    ["parameter-length t", [{ ...text, maxLength: 257 }]],
    ["parameter-default t", [{ ...text, maxLength: 2, default: "long" }]],
    ["parameter-default t", [{ ...text, type: "boolean" }]],
  ])("%s", async (reason, parameters) => {
    expect(await refusedWith(parameters)).toEqual(both(reason));
  });

  it("passes with each type in its shape", async () => {
    const flag = { name: "f", label: "F", type: "boolean", default: false };
    expect(
      await refusedWith([{ ...places, default: 5 }, text, pick, some, flag].map(named)),
    ).toEqual([]);
  });

  it("passes on contract 5.0, which reads none", async () => {
    expect(await refusedWith([{ ...places, default: 9 }], "5.0.0")).toEqual([]);
  });
});

const named = <T extends object>(parameter: T, i: number) => ({ ...parameter, name: `n${i}` });
