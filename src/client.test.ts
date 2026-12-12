import { afterEach, describe, expect, it, vi } from "vitest";
import type { DeckShelvesGlobal, DeckShelvesIntegration, DeckShelvesPublicAPI } from "./contract";
import type { HistoryProviderDescriptor } from "./history";
import { getApi, isReady, onReady, onTeardown, register } from "./client";

const PENDING_KEY = Symbol.for("deck-shelves/pending");
const READY = "deck-shelves:ready";
const TEARDOWN = "deck-shelves:teardown";
const RANGE = ">=5.0.0 <6.0.0";

type Entry = { integration: unknown; unsub?: () => void; canceled?: boolean };

function queue(): Entry[] | undefined {
  return (globalThis as Record<symbol, unknown>)[PENDING_KEY] as Entry[] | undefined;
}

function clearState() {
  delete (globalThis as { deckShelves?: unknown }).deckShelves;
  delete (globalThis as Record<symbol, unknown>)[PENDING_KEY];
}

function installDeckShelves(register: DeckShelvesGlobal["register"]): DeckShelvesPublicAPI {
  const api = {} as DeckShelvesPublicAPI;
  (globalThis as { deckShelves?: DeckShelvesGlobal }).deckShelves = {
    version: 5,
    contractVersion: "5.0.0",
    api,
    register,
  };
  return api;
}

function dispatch(name: string) {
  globalThis.dispatchEvent(new Event(name));
}

// Mimics the plugin's drain: registers each queued entry and keeps its live unsubscribe.
function drain() {
  const ds = (globalThis as { deckShelves?: DeckShelvesGlobal }).deckShelves;
  for (const entry of queue() ?? []) {
    entry.unsub = ds?.register(entry.integration as DeckShelvesIntegration);
  }
}

function throwing(value: unknown) {
  return () => {
    throw value;
  };
}

// A fresh client module whose package version is `version`.
async function clientBuiltWith(version: string) {
  vi.resetModules();
  vi.doMock("./version", () => ({ CONTRACT_VERSION: version }));
  return import("./client");
}

afterEach(() => {
  vi.doUnmock("./version");
  clearState();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Deck Shelves API registration", () => {
  it("registers at once when loaded; canceling calls the live unsubscribe", () => {
    const unsub = vi.fn();
    const dsRegister = vi.fn(() => unsub);
    installDeckShelves(dsRegister);

    const integration = { name: "p", apiRange: RANGE, onMount() {} };
    const off = register(integration);
    expect(dsRegister).toHaveBeenCalledWith(integration);
    expect(queue()).toBeUndefined();

    off();
    expect(unsub).toHaveBeenCalledOnce();
  });

  it("queues the integration when the plugin is not loaded", () => {
    const integration = { name: "later", apiRange: RANGE, onMount() {} };
    const off = register(integration);

    expect(queue()).toHaveLength(1);
    expect(queue()?.[0]?.integration).toBe(integration);
    off();
  });

  it("canceling a queued entry empties the queue; ready registers nothing", () => {
    const off = register({ name: "cancel-me", onMount() {} });
    off();
    expect(queue()).toHaveLength(0);

    const dsRegister = vi.fn();
    installDeckShelves(dsRegister);
    dispatch(READY);
    expect(dsRegister).not.toHaveBeenCalled();
  });

  it("registers a queued entry once on ready; cancel calls live unsubscribe", () => {
    const unsub = vi.fn();
    const dsRegister = vi.fn(() => unsub);
    const integration = { name: "ready-path", apiRange: RANGE, onMount() {} };

    const off = register(integration);
    installDeckShelves(dsRegister);
    dispatch(READY);
    dispatch(READY);
    expect(dsRegister).toHaveBeenCalledOnce();
    expect(dsRegister).toHaveBeenCalledWith(integration);

    off();
    expect(unsub).toHaveBeenCalledOnce();
  });

  it("registers at once when ready fired before the module ran", () => {
    const dsRegister = vi.fn(() => vi.fn());
    installDeckShelves(dsRegister);
    dispatch(READY);

    const integration = { name: "late-module", apiRange: RANGE, onMount() {} };
    const off = register(integration);
    expect(dsRegister).toHaveBeenCalledOnce();
    expect(dsRegister).toHaveBeenCalledWith(integration);
    expect(queue()).toBeUndefined();
    off();
  });

  it("isolates a registration error on the ready path", () => {
    const dsRegister = vi.fn(() => {
      throw new Error("boom");
    });
    const off = register({ name: "throws", onMount() {} });
    installDeckShelves(dsRegister);

    expect(() => dispatch(READY)).not.toThrow();
    expect(dsRegister).toHaveBeenCalledOnce();
    expect(queue()?.[0]?.unsub).toBeUndefined();
    expect(() => off()).not.toThrow();
  });

  it("queues when the global has no callable registration", () => {
    (globalThis as unknown as { deckShelves: unknown }).deckShelves = {
      version: 5,
      api: {},
      register: undefined,
    };
    const off = register({ name: "no-register", onMount() {} });
    expect(queue()).toHaveLength(1);
    off();
  });

  it("stops listening when ready fires while the plugin is not loaded", () => {
    const off = register({ name: "early-ready", onMount() {} });
    dispatch(READY);
    expect(queue()).toHaveLength(1);

    const dsRegister = vi.fn(() => vi.fn());
    installDeckShelves(dsRegister);
    dispatch(READY);
    expect(dsRegister).not.toHaveBeenCalled();
    off();
  });

  it("appends to an existing queue under the shared key", () => {
    const existing: Entry[] = [];
    (globalThis as Record<symbol, unknown>)[PENDING_KEY] = existing;

    const off = register({ name: "shared", onMount() {} });
    expect(queue()).toBe(existing);
    expect(existing).toHaveLength(1);
    off();
    expect(existing).toHaveLength(0);
  });

  it("reads the api and readiness in both states without a queue", () => {
    expect(isReady()).toBe(false);
    expect(getApi()).toBeNull();
    expect(queue()).toBeUndefined();

    const api = installDeckShelves(vi.fn());
    expect(isReady()).toBe(true);
    expect(getApi()).toBe(api);
    expect(queue()).toBeUndefined();
  });

  it("fires ready on a later microtask when the plugin is loaded", async () => {
    const api = installDeckShelves(vi.fn());
    const cb = vi.fn();
    onReady(cb);
    expect(cb).not.toHaveBeenCalled();
    await Promise.resolve();
    await Promise.resolve();
    expect(cb).toHaveBeenCalledOnce();
    expect(cb).toHaveBeenCalledWith(api);
  });

  it("suppresses ready when unsubscribed before the microtask", async () => {
    installDeckShelves(vi.fn());
    const cb = vi.fn();
    const off = onReady(cb);
    off();
    await Promise.resolve();
    await Promise.resolve();
    expect(cb).not.toHaveBeenCalled();
  });

  it("fires ready once on the ready event", () => {
    const cb = vi.fn();
    onReady(cb);
    expect(cb).not.toHaveBeenCalled();
    const api = installDeckShelves(vi.fn());
    dispatch(READY);
    expect(cb).toHaveBeenCalledOnce();
    expect(cb).toHaveBeenCalledWith(api);
  });

  it("fires ready once even if the event repeats", () => {
    const cb = vi.fn();
    onReady(cb);
    installDeckShelves(vi.fn());
    dispatch(READY);
    dispatch(READY);
    expect(cb).toHaveBeenCalledOnce();
  });

  it("does not fire ready after unsubscribe", () => {
    const cb = vi.fn();
    const off = onReady(cb);
    off();
    installDeckShelves(vi.fn());
    dispatch(READY);
    expect(cb).not.toHaveBeenCalled();
  });

  it("isolates an error thrown by the ready callback", () => {
    const cb = vi.fn(() => {
      throw new Error("boom");
    });
    onReady(cb);
    installDeckShelves(vi.fn());
    expect(() => dispatch(READY)).not.toThrow();
    expect(cb).toHaveBeenCalledOnce();
  });

  it("fires teardown on every teardown event", () => {
    const cb = vi.fn();
    const off = onTeardown(cb);
    dispatch(TEARDOWN);
    dispatch(TEARDOWN);
    expect(cb).toHaveBeenCalledTimes(2);
    off();
  });

  it("stops teardown after unsubscribe", () => {
    const cb = vi.fn();
    const off = onTeardown(cb);
    off();
    dispatch(TEARDOWN);
    expect(cb).not.toHaveBeenCalled();
  });

  it("isolates an error thrown by the teardown callback", () => {
    const cb = vi.fn(() => {
      throw new Error("boom");
    });
    const off = onTeardown(cb);
    expect(() => dispatch(TEARDOWN)).not.toThrow();
    expect(cb).toHaveBeenCalledOnce();
    off();
  });

  it("ignores missing event methods", () => {
    vi.stubGlobal("addEventListener", undefined);
    vi.stubGlobal("removeEventListener", undefined);

    const off = register({ name: "no-events", onMount() {} });
    expect(queue()).toHaveLength(1);
    const offReady = onReady(() => {});
    const offTeardown = onTeardown(() => {});
    expect(typeof offReady).toBe("function");
    expect(typeof offTeardown).toBe("function");
    expect(() => {
      off();
      offReady();
      offTeardown();
    }).not.toThrow();
    expect(queue()).toHaveLength(0);
  });

  it("ignores event methods that throw", () => {
    const throwing = () => {
      throw new Error("no events here");
    };
    vi.stubGlobal("addEventListener", throwing);
    vi.stubGlobal("removeEventListener", throwing);

    const off = register({ name: "throwing-events", onMount() {} });
    expect(queue()).toHaveLength(1);
    const offReady = onReady(() => {});
    const offTeardown = onTeardown(() => {});
    expect(() => {
      off();
      offReady();
      offTeardown();
    }).not.toThrow();
    expect(queue()).toHaveLength(0);
  });

  it("touches nothing on the global object until the first call", async () => {
    vi.resetModules();
    clearState();
    const fresh = await import("./client");
    expect(queue()).toBeUndefined();
    expect("deckShelves" in globalThis).toBe(false);
    expect(fresh.isReady()).toBe(false);
    expect(queue()).toBeUndefined();
  });

  it("ends the ready notification when ready fires while not loaded", () => {
    const cb = vi.fn();
    onReady(cb);
    dispatch(READY);
    expect(cb).not.toHaveBeenCalled();
    installDeckShelves(vi.fn());
    dispatch(READY);
    expect(cb).not.toHaveBeenCalled();
  });

  it("skips an entry the drain registered; cancel calls its unsubscribe", () => {
    const unsub = vi.fn();
    const dsRegister = vi.fn(() => unsub);
    const off = register({ name: "drained", onMount() {} });

    installDeckShelves(dsRegister);
    drain();
    dispatch(READY);
    expect(dsRegister).toHaveBeenCalledOnce();

    off();
    expect(unsub).toHaveBeenCalledOnce();
  });

  it("sends queued-path errors to onError and direct-path ones to the caller", () => {
    const onError = vi.fn();

    const offRefused = register({ name: "refused", onMount() {} }, { onError });
    installDeckShelves(throwing(new Error("refused")));
    expect(() => dispatch(READY)).not.toThrow();
    expect(onError).toHaveBeenCalledOnce();
    expect(onError).toHaveBeenLastCalledWith({ code: "register-failed", message: "refused" });
    offRefused();
    expect(onError).toHaveBeenCalledOnce();
    clearState();

    const offBusy = register({ name: "busy", onMount() {} }, { onError });
    installDeckShelves(() => throwing(new Error("busy")));
    dispatch(READY);
    expect(() => offBusy()).not.toThrow();
    expect(onError).toHaveBeenCalledTimes(2);
    expect(onError).toHaveBeenLastCalledWith({ code: "unregister-failed", message: "busy" });

    installDeckShelves(throwing(new Error("direct")));
    expect(() => register({ name: "direct", onMount() {} }, { onError })).toThrow("direct");
    expect(onError).toHaveBeenCalledTimes(2);
  });

  it("sends callback errors to onError and isolates onError's own", async () => {
    const fail = throwing(new Error("callback"));
    const onReadyError = vi.fn();
    const onTeardownError = vi.fn();
    onReady(fail, { onError: onReadyError });
    const offTeardown = onTeardown(fail, { onError: onTeardownError });

    installDeckShelves(vi.fn());
    expect(() => dispatch(READY)).not.toThrow();
    expect(() => dispatch(TEARDOWN)).not.toThrow();
    expect(onReadyError).toHaveBeenCalledOnce();
    expect(onReadyError).toHaveBeenCalledWith({ code: "callback-failed", message: "callback" });
    expect(onTeardownError).toHaveBeenCalledOnce();
    expect(onTeardownError).toHaveBeenCalledWith({ code: "callback-failed", message: "callback" });
    offTeardown();

    // Loaded, the ready callback runs on a microtask, where a throwing onError must not leave an
    // unhandled rejection.
    const onErrorThrows = vi.fn(throwing(new Error("onError")));
    onReady(fail, { onError: onErrorThrows });
    const offThrowing = onTeardown(fail, { onError: onErrorThrows });
    await Promise.resolve();
    await Promise.resolve();
    expect(() => dispatch(TEARDOWN)).not.toThrow();
    expect(onErrorThrows).toHaveBeenCalledTimes(2);
    offThrowing();
  });

  it("reports a code and a message from any thrown value", () => {
    const reports: unknown[] = [];
    for (const value of ["plain text", Object.create(null)]) {
      register({ name: "odd-throw", onMount() {} }, { onError: (error) => reports.push(error) });
      installDeckShelves(throwing(value));
      dispatch(READY);
      clearState();
    }
    expect(reports).toStrictEqual([
      { code: "register-failed", message: "plain text" },
      { code: "register-failed", message: "" },
    ]);
  });

  it("keeps onError in the client and calls it only for isolated errors", () => {
    const onError = vi.fn();
    const unsub = vi.fn();
    const dsRegister = vi.fn(() => unsub);

    const queued = { name: "queued", apiRange: RANGE, onMount() {} };
    const offQueued = register(queued, { onError });
    expect(Object.keys(queue()?.[0] ?? {})).toEqual(["integration"]);
    installDeckShelves(dsRegister);
    dispatch(READY);

    const direct = { name: "direct", apiRange: RANGE, onMount() {} };
    const offDirect = register(direct, { onError });
    expect(dsRegister.mock.calls).toEqual([[queued], [direct]]);

    offQueued();
    offDirect();
    expect(unsub).toHaveBeenCalledTimes(2);
    expect(onError).not.toHaveBeenCalled();
  });

  it("isolates an error thrown by a registration's error callback", () => {
    const onError = vi.fn(throwing(new Error("onError")));

    const offRefused = register({ name: "refused", onMount() {} }, { onError });
    installDeckShelves(throwing(new Error("refused")));
    expect(() => dispatch(READY)).not.toThrow();
    expect(() => offRefused()).not.toThrow();
    expect(queue()).toHaveLength(0);
    clearState();

    const offBusy = register({ name: "busy", onMount() {} }, { onError });
    installDeckShelves(() => throwing(new Error("busy")));
    dispatch(READY);
    expect(() => offBusy()).not.toThrow();
    expect(onError).toHaveBeenCalledTimes(2);
    expect(queue()).toHaveLength(0);
  });

  it("leaves a history provider's queries and answers to Deck Shelves", async () => {
    const providers = new Set<HistoryProviderDescriptor>();
    const api = installDeckShelves((integration) => {
      integration.onMount(api);
      return () => providers.clear();
    });
    api.registerHistoryProvider = (provider) => {
      providers.add(provider);
      return () => providers.delete(provider);
    };
    const onError = vi.fn();
    const off = register(
      {
        name: "history",
        apiRange: RANGE,
        onMount(mounted) {
          mounted.registerHistoryProvider({
            id: "hist",
            displayName: "History",
            metrics: [
              {
                id: "hist.sessions",
                displayName: "Sessions",
                kind: "count",
                unit: "sessions",
                schemaVersion: 1,
                scopes: ["signed-in"],
              },
            ],
            resolve: () => Promise.reject(new Error("no history")),
          });
        },
      },
      { onError },
    );

    const [provider] = providers;
    const query = {
      from: 0,
      to: 86_400_000,
      timeZone: "UTC",
      metrics: ["hist.sessions"],
      scope: "signed-in",
    } as const;
    await expect(provider?.resolve(query, new AbortController().signal)).rejects.toThrow(
      "no history",
    );
    expect(onError).not.toHaveBeenCalled();
    expect(queue()).toBeUndefined();

    off();
    expect(providers.size).toBe(0);
  });

  it("hands its own range on every path to an integration without one", async () => {
    const client = await clientBuiltWith("5.2.0");
    const received: DeckShelvesIntegration[] = [];
    const record = (integration: DeckShelvesIntegration) => {
      received.push(integration);
      return () => {};
    };
    const direct = { name: "direct", onMount() {} };
    const onReadyPath = { name: "ready", onMount() {} };
    const drained = { name: "drained", onMount() {} };

    installDeckShelves(record);
    client.register(direct);
    clearState();
    client.register(onReadyPath);
    installDeckShelves(record);
    dispatch(READY);
    clearState();
    client.register(drained);
    installDeckShelves(record);
    drain();

    expect(received.map((integration) => integration.apiRange)).toEqual([
      ">=5.2.0 <6.0.0",
      ">=5.2.0 <6.0.0",
      ">=5.2.0 <6.0.0",
    ]);
    expect(received.map((integration) => integration.name)).toEqual(["direct", "ready", "drained"]);
    for (const caller of [direct, onReadyPath, drained]) expect("apiRange" in caller).toBe(false);
  });

  it("hands an integration with a range of its own as it is", async () => {
    const client = await clientBuiltWith("5.2.0");
    const dsRegister = vi.fn((_: DeckShelvesIntegration) => () => {});
    const ranged = { name: "ranged", apiRange: ">=5.1.0 <6.0.0", onMount() {} };
    const malformed = { name: "malformed", apiRange: "^5.0.0", onMount() {} };

    client.register(malformed);
    installDeckShelves(dsRegister);
    dispatch(READY);
    client.register(ranged);

    expect(dsRegister.mock.calls).toEqual([[malformed], [ranged]]);
    expect(dsRegister.mock.calls[0]?.[0]).toBe(malformed);
    expect(dsRegister.mock.calls[1]?.[0]).toBe(ranged);
  });

  it("names a pre-release in its own range", async () => {
    const client = await clientBuiltWith("5.0.0-beta.2");
    const dsRegister = vi.fn((_: DeckShelvesIntegration) => () => {});
    installDeckShelves(dsRegister);
    client.register({ name: "early", onMount() {} });
    expect(dsRegister.mock.calls[0]?.[0].apiRange).toBe(">=5.0.0-beta.2 <6.0.0");
  });

  it("hands the same derived object each time one object registers", async () => {
    const client = await clientBuiltWith("5.0.0");
    const registered = new Set<DeckShelvesIntegration>();
    const register = (integration: DeckShelvesIntegration) => {
      registered.add(integration);
      return () => {};
    };
    class Integration {
      name = "class";
      mounted = 0;
      onMount() {
        this.mounted++;
      }
    }
    const integration = new Integration();

    installDeckShelves(register);
    client.register(integration);
    client.register(integration);
    clearState();
    client.register(integration);
    installDeckShelves(register);
    drain();

    expect(registered.size).toBe(1);
    const [handed] = registered;
    expect(handed).not.toBe(integration);
    expect(typeof handed?.onMount).toBe("function");
    expect(handed?.apiRange).toBe(">=5.0.0 <6.0.0");
    expect(Object.keys(integration)).toEqual(["name", "mounted"]);
  });
});
