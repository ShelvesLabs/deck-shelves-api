// Settings snapshot and runtime environment.

import type { Unsubscribe } from "./common";

/** The top-level settings. Shelves, smart shelves and saved filters have their own getters. */
export interface PublicSettingsSnapshot {
  /** Whether Deck Shelves is on. */
  enabled: boolean;
  /** Whether Steam's recent games are hidden from the home screen. */
  hideRecents: boolean;
  /** Whether Deck Shelves' shelf replaces Steam's recent games. */
  recentsReplaceSource: boolean;
  /** Whether the home screen's tabs are hidden. */
  hideHomeTabs: boolean;
  /** Whether a shelf draws its focused game's hero behind it. */
  shelfHeroBackground: boolean;
  /** Whether one hero is drawn behind every shelf. */
  globalHeroEnabled: boolean;
  /** Whether a shelf can take the whole page. */
  globalFullPageShelf: boolean;
  /** Whether smart shelves are on. */
  smartShelvesEnabled: boolean;
  /** Whether the shelves are merged into one list. */
  unifiedListEnabled: boolean;
  /** Whether the light mode is on. */
  lightModeEnabled: boolean;
  /** Whether the features that need the network are on. */
  onlineFeaturesEnabled: boolean;
  /** Whether an update notice is shown. */
  updateNotifyEnabled: boolean;
  /** Whether each integration is on, by its id. */
  integrationsEnabled: Readonly<Record<string, boolean>>;
  /** Whether each feature is on, by its name. */
  featureToggles: Readonly<Record<string, boolean>>;
  /** The name of the profile applied now, or null. */
  activeProfileName: string | null;
}

/** Versions, locale and display mode, for integrations that differ across releases or UIs. */
export interface EnvironmentInfo {
  /** The Deck Shelves version. */
  pluginVersion: string;
  /** The contract's major. */
  apiVersion: number;
  /** The contract's version, such as "5.0.0". */
  contractVersion: string;
  /** The language code of the interface. */
  locale: string;
  /** Whether Steam runs in the gamepad UI. */
  isGamepadUi: boolean;
  /** "SteamOS", "Windows", "macOS" or "Linux", guessed from the user agent; undefined when
   *  unknown. */
  os?: string;
}

export interface SettingsApi {
  getSettingsSnapshot(): PublicSettingsSnapshot;
  subscribeSettingsSnapshot(cb: (snapshot: PublicSettingsSnapshot) => void): Unsubscribe;
  getEnvironment(): EnvironmentInfo;
}
