import type { Direction } from "../../core/index.js";
import type { BoardScene } from "../boards/BoardScene.js";
import type { PageOverlay } from "./PageOverlay.js";

/**
 * A game's page: what it shows of a snapshot of the game, and what the player and the clock do to
 * the game. Everything shown is worked out from one snapshot, taken after each action.
 */
export interface GamePage<Snapshot> {
  getSnapshot(): Snapshot;
  getScene(snapshot: Snapshot): BoardScene;
  /** The text of elements, by their ids. */
  getTexts(snapshot: Snapshot): Readonly<Record<string, string>>;
  /** Where `<img>` elements load their pictures from, by their ids. */
  getPictures(snapshot: Snapshot): Readonly<Record<string, string>>;
  /** What covers the board, or null while nothing does; left out when nothing ever does. */
  getOverlay?(snapshot: Snapshot): PageOverlay | null;
  /** What a click does, by the button's id. */
  readonly buttons: Readonly<Record<string, () => void>>;
  /**
   * What a click asks the game, by the button's id. The answer is shown in the element `answer`
   * until the game changes. Left out when nothing is ever asked.
   */
  readonly questions?: Readonly<Record<string, () => string>>;
  /** What keys do, each by its `KeyboardEvent.code`. */
  readonly keys: readonly { readonly code: string; readonly press: () => void }[];
  /** What the arrow keys, WASD and swipes do. */
  onDirection?(direction: Direction): void;
  /** The game's clock, for a game that has one. */
  readonly clock?: {
    /** The milliseconds until the next tick, or null while the clock stands still. */
    getDelay(snapshot: Snapshot): number | null;
    tick(): void;
  };
  /** What happens when the player looks away from the page. */
  onLeave?(snapshot: Snapshot): void;
}
