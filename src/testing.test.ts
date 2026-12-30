import { describe, expect, it, vi } from "vitest";
import type { DeckShelvesIntegration, DeckShelvesPublicAPI } from "./contract";
import { satisfies } from "./range";
import { checkIntegration, createStandInApi } from "./testing";

const codes = async (integration: DeckShelvesIntegration, contractVersion = "5.1.0") =>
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

  it("refuses what Deck Shelves refuses, without mounting", async () => {
    const onMount = vi.fn();
    expect(await codes({ name: "", onMount })).toEqual(["invalid"]);
    expect(await codes({ name: "club", apiRange: "^5.0.0", onMount })).toEqual(["invalid"]);
    expect(await codes({ name: "club", apiRange: ">=5.2.0 <6.0.0", onMount })).toEqual([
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

describe("the stand-in API", () => {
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
