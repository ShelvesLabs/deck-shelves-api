// `@deck-shelves/api/testing`: checks an integration the way Deck Shelves judges and mounts it, on
// a stand-in API, so a plugin's own tests catch what Deck Shelves would refuse or release.

import type { DeckShelvesIntegration } from "./contract";
import { OWN_RANGE } from "./own-range";
import { contractMinor, parseRange, satisfies } from "./range";
import { reasonsOf } from "./refusals";
import { createStandInApi, type StandInApi, type StandInRegistration } from "./stand-in";
import { CONTRACT_VERSION } from "./version";

export type { StandInApi, StandInRegistration } from "./stand-in";
export { createStandInApi } from "./stand-in";

/** What a check found:
 *  `invalid`, no name, no `onMount` or a range outside the grammar;
 *  `out-of-range`, a range that does not take the contract version, the one `register` fills in
 *  for an integration without `apiRange` included;
 *  `mount-failed` and `unmount-failed`, a callback that threw, rejected or took too long; the
 *  message says so when only the second mount failed;
 *  `invalid-id`, a descriptor without an id;
 *  `duplicate-id`, two registrations of one kind under one id; Deck Shelves takes the second and
 *  drops the first, so this points at a slip rather than a refusal;
 *  `foreign-id`, a field or metric id outside its provider's, or a provider id with a dot;
 *  `refused`, a data provider or a shelf source refused for what it declares, with the reason: a
 *  field of an unknown shape, an alias that reads a field the provider does not declare, a
 *  parameter whose default it does not take;
 *  `late-call`, a call through the API after the mount ended;
 *  `remount-differs`, a second mount that registers other ids than the first.
 *
 *  A later version may add codes. `refused` is new in 5.2.0.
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
  | "refused"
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

interface Judging {
  /** The contract's minor. */
  readonly minor: number;
  /** How long a mount or an unmount may take. */
  readonly timeout: number;
}

const MOUNT_MS = 5000;

// Reads what the plugin made, which may throw as it is read.
function reading<T>(read: () => T, otherwise: (error: unknown) => T): T {
  try {
    return read();
  } catch (error) {
    return otherwise(error);
  }
}

const messageOf = (error: unknown) =>
  reading(
    () => String(error instanceof Error ? error.message : error),
    () => "",
  ) || "an error without a message";

function rangeProblem(range: unknown, version: string): ConformanceProblem | undefined {
  if (typeof range !== "string" || !parseRange(range))
    return { code: "invalid", message: `range outside the grammar: ${String(range)}` };
  if (!satisfies(range, version))
    return { code: "out-of-range", message: `${range} does not take ${version}` };
  return undefined;
}

function filledInProblem(version: string): ConformanceProblem | undefined {
  if (satisfies(OWN_RANGE, version)) return undefined;
  const message = `without an apiRange, register asks for ${OWN_RANGE}, which does not take ${version}`;
  return { code: "out-of-range", message };
}

function judge(
  integration: DeckShelvesIntegration,
  version: string,
): ConformanceProblem | undefined {
  const named = typeof integration?.name === "string" && integration.name !== "";
  if (!named || typeof integration.onMount !== "function")
    return { code: "invalid", message: "an integration needs a name and onMount" };
  const { apiRange } = integration;
  return apiRange === undefined ? filledInProblem(version) : rangeProblem(apiRange, version);
}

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

// The id, or none for one that is not text.
const idOf = ({ descriptor }: StandInRegistration): string =>
  reading(
    () => {
      const { id } = descriptor as { id: unknown };
      return typeof id === "string" ? id : "";
    },
    () => "",
  );
const KEYED = (r: StandInRegistration) => r.member !== "registerTranslations";
const keyOf = (r: StandInRegistration) => `${r.member} ${idOf(r)}`;

function idProblem(r: StandInRegistration, seen: Set<string>): ConformanceProblem | undefined {
  const key = keyOf(r);
  if (!idOf(r)) return { code: "invalid-id", message: `${r.member} without an id` };
  if (seen.has(key)) return { code: "duplicate-id", message: key };
  seen.add(key);
  return undefined;
}

function checkIds(registered: readonly StandInRegistration[], found: Found) {
  const seen = new Set<string>();
  for (const r of registered) {
    const problem = idProblem(r, seen);
    if (problem) found.push(problem);
  }
}

// A data provider's fields and a history provider's metrics sit under the provider's id.
const NESTED: Readonly<Record<string, string>> = {
  registerDataProvider: "fields",
  registerHistoryProvider: "metrics",
};

function foreignIds(id: string, items: unknown): string[] {
  const ids = Array.isArray(items) ? items.map((item) => String(item?.id)) : [];
  const outside = ids.filter((each) => !each.startsWith(`${id}.`) || each === `${id}.`);
  const dotted = id.includes(".") ? [`${id} holds a dot`] : [];
  return [...dotted, ...outside.map((each) => `${each} is not under ${id}`)];
}

function descriptorProblems(r: StandInRegistration, minor: number): ConformanceProblem[] {
  const d = r.descriptor as Record<string, unknown>;
  const nested = NESTED[r.member];
  const foreign = nested ? foreignIds(idOf(r), d[nested]) : [];
  return [
    ...foreign.map((message) => ({ code: "foreign-id", message }) as const),
    ...reasonsOf(r.member, d, minor).map((reason) => refused(r, reason)),
  ];
}

const refused = (r: StandInRegistration, reason: string): ConformanceProblem => ({
  code: "refused",
  message: `${keyOf(r)}: ${reason}`,
});

function checkRegistered(registered: readonly StandInRegistration[], minor: number, found: Found) {
  checkIds(registered, found);
  for (const r of registered.filter(idOf))
    found.push(
      ...reading(
        () => descriptorProblems(r, minor),
        (error) => [refused(r, messageOf(error))],
      ),
    );
}

async function mountOnce(
  integration: DeckShelvesIntegration,
  stand: StandInApi,
  { minor, timeout }: Judging,
  found: Found,
): Promise<string[] | undefined> {
  const failed = await settle(() => integration.onMount(stand.api), timeout);
  if (failed) {
    found.push({ code: "mount-failed", message: failed });
    stand.end();
    return undefined;
  }
  const registered = stand.registrations().filter(KEYED);
  checkRegistered(registered, minor, found);
  const ended = await settle(() => integration.onUnmount?.(), timeout);
  if (ended) found.push({ code: "unmount-failed", message: ended });
  stand.end();
  return registered.map(keyOf);
}

const CALLBACKS: readonly ConformanceCode[] = ["mount-failed", "unmount-failed"];

// The callbacks that failed on the second mount alone.
const failedAgain = (second: Found, first: Found): Found =>
  second
    .filter(({ code }) => CALLBACKS.includes(code) && !first.some((p) => p.code === code))
    .map(({ code, message }) => ({ code, message: `on the second mount: ${message}` }));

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
  const problem = reading(
    () => judge(integration, version),
    (error): ConformanceProblem => ({ code: "invalid", message: messageOf(error) }),
  );
  if (problem) return { ok: false, problems: [problem], registered: [] };
  const found = await mountTwice(integration, version, options.timeout ?? MOUNT_MS);
  return { ok: found.problems.length === 0, ...found };
}

async function mountTwice(integration: DeckShelvesIntegration, version: string, timeout: number) {
  const problems: Found = [];
  const judging = { minor: contractMinor(version), timeout };
  const first = createStandInApi(version);
  const registered = (await mountOnce(integration, first, judging, problems)) ?? [];
  // A timer the plugin left behind would call after the end.
  await new Promise((resolve) => setTimeout(resolve, 0));
  if (first.lateCalls > 0)
    problems.push({ code: "late-call", message: `${first.lateCalls} calls after the end` });
  const second: Found = [];
  const again = await mountOnce(integration, createStandInApi(version), judging, second);
  problems.push(...failedAgain(second, problems));
  if (again && !sameList(again, registered))
    problems.push({ code: "remount-differs", message: "the second mount registered other ids" });
  return { problems, registered };
}
