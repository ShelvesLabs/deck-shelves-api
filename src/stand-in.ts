// A stand-in for the API Deck Shelves hands a mount: it keeps what is registered, reads empty, and
// counts the calls made once the mount ended.

import type { DeckShelvesPublicAPI } from "./contract";
import { contractMinor } from "./range";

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

type Member = Exclude<keyof DeckShelvesPublicAPI, "version">;

// The minor of contract 5 each member came with.
const SINCE: Readonly<Record<Member, number>> = {
  registerShelfSource: 0,
  registerSmartShelfSource: 0,
  registerContextAwareShelfSource: 0,
  getRegisteredContextAwareShelfSources: 0,
  getRegisteredSources: 0,
  getRegisteredSmartSources: 0,
  getShelves: 0,
  getSmartShelves: 0,
  subscribeShelves: 0,
  subscribeSmartShelves: 0,
  refreshShelf: 0,
  registerSavedFilter: 0,
  getSavedFilters: 0,
  getSavedSmartFilters: 0,
  subscribeSavedFilters: 0,
  registerOrderProvider: 0,
  getRegisteredOrderProviders: 0,
  registerImportType: 0,
  getRegisteredImportTypes: 0,
  getRegisteredImportTypesForTarget: 0,
  registerExportHandler: 0,
  registerImportHandler: 0,
  getRegisteredExportHandlers: 0,
  getRegisteredImportHandlers: 0,
  listTriggerCatalog: 0,
  listShelfTemplates: 0,
  listShortcuts: 0,
  listKeyboardShortcuts: 0,
  getFocusedCard: 0,
  subscribeFocusedCard: 0,
  getAssetUrls: 0,
  getProfiles: 0,
  getActiveProfile: 0,
  subscribeProfiles: 0,
  getIntegrations: 0,
  subscribeIntegrations: 0,
  getSettingsSnapshot: 0,
  subscribeSettingsSnapshot: 0,
  getEnvironment: 0,
  registerSearchProvider: 0,
  getRegisteredSearchProviders: 0,
  registerSideMenuProvider: 0,
  getRegisteredSideMenuProviders: 0,
  registerContextProvider: 0,
  getRegisteredContextProviders: 0,
  registerWidgetProvider: 0,
  getRegisteredWidgetProviders: 0,
  registerShelfRenderer: 0,
  getRegisteredShelfRenderers: 0,
  registerStatisticsProvider: 0,
  getRegisteredStatisticsProviders: 0,
  registerRecommendationProvider: 0,
  getRegisteredRecommendationProviders: 0,
  registerTranslations: 0,
  registerDataProvider: 0,
  getRegisteredDataProviders: 0,
  registerHistoryProvider: 0,
  getRegisteredHistoryProviders: 0,
  refreshShelfSource: 1,
  getShelfResult: 1,
  subscribeShelfResult: 1,
  registerBadgeProvider: 1,
  getRegisteredBadgeProviders: 1,
  getCapabilities: 1,
  explainShelfGame: 1,
};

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

/** Makes an API with the members of the contract version given, and no other, that keeps
 *  registrations and answers every read empty. Give an earlier version to test what a plugin does
 *  without the members that came later.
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
  const minor = contractMinor(contractVersion);
  const member = (name: string): Call => {
    const call = name.startsWith("register") ? register(name) : readOf(name, own);
    const cancels = CANCELS.some((start) => name.startsWith(start));
    const answer = afterEnd(state, call, cancels);
    // Contract 5.0 hands back no cancel for texts.
    return name === "registerTranslations" && minor < 1
      ? (...args) => void answer(...args)
      : answer;
  };
  const members = Object.entries(SINCE)
    .filter(([, since]) => since <= minor)
    .map(([name]) => [name, member(name)]);
  const version = Number.parseInt(contractVersion, 10);
  return {
    api: { version, ...Object.fromEntries(members) },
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
