// Shapes that every feature of the contract shares.

export type Unsubscribe = () => void;

// Both naming styles: use the camelCase fields. The snake_case aliases mirror Steam's raw
// `AppOverview` for internal evaluators that still read the raw names.
export interface PublicAppMeta {
  appid: number;
  name: string;
  heroUrl?: string;
  portraitUrl?: string;
  logoUrl?: string;
  iconUrl?: string;
  installed?: boolean;
  isSteam?: boolean;
  deckCompatCategory?: number;
  playtimeMinutes?: number;
  lastPlayedTimestamp?: number;
  addedTimestamp?: number;
  updatePending?: boolean;
  description?: string;
  fullDescription?: string;
  releaseTimestamp?: number;
  metacriticScore?: number;
  diskUsageBytes?: number;
  supportsCloud?: boolean;
  controllerSupport?: number;
  is_non_steam?: boolean;
  playtime_forever?: number;
  last_played?: number;
  deck_compatibility_category?: number;
  bCloudAvailable?: boolean;
  nControllerSupport?: number;
  app_type?: number;
  is_installed?: boolean;
  is_hidden?: boolean;
}
