// Side-menu providers: plugins that add entries to Deck Shelves' side menu.

import type { Listed, Unsubscribe } from "./common";

/** A source of entries for Deck Shelves' side menu. */
export interface SideMenuProviderDescriptor {
  /** The provider's id, unique among side-menu providers. */
  id: string;
  /** The name shown wherever the provider is listed. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** The entries for `context`. */
  resolve(context: SideMenuContext): Promise<SideMenuEntry[]> | SideMenuEntry[];
}

/** What the side menu is opened on. */
export interface SideMenuContext {
  /** The shelf the menu is opened from, or null. */
  shelfId: string | null;
  /** The focused game, or null. */
  focusedAppid: number | null;
}

/** An entry in the side menu. */
export interface SideMenuEntry {
  /** The entry's id, unique within the provider. */
  id: string;
  /** The text shown. */
  label: string;
  /** Groups the entry in the menu. */
  category?: string;
  /** ReactNode drawn before the label; `unknown` keeps the package free of React. */
  icon?: unknown;
  /** Whether the entry is shown but cannot be picked. */
  disabled?: boolean;
  /** Called when the user picks the entry. */
  onActivate(): void | Promise<void>;
}

export interface SideMenuApi {
  registerSideMenuProvider(d: SideMenuProviderDescriptor): Unsubscribe;
  getRegisteredSideMenuProviders(): ReadonlyArray<Listed<SideMenuProviderDescriptor>>;
}
