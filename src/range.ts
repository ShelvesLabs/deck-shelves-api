// The contract range grammar Deck Shelves judges an integration by: comparators on full versions,
// sets of them separated by spaces, sets joined by `||`. A comparator without an operator is `=`,
// an operator may stand apart from its version, and a version may start with `v` and carry build
// metadata, which no comparison reads.

interface Version {
  readonly core: readonly [number, number, number];
  readonly pre: readonly string[];
}

interface Comparator {
  readonly op: ">=" | ">" | "<=" | "<" | "=";
  readonly version: Version;
}

const VERSION =
  /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z.-]+)?$/i;
const COMPARATOR = /^(>=|<=|>|<|=)?(.+)$/;

export function parseVersion(text: string): Version | undefined {
  const m = VERSION.exec(text.trim());
  if (!m) return undefined;
  return { core: [Number(m[1]), Number(m[2]), Number(m[3])], pre: m[4] ? m[4].split(".") : [] };
}

const isNumber = (part: string) => /^\d+$/.test(part);

function comparePart(a: string, b: string): number {
  // Numeric identifiers come before the others.
  const byKind = Number(!isNumber(a)) - Number(!isNumber(b));
  if (byKind !== 0) return byKind;
  if (isNumber(a)) return Number(a) - Number(b);
  return a < b ? -1 : Number(a > b);
}

function comparePre(a: readonly string[], b: readonly string[]): number {
  if (a.length === 0 || b.length === 0) return b.length - a.length;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const order = comparePart(a[i] as string, b[i] as string);
    if (order !== 0) return order;
  }
  return a.length - b.length;
}

export function compareVersions(a: Version, b: Version): number {
  const core = a.core.findIndex((part, i) => part !== b.core[i]);
  if (core >= 0) return (a.core[core] as number) - (b.core[core] as number);
  return comparePre(a.pre, b.pre);
}

function comparatorOf(text: string): Comparator | undefined {
  const m = COMPARATOR.exec(text);
  const version = m ? parseVersion(m[2] as string) : undefined;
  return m && version ? { op: (m[1] ?? "=") as Comparator["op"], version } : undefined;
}

/** The range's sets of comparators, or none when it is outside the grammar. */
export function parseRange(range: string): Comparator[][] | undefined {
  const sets = range.split("||").map((set) =>
    set
      .trim()
      .replace(/(>=|<=|>|<|=)\s+/g, "$1")
      .split(/\s+/)
      .map(comparatorOf),
  );
  const valid = sets.every((set) => set.length > 0 && set.every((c) => c !== undefined));
  return valid ? (sets as Comparator[][]) : undefined;
}

const PASSES: Record<Comparator["op"], (order: number) => boolean> = {
  ">=": (order) => order >= 0,
  ">": (order) => order > 0,
  "<=": (order) => order <= 0,
  "<": (order) => order < 0,
  "=": (order) => order === 0,
};

const sameCore = (a: Version, b: Version) => a.core.every((part, i) => part === b.core[i]);

// A pre-release satisfies a set only when one of its comparators names a pre-release of the same
// version.
function allowsPre(set: readonly Comparator[], version: Version): boolean {
  if (version.pre.length === 0) return true;
  return set.some((c) => c.version.pre.length > 0 && sameCore(c.version, version));
}

function satisfiesSet(set: readonly Comparator[], version: Version): boolean {
  const inSet = set.every((c) => PASSES[c.op](compareVersions(version, c.version)));
  return inSet && allowsPre(set, version);
}

/** Whether `version` is in `range`; false when either is outside the grammar. */
export function satisfies(range: string, version: string): boolean {
  const sets = parseRange(range);
  const parsed = parseVersion(version);
  if (!sets || !parsed) return false;
  return sets.some((set) => satisfiesSet(set, parsed));
}

/** The minor of a version 5 contract; past every minor for a version of another major or outside
 *  the grammar. */
export function contractMinor(version: string): number {
  const core = parseVersion(version)?.core;
  return core?.[0] === 5 ? core[1] : Number.POSITIVE_INFINITY;
}
