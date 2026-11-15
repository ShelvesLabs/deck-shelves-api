// The lifecycle client: registers an integration whether Deck Shelves loaded before or after the
// caller, through the `deckShelves` global, its ready and teardown events and a shared queue.

import type { Unsubscribe } from "./common";
import type {
  DeckShelvesClientError,
  DeckShelvesClientOptions,
  DeckShelvesGlobal,
  DeckShelvesIntegration,
} from "./contract";

// A registered symbol, so every copy of the client that plugins bundle shares one queue.
const PENDING_KEY = Symbol.for("deck-shelves/pending");
const READY_EVENT = "deck-shelves:ready";
const TEARDOWN_EVENT = "deck-shelves:teardown";

type PendingEntry = {
  integration: DeckShelvesIntegration;
  /** Set by the plugin's drain or the ready path once the entry is registered. */
  unsub?: Unsubscribe;
  canceled?: boolean;
};

type EventMethods = {
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
};

function getGlobal(): typeof globalThis {
  return globalThis;
}

function getDeckShelves(): DeckShelvesGlobal | null {
  const g = getGlobal() as { deckShelves?: DeckShelvesGlobal };
  return g.deckShelves ?? null;
}

function getPendingQueue(): PendingEntry[] {
  const g = getGlobal() as Record<symbol, unknown>;
  const existing = g[PENDING_KEY];
  if (Array.isArray(existing)) return existing as PendingEntry[];
  const fresh: PendingEntry[] = [];
  g[PENDING_KEY] = fresh;
  return fresh;
}

// The event methods are optional (a worker or a bare harness may lack them): a missing method,
// or one that throws, is ignored.
function listen(event: string, handler: () => void): Unsubscribe {
  const g = getGlobal() as EventMethods;
  try {
    g.addEventListener?.(event, handler);
  } catch {}
  return () => {
    try {
      g.removeEventListener?.(event, handler);
    } catch {}
  };
}

function messageOf(error: unknown): string {
  try {
    return String(error instanceof Error ? error.message : error);
  } catch {
    return "";
  }
}

// An error `onError` throws is swallowed too.
function report(
  options: DeckShelvesClientOptions | undefined,
  code: DeckShelvesClientError["code"],
  error: unknown,
): void {
  try {
    const onError = options?.onError;
    if (onError) onError({ code, message: messageOf(error) });
  } catch {}
}

/** Registers an integration now or once Deck Shelves loads; returns the call that cancels it.
 *  `onError` hears the errors of the queued path; on the direct path they are thrown. */
export function register(
  integration: DeckShelvesIntegration,
  options?: DeckShelvesClientOptions,
): Unsubscribe {
  const ds = getDeckShelves();
  if (ds && typeof ds.register === "function") {
    return ds.register(integration);
  }
  const entry: PendingEntry = { integration };
  const queue = getPendingQueue();
  queue.push(entry);
  // The plugin drains the queue when it installs the global; this listener covers a
  // registration made after the install but before the drain ran.
  const stopListening = listen(READY_EVENT, () => {
    stopListening();
    if (entry.canceled || entry.unsub) return;
    const ready = getDeckShelves();
    if (ready && typeof ready.register === "function") {
      try {
        entry.unsub = ready.register(entry.integration);
      } catch (error) {
        report(options, "register-failed", error);
      }
    }
  });
  return () => {
    entry.canceled = true;
    stopListening();
    try {
      entry.unsub?.();
    } catch (error) {
      report(options, "unregister-failed", error);
    }
    const idx = queue.indexOf(entry);
    if (idx >= 0) queue.splice(idx, 1);
  };
}

/** The live API when Deck Shelves is loaded, else null. For short-lived scripts; plugins use
 *  `register()` and get the API in `onMount`. */
export function getApi(): DeckShelvesGlobal["api"] | null {
  return getDeckShelves()?.api ?? null;
}

/** Whether Deck Shelves is loaded. */
export function isReady(): boolean {
  return getDeckShelves() !== null;
}

/** Calls `cb` once when Deck Shelves is ready, on the next microtask if it already is. An
 *  error `cb` throws goes to `onError`. */
export function onReady(
  cb: (api: DeckShelvesGlobal["api"]) => void,
  options?: DeckShelvesClientOptions,
): Unsubscribe {
  let fired = false;
  const fire = (api: DeckShelvesGlobal["api"]) => {
    if (fired) return;
    fired = true;
    try {
      cb(api);
    } catch (error) {
      report(options, "callback-failed", error);
    }
  };
  const ds = getDeckShelves();
  if (ds) {
    Promise.resolve().then(() => fire(ds.api));
    return () => {
      fired = true;
    };
  }
  const stopListening = listen(READY_EVENT, () => {
    const ready = getDeckShelves();
    if (ready) fire(ready.api);
    stopListening();
  });
  return () => {
    fired = true;
    stopListening();
  };
}

/** Calls `cb` on every Deck Shelves teardown (unload, reload, settings reset). An error `cb`
 *  throws goes to `onError`. */
export function onTeardown(cb: () => void, options?: DeckShelvesClientOptions): Unsubscribe {
  return listen(TEARDOWN_EVENT, () => {
    try {
      cb();
    } catch (error) {
      report(options, "callback-failed", error);
    }
  });
}
