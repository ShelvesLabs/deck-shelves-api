// `@deck-shelves/api/testing`: checks an integration the way Deck Shelves judges and mounts it, on
// a stand-in API, so a plugin's own tests catch what Deck Shelves would refuse or release.

import type { DeckShelvesIntegration } from "./contract";
import { parseRange, satisfies } from "./range";
import { createStandInApi, type StandInApi, type StandInRegistration } from "./stand-in";

export type { StandInApi, StandInRegistration } from "./stand-in";
export { createStandInApi } from "./stand-in";

/** What a check found:
 *  `invalid`, no name, no `onMount` or a range outside the grammar;
 *  `out-of-range`, a range that does not take the contract version;
 *  `mount-failed` and `unmount-failed`, a callback that threw, rejected or took too long;
 *  `invalid-id`, a descriptor without an id;
 *  `duplicate-id`, two registrations of one kind under one id; Deck Shelves takes the second and
 *  drops the first, so this points at a slip rather than a refusal;
 *  `foreign-id`, a field or metric id outside its provider's, or a provider id with a dot;
 *  `late-call`, a call through the API after the mount ended;
 *  `remount-differs`, a second mount that registers other ids than the first.
 *
 *  @since 5.1.0 */
export type ConformanceCode =
  | "invalid"
  | "out-of-range"
  | "mount-failed"
  | "unmount-failed"
  | "invalid-id"
  | "duplicate-id"
  | "foreign-id"
  | "late-call"
  | "remount-differs";

/** @since 5.1.0 */
export interface ConformanceProblem {
  readonly code: ConformanceCode;
  readonly message: string;
}

/** @since 5.1.0 */
export interface ConformanceOptions {
  /** The contract version to judge the range against; this package's when left out. */
  contractVersion?: string;
  /** How long a mount or an unmount may take, in milliseconds; 5000, as in Deck Shelves. */
  timeout?: number;
}

/** @since 5.1.0 */
export interface ConformanceReport {
  /** True when no problem was found. */
  readonly ok: boolean;
  readonly problems: ReadonlyArray<ConformanceProblem>;
  /** What the first mount registered, as `member id`. */
  readonly registered: ReadonlyArray<string>;
}

type Found = ConformanceProblem[];

const MOUNT_MS = 5000;

declare const __PACKAGE_VERSION__: string;
// Worked out here as the client does, so this entry shares no code with the main one.
const CONTRACT_VERSION = __PACKAGE_VERSION__.replace(/^(\d+\.\d+)\.\d+$/, "$1.0");

const ownRange = (version: string) => `>=${version} <${Number.parseInt(version, 10) + 1}.0.0`;

function rangeProblem(range: string, version: string): ConformanceProblem | undefined {
  if (!parseRange(range))
    return { code: "invalid", message: `range outside the grammar: ${range}` };
  if (!satisfies(range, version))
    return { code: "out-of-range", message: `${range} does not take ${version}` };
  return undefined;
}

function judge(
  integration: DeckShelvesIntegration,
  version: string,
): ConformanceProblem | undefined {
  const named = typeof integration?.name === "string" && integration.name !== "";
  if (!named || typeof integration.onMount !== "function")
    return { code: "invalid", message: "an integration needs a name and onMount" };
  return rangeProblem(integration.apiRange ?? ownRange(version), version);
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

async function settle(call: () => unknown, timeout: number): Promise<string | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<string>((resolve) => {
    timer = setTimeout(() => resolve(`took more than ${timeout} ms`), timeout);
  });
  const done = Promise.resolve()
    .then(call)
    .then(
      () => undefined,
      (error: unknown) => messageOf(error),
    );
  const outcome = await Promise.race([done, late]);
  clearTimeout(timer);
  return outcome;
}

const idOf = (r: StandInRegistration) => (r.descriptor as { id?: unknown } | null)?.id;
const KEYED = (r: StandInRegistration) => r.member !== "registerTranslations";

function idProblem(r: StandInRegistration, seen: Set<string>): ConformanceProblem | undefined {
  const id = idOf(r);
  const key = `${r.member} ${String(id)}`;
  if (typeof id !== "string" || id === "")
    return { code: "invalid-id", message: `${r.member} without an id` };
  if (seen.has(key)) return { code: "duplicate-id", message: key };
  seen.add(key);
  return undefined;
}

function checkIds(registered: readonly StandInRegistration[], found: Found) {
  const seen = new Set<string>();
  for (const r of registered.filter(KEYED)) {
    const problem = idProblem(r, seen);
    if (problem) found.push(problem);
  }
}

// A data provider's fields and a history provider's metrics sit under the provider's id.
const NESTED: Readonly<Record<string, string>> = {
  registerDataProvider: "fields",
  registerHistoryProvider: "metrics",
};

function nestedProblems(r: StandInRegistration): ConformanceProblem[] {
  const d = r.descriptor as Record<string, unknown>;
  const id = String(d.id);
  const items = (d[NESTED[r.member] as string] ?? []) as ReadonlyArray<{ id?: unknown }>;
  const outside = items
    .filter((item) => !String(item.id).startsWith(`${id}.`))
    .map(
      (item): ConformanceProblem => ({
        code: "foreign-id",
        message: `${String(item.id)} is not under ${id}`,
      }),
    );
  const dotted: ConformanceProblem[] = id.includes(".")
    ? [{ code: "foreign-id", message: `${id} holds a dot` }]
    : [];
  return [...dotted, ...outside];
}

function checkNested(registered: readonly StandInRegistration[], found: Found) {
  for (const r of registered.filter((entry) => entry.member in NESTED))
    found.push(...nestedProblems(r));
}

const keysOf = (registered: readonly StandInRegistration[]) =>
  registered.filter(KEYED).map((r) => `${r.member} ${String(idOf(r))}`);

async function mountOnce(
  integration: DeckShelvesIntegration,
  stand: StandInApi,
  timeout: number,
  found: Found,
): Promise<string[] | undefined> {
  const failed = await settle(() => integration.onMount(stand.api), timeout);
  if (failed) {
    found.push({ code: "mount-failed", message: failed });
    stand.end();
    return undefined;
  }
  const registered = stand.registrations();
  checkIds(registered, found);
  checkNested(registered, found);
  const ended = await settle(() => integration.onUnmount?.(), timeout);
  if (ended) found.push({ code: "unmount-failed", message: ended });
  stand.end();
  return keysOf(registered);
}

const sameList = (a: readonly string[], b: readonly string[]) =>
  [...a].sort().join("\n") === [...b].sort().join("\n");

/** Judges an integration as Deck Shelves does, mounts it on a stand-in API, ends the mount, mounts
 *  it again, and reports what Deck Shelves would refuse, fail or release. An integration without
 *  `apiRange` is judged by the range `register` fills in, this package's own; Deck Shelves refuses
 *  one handed to its global without a range.
 *
 *  @example
 *  ```ts
 *  const report = await checkIntegration(integration);
 *  expect(report.problems).toEqual([]);
 *  ```
 *
 *  @since 5.1.0 */
export async function checkIntegration(
  integration: DeckShelvesIntegration,
  options: ConformanceOptions = {},
): Promise<ConformanceReport> {
  const version = options.contractVersion ?? CONTRACT_VERSION;
  const refused = judge(integration, version);
  if (refused) return { ok: false, problems: [refused], registered: [] };
  const found = await mountTwice(integration, version, options.timeout ?? MOUNT_MS);
  return { ok: found.problems.length === 0, ...found };
}

async function mountTwice(integration: DeckShelvesIntegration, version: string, timeout: number) {
  const problems: Found = [];
  const first = createStandInApi(version);
  const registered = (await mountOnce(integration, first, timeout, problems)) ?? [];
  // A timer the plugin left behind would call after the end.
  await new Promise((resolve) => setTimeout(resolve, 0));
  if (first.lateCalls > 0)
    problems.push({ code: "late-call", message: `${first.lateCalls} calls after the end` });
  const again = await mountOnce(integration, createStandInApi(version), timeout, []);
  if (again && !sameList(again, registered))
    problems.push({ code: "remount-differs", message: "the second mount registered other ids" });
  return { problems, registered };
}
