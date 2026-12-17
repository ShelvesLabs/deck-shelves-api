// Third-party integrations Deck Shelves detects.

import type { Unsubscribe } from "./common";

/** A third-party integration Deck Shelves knows about. */
export interface IntegrationInfo {
  /** Its key under `integrationsEnabled` in the settings. */
  id: string;
  /** The name shown wherever the integration is listed. */
  displayName: string;
  /** Whether its plugin or surface is present. */
  installed: boolean;
  /** Whether the user left it on (the default). */
  enabled: boolean;
}

export interface IntegrationsApi {
  getIntegrations(): ReadonlyArray<IntegrationInfo>;
  subscribeIntegrations(cb: (integrations: ReadonlyArray<IntegrationInfo>) => void): Unsubscribe;
}
