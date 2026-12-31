// Why Deck Shelves refuses a data provider or a shelf source for what its descriptor declares,
// under the reasons it keeps itself. What takes its query engine to judge is left out.

type Members = Readonly<Record<string, unknown>>;
type Rules<T> = ReadonlyArray<readonly [reason: string, holds: (value: T) => boolean]>;

const isMembers = (v: unknown): v is Members => !!v && typeof v === "object" && !Array.isArray(v);
const isTextUpTo = (v: unknown, max: number) => typeof v === "string" && [...v].length <= max;
const isDistinct = (list: readonly unknown[]) => new Set(list).size === list.length;
const isOneOf = (names: string, v: unknown) => names.split(" ").includes(v as string);

const broken = <T>(rules: Rules<T>, value: T) => rules.find(([, holds]) => !holds(value))?.[0];

interface Parameter {
  readonly name: string;
  readonly type: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly values: readonly unknown[];
  readonly maxLength?: number;
  readonly default: unknown;
}

const areValues = ({ values }: Parameter) =>
  Array.isArray(values) &&
  values.length > 0 &&
  values.length <= 32 &&
  values.every((v) => isTextUpTo(v, 64)) &&
  isDistinct(values);

// What each type declares, then its default: a value the parameter takes.
const PARAMETER = new Map<string, Rules<Parameter>>([
  ["boolean", [["parameter-default", (p) => typeof p.default === "boolean"]]],
  [
    "number",
    [
      ["parameter-range", (p) => [p.min, p.max].every(Number.isFinite) && p.min < p.max],
      ["parameter-step", (p) => Number.isFinite(p.step) && p.step > 0],
      [
        "parameter-default",
        ({ default: d, min, max }) => typeof d === "number" && d >= min && d <= max,
      ],
    ],
  ],
  [
    "enum",
    [
      ["parameter-values", areValues],
      ["parameter-default", (p) => p.values.includes(p.default)],
    ],
  ],
  [
    "string",
    [
      [
        "parameter-length",
        ({ maxLength: max = 256 }) => Number.isFinite(max) && max >= 1 && max <= 256,
      ],
      ["parameter-default", (p) => isTextUpTo(p.default, p.maxLength ?? 256)],
    ],
  ],
  [
    "set",
    [
      ["parameter-values", areValues],
      [
        "parameter-default",
        ({ default: d, values }) =>
          Array.isArray(d) && isDistinct(d) && d.every((v) => values.includes(v)),
      ],
    ],
  ],
]);

function parameterReason(p: Parameter, earlier: ReadonlyArray<Parameter>): string | undefined {
  const shape: Rules<Parameter> = [
    ["parameter-invalid", isMembers],
    ["parameter-name", ({ name }) => !["", "__proto__"].includes(name) && isTextUpTo(name, 40)],
    ["parameter-repeated", ({ name }) => earlier.every((other) => other?.name !== name)],
    ["parameter-type", ({ type }) => PARAMETER.has(type)],
  ];
  return broken(shape, p) ?? broken(PARAMETER.get(p.type) ?? [], p);
}

// The first parameter refused: the reason, then its name or its place.
function parametersReason(given: unknown = []): string | undefined {
  if (!Array.isArray(given)) return "parameter-list";
  if (given.length > 16) return "parameter-count";
  return given
    .map((p, at) => {
      const reason = parameterReason(p, given.slice(0, at));
      return reason && `${reason} ${p?.name ?? at}`;
    })
    .find(Boolean);
}

const isFilled = (list: unknown) => Array.isArray(list) && list.length > 0;
const isUse = (v: unknown) => isOneOf("filter sort widget", v);
const TYPES = "boolean number percentage enum string duration date datetime set";
const FIELD: Rules<Members> = [
  ["field-scope", (f) => isOneOf("game device", f.scope)],
  ["field-type", (f) => isOneOf(TYPES, f.type)],
  ["field-enum-values", (f) => f.type !== "enum" || isFilled(f.values)],
  ["field-duration-unit", (f) => f.type !== "duration" || isOneOf("seconds minutes hours", f.unit)],
  ["field-uses", (f) => Array.isArray(f.uses) && f.uses.every(isUse)],
];

function fieldReason(field: Members, earlier: readonly Members[], minor: number) {
  if (earlier.some(({ id }) => id === field.id)) return "field-repeated";
  // A field with no use came with 5.2.
  return broken(FIELD, field) ?? (minor < 2 && !isFilled(field.uses) ? "field-uses" : undefined);
}

const inGroup = ({ conditions: c }: Members) =>
  Array.isArray(c) ? c : [isMembers(c) ? c.each : undefined];
const inChoice = ({ cases, ifMissing, ifEmpty, otherwise }: Members) => [
  ...(isMembers(cases) ? Object.values(cases) : []),
  ifMissing,
  ifEmpty,
  otherwise,
];

// A condition is of the first kind it is marked as, a choice without a mark. What its kind does not
// read is left out, as Deck Shelves leaves it.
function fieldsRead(d: unknown): unknown[] {
  if (!isMembers(d)) return [];
  if ("match" in d) return inGroup(d).flatMap(fieldsRead);
  if ("field" in d) return [d.field];
  return "clock" in d ? [] : inChoice(d).flatMap(fieldsRead);
}

function fieldsOfPart(part: unknown): unknown[] {
  if (!isMembers(part)) return [];
  if ("condition" in part) return fieldsRead(part.condition);
  return "field" in part ? [part.field] : [];
}

const isCondition = (v: unknown) =>
  isMembers(v) &&
  (typeof v.option === "string" || ["field", "clock", "match"].some((name) => name in v));

interface Kind {
  /** The member that names an alias of the kind. */
  readonly name: string;
  readonly holds: (a: Members) => boolean;
  readonly reads: (a: Members) => unknown[];
}

const KINDS: readonly Kind[] = [
  {
    name: "filterType",
    holds: (a) => isCondition(a.condition),
    reads: (a) => fieldsRead(a.condition),
  },
  {
    name: "ruleKind",
    holds: (a) => isCondition(a.condition) && (!("evidence" in a) || isCondition(a.evidence)),
    reads: (a) => [a.condition, a.evidence].flatMap(fieldsRead),
  },
  {
    name: "sortKey",
    holds: (a) => Array.isArray(a.parts),
    reads: (a) => (a.parts as unknown[]).flatMap(fieldsOfPart),
  },
];

function aliasReason(alias: unknown, fields: readonly unknown[], minor: number) {
  const a = isMembers(alias) ? alias : {};
  const kind = KINDS.find(({ name, holds }) => a[name] && typeof a[name] === "string" && holds(a));
  if (!kind) return "alias-invalid";
  const reason = parametersReason(minor < 1 ? undefined : a.options);
  if (reason) return `${reason} of ${a[kind.name]}`;
  return kind.reads(a).every((id) => fields.includes(id))
    ? undefined
    : `alias-field ${a[kind.name]}`;
}

function providerReasons(d: Members, minor: number): (string | undefined)[] {
  const { fields } = d;
  // Null counts as left out.
  const aliases = d.aliases ?? [];
  if (typeof d.resolve !== "function" || !Array.isArray(fields)) return ["invalid"];
  const ids = fields.map((field) => field?.id);
  const ofFields = fields.filter(isMembers).map((field, at, all) => {
    const reason = fieldReason(field, all.slice(0, at), minor);
    return reason && `${reason} ${field.id}`;
  });
  if (!Array.isArray(aliases)) return [...ofFields, "alias-invalid"];
  return [...ofFields, ...aliases.map((alias) => aliasReason(alias, ids, minor))];
}

const SOURCES = ["registerShelfSource", "registerContextAwareShelfSource"];

/** What Deck Shelves refuses a registration for, on a contract 5 of that minor: each reason with
 *  what it falls on. */
export function reasonsOf(member: string, d: Members, minor: number): string[] {
  const reasons = member === "registerDataProvider" ? providerReasons(d, minor) : [];
  // Contract 5.0 reads no parameters.
  if (minor > 0 && SOURCES.includes(member)) reasons.push(parametersReason(d.parameters));
  return reasons.filter((reason) => reason !== undefined);
}
