// Shapes that every concern of the contract shares.

/** Ends a registration or a subscription. */
export type Unsubscribe = () => void;

/** A descriptor as Deck Shelves lists it: as registered, with who registered it.
 *
 *  @since 5.1.0 */
export type Listed<T> = T & {
  /** The name of the integration that registered it, or `deck-shelves` for Deck Shelves' own;
   *  left out for what was registered through the runtime global's own API. */
  readonly owner?: string;
};
