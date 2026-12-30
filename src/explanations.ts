// Why a game is or is not on a shelf, asked for one game at a time.

/** What one stage of a shelf's resolution read about the game:
 *  `source`, whether its source gave it; `hidden`, whether the user hid it; `condition`, whether it
 *  passed a condition; `dedupe`, whether a game of the same name or id took its place; `limit`,
 *  whether it came before the shelf's limit; `join`, whether a composite's entries gave it;
 *  `pinned`, whether the user placed it by hand. A later minor may add a stage; a consumer skips
 *  one it does not know.
 *
 *  @since 5.1.0 */
export type ShelfExplanationStageKind =
  | "source"
  | "hidden"
  | "condition"
  | "dedupe"
  | "limit"
  | "join"
  | "pinned";

/** One condition a stage read, on a field or a filter type, with its answer for the game.
 *
 *  @since 5.1.0 */
export interface ShelfExplanationCheck {
  /** The field the condition reads, for a field condition. */
  field?: string;
  /** The filter type, for a condition on one. */
  filter?: string;
  /** The field condition's operator. */
  operator?: string;
  /** The condition's answer, after its negation: unknown when the value it needs is not known. */
  answer: boolean | "unknown";
}

/** One stage of the resolution, and whether the game came through it.
 *
 *  @since 5.1.0 */
export interface ShelfExplanationStage {
  stage: ShelfExplanationStageKind;
  kept: boolean;
  /** The conditions the stage read, the ones that decided first. */
  checks?: ReadonlyArray<ShelfExplanationCheck>;
}

/** Why a game is or is not on a shelf now.
 *
 *  @since 5.1.0 */
export interface ShelfGameExplanation {
  shelfId: string;
  appid: number;
  /** Whether the shelf shows the game. */
  included: boolean;
  /** Its place on the shelf, from 0, when it is shown. */
  position?: number;
  /** The stages the game met, in order; the last one with `kept` false left it out. */
  stages: ReadonlyArray<ShelfExplanationStage>;
}

export interface ExplanationsApi {
  /** Resolves the shelf once for the game and tells each stage it met. Answers none for a shelf
   *  the settings lack, or while the user has the integration off. Nothing is drawn or kept.
   *
   *  @since 5.1.0 */
  explainShelfGame(
    shelfId: string,
    appid: number,
    signal?: AbortSignal,
  ): Promise<ShelfGameExplanation | null>;
}
