import type { Direction, Vector } from "../../core/index.js";
import type { BoardScene } from "../boards/BoardScene.js";
import type { PageClock } from "./PageClock.js";
import type { PageOverlay } from "./PageOverlay.js";
import type { PagePlay } from "./PagePlay.js";
import type { PageSettings } from "./PageSettings.js";

/**
 * A game's page: what it shows of a snapshot of the game, and what the player and the clock do to
 * the game. Everything shown is worked out from one snapshot, taken after each action.
 */
export interface GamePage<Snapshot> {
  getSnapshot(): Snapshot;
  /** What the board shows. A picture's `press` and the scene's `point` are actions, as a button's. */
  getScene(snapshot: Snapshot): BoardScene;
  /** The text of elements, by their ids. */
  getTexts(snapshot: Snapshot): Readonly<Record<string, string>>;
  /** Where `<img>` elements load their pictures from, by their ids. */
  getPictures(snapshot: Snapshot): Readonly<Record<string, string>>;
  /** What the element `stage` has in its `data-status`, for the page's styles to go by. */
  getStatus?(snapshot: Snapshot): string;
  /** What the element `answer` shows while it holds no answer; nothing when left out. */
  getMessage?(snapshot: Snapshot): string;
  /** What covers the board, or null while nothing does; left out when nothing ever does. */
  getOverlay?(snapshot: Snapshot): PageOverlay | null;
  /** What a click does, by the button's id. */
  readonly buttons: Readonly<Record<string, () => void>>;
  /**
   * What a click asks the game, by the button's id. The answer is shown in the element `answer`
   * until the game changes. Left out when nothing is ever asked.
   */
  readonly questions?: Readonly<Record<string, () => string>>;
  /**
   * What a click has the page do step by step, by the button's id. Whatever the player does next
   * ends it, and so does looking away. Left out when nothing ever plays.
   */
  readonly plays?: Readonly<Record<string, () => PagePlay>>;
  /** What the player may start another game with; left out for a page with no settings. */
  readonly settings?: PageSettings;
  /**
   * What the page plays out by itself: while `isPlaying`, `next` comes once the pictures of the
   * scene have moved, and again for each scene with another `moment`. Left out for a page that
   * shows the outcome of an action at once.
   */
  readonly steps?: { isPlaying(snapshot: Snapshot): boolean; next(): void };
  /**
   * What keys do, each by its `KeyboardEvent.code`. One with `canPress` does nothing while that
   * is not so, and the browser then has the key for itself. The first of two on the same key that
   * can be pressed is.
   */
  readonly keys: readonly {
    readonly code: string;
    readonly canPress?: (snapshot: Snapshot) => boolean;
    readonly press: () => void;
  }[];
  /** What the arrow keys, WASD and swipes do. */
  onDirection?(direction: Direction, snapshot: Snapshot): void;
  /**
   * What the arrow keys and WASD do as they are held and let go of: `held` is where they point
   * together, -1, 0 or 1 across and down. It is told each time that changes.
   */
  onHeldArrows?(held: Vector, snapshot: Snapshot): void;
  /** Whether the board hears swipes or pointing, so that `onDirection` hears only keys. */
  readonly isBoardSwiped?: boolean;
  /** The game's clock, for a game that has one. */
  readonly clock?: PageClock<Snapshot>;
  /** What happens when the player looks away from the page. */
  onLeave?(snapshot: Snapshot): void;
}
