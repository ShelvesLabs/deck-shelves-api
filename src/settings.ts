// Settings snapshot and runtime environment.

import type { Unsubscribe } from "./common";

/** The top-level settings. Shelves, smart shelves and saved filters have their own getters. */
export interface PublicSettingsSnapshot {
  enabled: boolean;
  hideRecents: boolean;
  recentsReplaceSource: boolean;
  hideHomeTabs: boolean;
  shelfHeroBackground: boolean;
  globalHeroEnabled: boolean;
  globalFullPageShelf: boolean;
  smartShelvesEnabled: boolean;
  unifiedListEnabled: boolean;
  lightModeEnabled: boolean;
  onlineFeaturesEnabled: boolean;
  updateNotifyEnabled: boolean;
  integrationsEnabled: Readonly<Record<string, boolean>>;
  featureToggles: Readonly<Record<string, boolean>>;
  activeProfileName: string | null;
}

/** Versions, locale and display mode, for integrations that differ across releases or UIs. */
export interface EnvironmentInfo {
  pluginVersion: string;
  /** The contract's major. */
  apiVersion: number;
  /** The contract's version, such as "5.0.0". */
  contractVersion: string;
  locale: string;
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
