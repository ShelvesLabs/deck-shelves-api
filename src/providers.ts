// Context, widget, shelf-renderer, statistics, recommendation and badge providers.

import type { PublicRuleList } from "./catalogs";
import type { Listed, Unsubscribe } from "./common";

/** Context a plugin feeds to Deck Shelves. */
export interface ContextProviderDescriptor {
  /** The provider's id, unique among context providers. */
  id: string;
  /** The name shown wherever the provider is listed. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** The context's current value. */
  snapshot(): unknown;
  /** Calls `cb` on every change; returns its cancel. */
  subscribe(cb: (value: unknown) => void): () => void;
}

/** A widget a plugin draws. */
export interface WidgetProviderDescriptor {
  /** The widget's id, unique among widget providers. */
  id: string;
  /** The name shown wherever the provider is listed. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** The widget's content, opaque, so the package names no UI library. `data` is the stream's
   *  latest value, when the widget has one. */
  render(size: { width: number; height: number }, data?: unknown): unknown;
  /** When the widget draws again: after a number of milliseconds, or on a focus change. */
  refreshPolicy?: number | "focus" | null;
  /** A placeholder for the widget's content. */
  skeleton?(): unknown;
  /** The values the widget draws, for the place it is drawn in. Deck Shelves ends the stream
   *  whenever the widget leaves the screen and asks for a new one when it comes back.
   *
   *  @since 5.1.0 */
  data?(context: WidgetContext): WidgetDataStream<unknown>;
  /** The sizes the widget can be drawn at; Deck Shelves offers the user only these. All of them
   *  when left out.
   *
   *  @since 5.1.0 */
  sizes?: ReadonlyArray<WidgetSize>;
  /** The places the widget can be drawn in; all of them when left out.
   *
   *  @since 5.1.0 */
  places?: ReadonlyArray<WidgetPlace>;
  /** What a screen reader says of the widget, from the stream's latest value, such as "Played this
   *  week, 9 hours 40 minutes". The display name when left out.
   *
   *  @since 5.1.0 */
  summary?(data: unknown): string;
  /** What pressing A on the widget does; nothing when left out.
   *
   *  @since 5.1.0 */
  action?: WidgetAction;
  /** Whether the stream's latest value has nothing to show now. Once Deck Shelves draws widgets,
   *  such a widget leaves the screen, or keeps its place empty when the user asked for that.
   *
   *  @since 5.1.0 */
  isEmpty?(data: unknown): boolean;
}

/** A widget's size, measured on a game card at the size the client draws its cards, so it follows
 *  the client's card size option: `1x1` a square a card wide, `2x1` two of them and the gap between,
 *  `2x2` a square two of them wide, `card` a game card, `featured` a featured card, `square` a
 *  square as tall as a card, `half-square` one of two squares stacked in a card's place. A place
 *  may offer fewer.
 *
 *  @since 5.1.0 */
export type WidgetSize = "1x1" | "2x1" | "2x2" | "card" | "featured" | "square" | "half-square";

/** A place a widget can be drawn in: `row`, a row of widgets in the Home's order; `top`, above the
 *  first shelf; `hero`, the focused shelf's hero; `chip`, beside a shelf's title; `side`, the side
 *  column; `showcase`; `screensaver`; `shelf`, inside a shelf, between its games; `status`, the
 *  focused card's status line; `menu`, a line of the game menu. A chip, the status line and the
 *  menu draw only the widget's `summary`.
 *
 *  @since 5.1.0 */
export type WidgetPlace =
  | "row"
  | "top"
  | "hero"
  | "chip"
  | "side"
  | "showcase"
  | "screensaver"
  | "shelf"
  | "status"
  | "menu";

/** What pressing A on a widget does.
 *
 *  @since 5.1.0 */
export interface WidgetAction {
  /** The button's hint, such as "Open". */
  label: string;
  activate(context: WidgetContext): void;
}

/** Where a widget is drawn.
 *
 *  @since 5.1.0 */
export interface WidgetContext {
  /** The game whose card holds the focus, or none. */
  focusedAppid: number | null;
  /** The shelf the widget is drawn in, or none outside a shelf. */
  shelfId: string | null;
  /** The size the widget is drawn at. */
  size: WidgetSize;
  /** The place the widget is drawn in. */
  place: WidgetPlace;
  /** Aborts once the widget leaves the screen or the focus moves on, so a slow read can stop. */
  signal: AbortSignal;
  /** The shelf the widget is drawn inside, when `place` is `shelf`; none in any other place. */
  shelf: WidgetShelf | null;
  /** When the user has the widget show, come first and collapse, as a shelf has them;
   *  each one left out holds always, or never for `pin` and `collapse`. Once Deck Shelves draws
   *  widgets, it judges them before it asks for data. */
  rules: WidgetRules;
}

/** The shelf a widget is drawn inside, as its sources see it.
 *
 *  @since 5.1.0 */
export interface WidgetShelf {
  /** The shelf's id. */
  id: string;
  /** The title shown for the shelf. */
  title: string;
  /** The games the shelf shows, in its order. */
  appids: ReadonlyArray<number>;
}

/** A widget's rule lists, the same a shelf has.
 *
 *  @since 5.1.0 */
export interface WidgetRules {
  visibility?: PublicRuleList;
  pin?: PublicRuleList;
  collapse?: PublicRuleList;
}

/** The values a widget draws, as they change.
 *
 *  @since 5.1.0 */
export interface WidgetDataStream<T> {
  /** The latest value, or none before the first. */
  snapshot(): T | undefined;
  /** Calls `listener` with each new value; returns its cancel. */
  subscribe(listener: (value: T) => void): Unsubscribe;
  /** Asks for a new value now. */
  refresh(): void;
  /** Ends the stream; nothing is delivered after it. */
  dispose(): void;
}

/** A layout a plugin draws a shelf with. */
export interface ShelfRendererDescriptor {
  /** The renderer's id, unique among shelf renderers. */
  id: string;
  /** The name shown wherever the renderer is listed. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** Draws the shelf's items as a layout, opaque so the package names no UI library. */
  layout(params: {
    items: ReadonlyArray<{ appid: number; name?: string }>;
    focusedAppid: number | null;
    cardWidth: number;
    cardHeight: number;
    featured: boolean;
  }): unknown;
  /** The style of the shelf's cards. */
  cardMode?: "normal" | "featured" | "compact";
  /** The item count from which the shelf is virtualized. */
  virtualizeAfter?: number;
}

/** Statistics Deck Shelves lists beside its own. */
export interface StatisticsProviderDescriptor {
  /** The provider's id, unique among statistics providers. */
  id: string;
  /** The name shown wherever the provider is listed. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** Groups the entries in the UI, e.g. "Library", "Playtime", "Online". */
  category?: string;
  /** The provider's entries, listed beside Deck Shelves' own. */
  resolve(): Promise<ReadonlyArray<StatisticsEntry>> | ReadonlyArray<StatisticsEntry>;
  /** Tells Deck Shelves that the entries changed, so a screen that shows them asks again.
   *
   *  @since 5.1.0 */
  subscribe?(onChange: () => void): Unsubscribe;
}

/** One value a statistics provider lists. */
export interface StatisticsEntry {
  /** The entry's id, unique within the provider. */
  id: string;
  /** The name shown for the value. */
  label: string;
  /** What is shown: text, or a number the display formats. */
  value: string | number;
  /** Display text after the value, such as "h". */
  unit?: string;
  /** Groups the entry; the provider's category when left out. */
  category?: string;
}

/** Games a plugin recommends. */
export interface RecommendationProviderDescriptor {
  /** The provider's id, unique among recommendation providers. */
  id: string;
  /** The name shown wherever the provider is listed. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** The section header the host groups this provider under, as ready text. */
  category?: string;
  /** Up to `limit` recommended games. `signal` aborts when a newer request supersedes this one. */
  resolve(
    limit: number,
    signal?: AbortSignal,
  ): Promise<ReadonlyArray<RecommendationEntry>> | ReadonlyArray<RecommendationEntry>;
}

/** One recommended game. Its texts are shown as given: pick their language by
 *  `getEnvironment().locale`. */
export interface RecommendationEntry {
  /** The recommended game's app id. */
  appid: number;
  /** Higher sorts first; 0 when omitted. */
  score?: number;
  /** Shown under the card. */
  reason?: string;
  /** Where the recommendation comes from, as display text.
   *
   *  @since 5.1.0 */
  provenance?: string;
  /** Whether it rests on what the provider saw or on an estimate.
   *
   *  @since 5.1.0 */
  confidence?: "observed" | "estimated";
}

/** A mark a plugin puts on a game's card. Its text is shown as given: pick its language by
 *  `getEnvironment().locale`.
 *
 *  @since 5.1.0 */
export interface GameBadge {
  /** The game's app id. */
  appid: number;
  /** The badge's text, also read by a screen reader. */
  label: string;
  /** Drawn before the text, opaque so the package names no UI library. */
  icon?: unknown;
  /** The badge's colour role; `neutral` when left out. */
  tone?: "neutral" | "info" | "positive" | "warning";
}

/** Badges a plugin puts on game cards.
 *
 *  @since 5.1.0 */
export interface BadgeProviderDescriptor {
  /** The provider's id, unique among badge providers. */
  id: string;
  /** The name shown wherever the provider is listed. */
  displayName: string;
  /** Shown in diagnostics only. */
  version?: string | number;
  /** The badges of the games asked, at most one per game. `signal` aborts when the answer is no
   *  longer needed. */
  resolve(appids: ReadonlyArray<number>, signal: AbortSignal): Promise<ReadonlyArray<GameBadge>>;
  /** Tells Deck Shelves which games' badges to ask for again; left out means all of them. */
  subscribe?(onChange: (appids?: ReadonlyArray<number>) => void): Unsubscribe;
}

export interface ProvidersApi {
  /** Kept and listed; Deck Shelves reads no context provider yet. */
  registerContextProvider(d: ContextProviderDescriptor): Unsubscribe;
  getRegisteredContextProviders(): ReadonlyArray<Listed<ContextProviderDescriptor>>;
  /** Kept and listed; Deck Shelves draws no plugin widget yet. */
  registerWidgetProvider(d: WidgetProviderDescriptor): Unsubscribe;
  getRegisteredWidgetProviders(): ReadonlyArray<Listed<WidgetProviderDescriptor>>;
  /** Kept and listed; Deck Shelves draws no shelf with a plugin renderer yet. */
  registerShelfRenderer(d: ShelfRendererDescriptor): Unsubscribe;
  getRegisteredShelfRenderers(): ReadonlyArray<Listed<ShelfRendererDescriptor>>;

  registerStatisticsProvider(d: StatisticsProviderDescriptor): Unsubscribe;
  getRegisteredStatisticsProviders(): ReadonlyArray<Listed<StatisticsProviderDescriptor>>;
  /** Since contract 5.1, Deck Shelves joins every provider's games on a shelf over its Recommended
   *  source, the highest score first, and leaves out the ones the user put off with "Not now"; the
   *  focused card says why each is there, with its provenance, where the user turned that on. On
   *  5.0 a provider is only listed. */
  registerRecommendationProvider(d: RecommendationProviderDescriptor): Unsubscribe;
  getRegisteredRecommendationProviders(): ReadonlyArray<Listed<RecommendationProviderDescriptor>>;
  /** Deck Shelves draws the badges on the cards on show, up to two a card, and asks again for the
   *  games a provider says changed.
   *
   *  @since 5.1.0 */
  registerBadgeProvider(d: BadgeProviderDescriptor): Unsubscribe;
  /** @since 5.1.0 */
  getRegisteredBadgeProviders(): ReadonlyArray<Listed<BadgeProviderDescriptor>>;
}
