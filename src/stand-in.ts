// A stand-in for the API Deck Shelves hands a mount: it keeps what is registered, reads empty, and
// counts the calls made once the mount ended.

import type { DeckShelvesPublicAPI } from "./contract";

/** One registration made through a stand-in API.
 *
 *  @since 5.1.0 */
export interface StandInRegistration {
  /** The member called, such as `registerDataProvider`. */
  readonly member: string;
  /** What was handed to it: the descriptor, or the locale for translations. */
  readonly descriptor: unknown;
  /** Every argument of the call. */
  readonly args: ReadonlyArray<unknown>;
}

/** An API to mount an integration on outside Deck Shelves.
 *
 *  @since 5.1.0 */
export interface StandInApi {
  readonly api: DeckShelvesPublicAPI;
  /** What stands registered now, in order. */
  registrations(): ReadonlyArray<StandInRegistration>;
  /** Ends the mount: everything registered is released and later calls are counted. */
  end(): void;
  /** Calls made after `end`. */
  readonly lateCalls: number;
}

const NONE_READS = new Set(["getShelfResult", "getFocusedCard", "getActiveProfile"]);

function settings(): unknown {
  const off = [
    "hideRecents",
    "recentsReplaceSource",
    "hideHomeTabs",
    "shelfHeroBackground",
    "globalHeroEnabled",
    "globalFullPageShelf",
    "smartShelvesEnabled",
    "unifiedListEnabled",
    "lightModeEnabled",
    "onlineFeaturesEnabled",
    "updateNotifyEnabled",
  ];
  const toggles = Object.fromEntries(off.map((name) => [name, false]));
  return {
    enabled: true,
    ...toggles,
    integrationsEnabled: {},
    featureToggles: {},
    activeProfileName: null,
  };
}

function reads(contractVersion: string): Record<string, () => unknown> {
  const environment = {
    pluginVersion: "0.0.0",
    apiVersion: Number.parseInt(contractVersion, 10),
    contractVersion,
    locale: "en-US",
    isGamepadUi: true,
  };
  return {
    getEnvironment: () => environment,
    getSettingsSnapshot: settings,
    getCapabilities: () => ({ contractVersion, providers: {}, features: {}, semantics: [] }),
    explainShelfGame: () => Promise.resolve(null),
  };
}

type Call = (...args: unknown[]) => unknown;

const nothing = () => {};
// What a member answers, by the start of its name; a read not listed answers an empty list.
const ANSWERS: ReadonlyArray<readonly [string, Call]> = [
  ["subscribe", () => nothing],
  ["refresh", () => undefined],
];
// Registrations and subscriptions still hand back a cancel once the mount ended.
const CANCELS = ["register", "subscribe"];

function readOf(name: string, own: Readonly<Record<string, Call>>): Call {
  const found = ANSWERS.find(([start]) => name.startsWith(start));
  if (found) return found[1];
  return own[name] ?? (() => (NONE_READS.has(name) ? null : []));
}

// Once the mount ended, a call only counts, and answers as an empty read or a cancel.
function afterEnd(
  state: { ended: boolean; lateCalls: number },
  call: Call,
  cancels: boolean,
): Call {
  return (...args) => {
    if (!state.ended) return call(...args);
    state.lateCalls += 1;
    return cancels ? nothing : call();
  };
}

/** Makes an API that keeps registrations and answers every read empty.
 *
 *  @since 5.1.0 */
export function createStandInApi(contractVersion: string): StandInApi {
  const held: StandInRegistration[] = [];
  const own = reads(contractVersion);
  const state = { ended: false, lateCalls: 0 };
  const register =
    (member: string): Call =>
    (...args) => {
      const entry = { member, descriptor: args[0], args };
      held.push(entry);
      return () => {
        if (held.includes(entry)) held.splice(held.indexOf(entry), 1);
      };
    };
  const member = (name: string): Call => {
    const call = name.startsWith("register") ? register(name) : readOf(name, own);
    return afterEnd(
      state,
      call,
      CANCELS.some((start) => name.startsWith(start)),
    );
  };
  const version = Number.parseInt(contractVersion, 10);
  const api = new Proxy({} as DeckShelvesPublicAPI, {
    get: (_target, name) => (name === "version" ? version : member(String(name))),
  });
  return {
    api,
    registrations: () => [...held],
    end() {
      state.ended = true;
      held.length = 0;
    },
    get lateCalls() {
      return state.lateCalls;
    },
  };
}
