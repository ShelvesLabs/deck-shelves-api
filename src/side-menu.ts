// Side-menu providers: plugins that add entries to Deck Shelves' side menu.

import type { Unsubscribe } from "./common";

export interface SideMenuProviderDescriptor {
  id: string;
  displayName: string;
  version?: string | number;
  resolve(context: SideMenuContext): Promise<SideMenuEntry[]> | SideMenuEntry[];
}

export interface SideMenuContext {
  shelfId: string | null;
  focusedAppid: number | null;
}

export interface SideMenuEntry {
  id: string;
  label: string;
  category?: string;
  /** ReactNode drawn before the label; `unknown` keeps the package free of React. */
  icon?: unknown;
  disabled?: boolean;
  onActivate(): void | Promise<void>;
}

export interface SideMenuApi {
  registerSideMenuProvider(d: SideMenuProviderDescriptor): Unsubscribe;
  getRegisteredSideMenuProviders(): ReadonlyArray<SideMenuProviderDescriptor>;
}
