// Focus tracking: the game card the user has focused on a shelf.

import type { Unsubscribe } from "./common";

/** The game card the user has focused. */
export interface FocusedCardInfo {
  /** The card's app id. */
  appid: number;
  /** The shelf holding the card, or null when it is on none. */
  shelfId: string | null;
}

export interface FocusApi {
  /** The focused card, or null when focus is elsewhere. */
  getFocusedCard(): FocusedCardInfo | null;
  /** Called on every focus change, with null when focus leaves the shelves. */
  subscribeFocusedCard(cb: (info: FocusedCardInfo | null) => void): Unsubscribe;
}
