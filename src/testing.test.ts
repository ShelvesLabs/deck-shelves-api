import { describe, expect, it, vi } from "vitest";
import { register } from "./client";
import type { DeckShelvesIntegration, DeckShelvesPublicAPI } from "./contract";
import { satisfies } from "./range";
import { checkIntegration, createStandInApi } from "./testing";

const codes = async (integration: DeckShelvesIntegration, contractVersion?: string) =>
  (await checkIntegration(integration, { contractVersion, timeout: 50 })).problems.map(
    (p) => p.code,
  );

const club = (api: DeckShelvesPublicAPI) => {
  api.registerShelfSource({ id: "club/picks", label: "Picks", resolve: () => [220] });
  api.registerDataProvider({
    id: "club",
    displayName: "Club",
    fields: [
      {
        id: "club.place",
        scope: "game",
        type: "number",
        displayName: "Place",
        uses: ["sort"],
        dependsOnAccount: false,
      },
    ],
    resolve: async () => ({ cells: {}, complete: true }),
  });
  api.registerTranslations("en", { "club.title": "Club" });
};

describe("the contract range", () => {
  it.each([
    [">=5.0.0 <6.0.0", "5.1.0", true],
    [">=5.2.0 <6.0.0", "5.1.0", false],
    [">=5.0.0 <6.0.0", "5.1.0-rc.1", false],
    [">=5.1.0-0 <6.0.0", "5.1.0-rc.1", true],
    [">=5.1.0-rc.2 <6.0.0", "5.1.0-rc.10", true],
    ["=5.0.0 || >5.0.9", "5.1.0", true],
    ["^5.0.0", "5.1.0", false],
    [">=5.0 <6", "5.1.0", false],
    ["5.1.0", "5.1.0", true],
    [">= 5.0.0 < 6.0.0", "5.1.0", true],
    [">=v5.0.0 <V6.0.0", "5.1.0", true],
    [">=5.0.0+build.7 <6.0.0", "5.0.0", true],
    ["", "5.1.0", false],
  ])("%s takes %s: %s", (range, version, taken) => {
    expect(satisfies(range, version)).toBe(taken);
  });
});

describe("checking an integration", () => {
  it("passes one that registers, ends and mounts again alike", async () => {
    const report = await checkIntegration(
      { name: "club", apiRange: ">=5.0.0 <6.0.0", onMount: club },
      { contractVersion: "5.1.0" },
    );
    expect(report).toEqual({
      ok: true,
      problems: [],
      registered: ["registerShelfSource club/picks", "registerDataProvider club"],
    });
  });

  it("takes the package's own range when none is given", async () => {
    expect(await checkIntegration({ name: "club", onMount: club })).toMatchObject({ ok: true });
  });

  it("judges an integration without a range by the one register fills in", async () => {
    const received = vi.fn((_: DeckShelvesIntegration) => () => {});
    const onMount = vi.fn();
    vi.stubGlobal("deckShelves", { register: received });
    register({ name: "club", onMount });
    vi.unstubAllGlobals();
    const filled = received.mock.calls[0]?.[0].apiRange;

    const report = await checkIntegration({ name: "club", onMount }, { contractVersion: "5.0.0" });
    expect(report.problems).toEqual([
      {
        code: "out-of-range",
        message: `without an apiRange, register asks for ${filled}, which does not take 5.0.0`,
      },
    ]);
    expect(onMount).not.toHaveBeenCalled();
  });

  it("refuses what Deck Shelves refuses, without mounting", async () => {
    const onMount = vi.fn();
    expect(await codes({ name: "", onMount })).toEqual(["invalid"]);
    expect(await codes({ name: "club", apiRange: "^5.0.0", onMount })).toEqual(["invalid"]);
    expect(await codes({ name: "club", apiRange: ">=5.2.0 <6.0.0", onMount }, "5.1.0")).toEqual([
      "out-of-range",
    ]);
    expect(onMount).not.toHaveBeenCalled();
  });

  it("reports mounts and unmounts that throw, reject or take too long", async () => {
    const boom = () => {
      throw new Error("boom");
    };
    expect(await codes({ name: "a", onMount: boom })).toEqual(["mount-failed"]);
    expect(await codes({ name: "a", onMount: () => Promise.reject(new Error("no")) })).toEqual([
      "mount-failed",
    ]);
    expect(await codes({ name: "a", onMount: () => new Promise(() => {}) })).toEqual([
      "mount-failed",
    ]);
    expect(await codes({ name: "a", onMount: club, onUnmount: boom })).toEqual(["unmount-failed"]);
  });

  const boom = () => {
    throw new Error("boom");
  };
  const onlyThen = (time: number, call: () => unknown): (() => void) => {
    let calls = 0;
    return () => (++calls === time ? call() : undefined);
  };
  const problemsOf = async (onMount: () => void, onUnmount?: () => void) =>
    (await checkIntegration({ name: "a", onMount, onUnmount }, { timeout: 50 })).problems;

  it.each([
    ["throws", boom, "boom"],
    ["rejects", () => Promise.reject(new Error("no")), "no"],
    ["does not settle", () => new Promise(() => {}), "took more than 50 ms"],
  ])("says a mount or an unmount %s on the second mount alone", async (_, call, reason) => {
    const message = `on the second mount: ${reason}`;
    expect(await problemsOf(onlyThen(2, call))).toEqual([{ code: "mount-failed", message }]);
    expect(await problemsOf(() => {}, onlyThen(2, call))).toEqual([
      { code: "unmount-failed", message },
    ]);
  });

  it("reports a callback that fails on both mounts once, as the first did", async () => {
    const first = (code: string) => [{ code, message: "boom" }];
    expect(await problemsOf(boom)).toEqual(first("mount-failed"));
    expect(await problemsOf(() => {}, boom)).toEqual(first("unmount-failed"));
  });

  it("reports a second mount that fails because the first never ended", async () => {
    let mounted = false;
    const onMount = () => {
      if (mounted) throw new Error("mounted already");
      mounted = true;
    };
    expect(await problemsOf(onMount, boom)).toEqual([
      { code: "unmount-failed", message: "boom" },
      { code: "mount-failed", message: "on the second mount: mounted already" },
    ]);
  });

  it("reports an error that says nothing or cannot be read", async () => {
    const thrown = (error: unknown) => () => {
      throw error;
    };
    expect(await codes({ name: "a", onMount: thrown(new Error()) })).toEqual(["mount-failed"]);
    expect(await codes({ name: "a", onMount: thrown(Object.create(null)) })).toEqual([
      "mount-failed",
    ]);
  });

  it("reports ids missing, repeated or outside their provider", async () => {
    const found = await codes({
      name: "a",
      onMount(api) {
        api.registerSearchProvider({ id: "", displayName: "S", search: () => [] });
        api.registerOrderProvider({ id: "a", displayName: "A", order: async (ids) => ids });
        api.registerOrderProvider({ id: "a", displayName: "A", order: async (ids) => ids });
        api.registerHistoryProvider({
          id: "a.b",
          displayName: "H",
          metrics: [
            {
              id: "other.count",
              displayName: "C",
              kind: "count",
              unit: "x",
              schemaVersion: 1,
              scopes: ["device"],
            },
          ],
          resolve: async () => [],
        });
      },
    });
    expect(found).toEqual(["invalid-id", "duplicate-id", "foreign-id", "foreign-id"]);
  });

  it("reports calls made after the mount ended and a second mount that differs", async () => {
    let mounts = 0;
    let kept: DeckShelvesPublicAPI | undefined;
    const found = await codes({
      name: "a",
      onMount(api) {
        mounts += 1;
        kept = api;
        if (mounts === 1)
          api.registerSearchProvider({ id: "a", displayName: "A", search: () => [] });
      },
      onUnmount() {
        setTimeout(() => kept?.getShelves(), 0);
      },
    });
    expect(found).toEqual(["late-call", "remount-differs"]);
  });
});

// What a plugin in JavaScript may do, where no type stops it.
const loose = (onMount: (api: Record<string, (...args: unknown[]) => unknown>) => unknown) =>
  ({ name: "a", onMount }) as unknown as DeckShelvesIntegration;

describe("a plugin the types do not hold", () => {
  it.each([
    ["registerDataProvider without a descriptor", [], "invalid-id"],
    ["registerDataProvider with fields that are no list", [{ id: "a", fields: "x" }], "refused"],
    [
      "registerDataProvider with an empty field",
      [{ id: "a", fields: [null], resolve() {} }],
      "foreign-id",
    ],
    ["registerDataProvider with an id that is no text", [{ id: {} }], "invalid-id"],
    [
      "registerDataProvider with fields that throw",
      [
        {
          id: "a",
          get fields() {
            throw new Error("no");
          },
        },
      ],
      "refused",
    ],
    [
      "registerDataProvider with an id that throws",
      [
        {
          get id() {
            throw new Error("no");
          },
        },
      ],
      "invalid-id",
    ],
  ])("is reported for %s", async (_, args, code) => {
    expect(await codes(loose((api) => void api.registerDataProvider?.(...args)))).toEqual([code]);
  });

  it("is reported for a range that is no text", async () => {
    const integration = { name: "a", apiRange: 5, onMount() {} };
    expect(await codes(integration as unknown as DeckShelvesIntegration)).toEqual(["invalid"]);
  });

  it("passes with metrics that are no list, which Deck Shelves reads as none", async () => {
    const mounted = loose((api) => void api.registerHistoryProvider?.({ id: "a", metrics: 1 }));
    expect(await codes(mounted)).toEqual([]);
  });

  it("is reported for a member no contract has", async () => {
    const report = await checkIntegration(loose((api) => api.registerDataProvder?.({ id: "a" })));
    expect(report.registered).toEqual([]);
    const called = loose((api) => (api.registerDataProvder as () => void)());
    expect(await codes(called)).toEqual(["mount-failed"]);
  });
});

describe("the stand-in API", () => {
  it("goes through a promise, as any value does", async () => {
    const { api } = createStandInApi("5.1.0");
    expect(await Promise.resolve(api)).toBe(api);
    const report = await checkIntegration({
      name: "a",
      onMount: (async (given: DeckShelvesPublicAPI) => given) as unknown as () => Promise<void>,
    });
    expect(report.problems).toEqual([]);
  });

  it("holds the members of the contract asked, and no other", () => {
    const [first, later] = [createStandInApi("5.0.0").api, createStandInApi("5.1.0").api];
    expect("registerDataProvider" in first).toBe(true);
    expect("getCapabilities" in first).toBe(false);
    expect(first.registerBadgeProvider).toBeUndefined();
    expect("getCapabilities" in later).toBe(true);
    expect("registerDataProvder" in later).toBe(false);
  });

  it.each(["5.1.0-rc.1", "6.0.0", "latest"])("holds the members of 5.1 for %s", (version) => {
    expect("getCapabilities" in createStandInApi(version).api).toBe(true);
  });

  it("fails the mount of a plugin that needs a later member on an earlier contract", async () => {
    const onMount = (api: DeckShelvesPublicAPI) => void api.getCapabilities();
    const apiRange = ">=5.0.0 <6.0.0";
    expect(await codes({ name: "a", apiRange, onMount }, "5.0.0")).toEqual(["mount-failed"]);
    expect(await codes({ name: "a", apiRange, onMount }, "5.1.0")).toEqual([]);
  });

  it("keeps registrations until each is cancelled, and reads empty", () => {
    const stand = createStandInApi("5.1.0");
    const stop = stand.api.registerTranslations("en", { "a.b": "B" });
    expect(stand.registrations()).toEqual([
      { member: "registerTranslations", descriptor: "en", args: ["en", { "a.b": "B" }] },
    ]);
    stop();
    expect(stand.registrations()).toEqual([]);
    expect(stand.api.version).toBe(5);
    expect(stand.api.getShelves()).toEqual([]);
    expect(stand.api.getShelfResult("x")).toBeNull();
    expect(stand.api.refreshShelf("x")).toBeUndefined();
    expect(stand.api.getEnvironment().contractVersion).toBe("5.1.0");
    expect(stand.api.getSettingsSnapshot().enabled).toBe(true);
    expect(stand.api.getCapabilities().providers).toEqual({});
    stand.api.subscribeShelves(() => {})();
  });

  it("hands back the cancel of a plugin's texts since 5.1, and nothing on 5.0", () => {
    const texts = (version: string) => {
      const stand = createStandInApi(version);
      const given = () => stand.api.registerTranslations("en", { "a.b": "B" });
      const held = given();
      const members = stand.registrations().map((r) => r.member);
      stand.end();
      return { held, members, late: given(), after: stand.registrations(), calls: stand.lateCalls };
    };
    const members = ["registerTranslations"];
    const cancel = expect.any(Function);
    expect(texts("5.0.0")).toEqual({
      held: undefined,
      members,
      late: undefined,
      after: [],
      calls: 1,
    });
    for (const version of ["5.1.0", "5.2.0"])
      expect(texts(version)).toEqual({ held: cancel, members, late: cancel, after: [], calls: 1 });
  });

  it("fails a plugin that cancels its texts on 5.0", async () => {
    let stop = () => {};
    const plugin: DeckShelvesIntegration = {
      name: "a",
      apiRange: ">=5.0.0 <6.0.0",
      onMount(api) {
        stop = api.registerTranslations("en", { "a.b": "B" });
      },
      onUnmount: () => stop(),
    };
    expect(await codes(plugin, "5.0.0")).toEqual(["unmount-failed"]);
    expect(await codes(plugin, "5.1.0")).toEqual([]);
  });

  it("answers nothing and counts every call once ended", async () => {
    const stand = createStandInApi("5.1.0");
    stand.end();
    stand.api.registerShelfSource({ id: "a", resolve: () => [] })();
    stand.api.subscribeShelves(() => {})();
    expect(stand.api.getShelves()).toEqual([]);
    await expect(stand.api.explainShelfGame("s", 1)).resolves.toBeNull();
    expect(stand.registrations()).toEqual([]);
    expect(stand.lateCalls).toBe(4);
  });
});
