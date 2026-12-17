// Saved configuration profiles.

import type { Unsubscribe } from "./common";

/** A saved configuration profile: identity and metadata, without its settings. */
export interface PublicProfile {
  /** The profile's id. */
  id: string;
  /** The name the user gave it. */
  name: string;
  /** When it was saved, in ISO 8601. */
  createdAt: string;
  /** Whether it is the profile applied now. */
  active: boolean;
}

export interface ProfilesApi {
  getProfiles(): ReadonlyArray<PublicProfile>;
  getActiveProfile(): PublicProfile | null;
  subscribeProfiles(cb: (profiles: ReadonlyArray<PublicProfile>) => void): Unsubscribe;
}
