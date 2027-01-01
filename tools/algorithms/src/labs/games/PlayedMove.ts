import type { GamePosition } from "./GamePosition.ts";

/** A move of a game, what it led to, and how it came about. */
export interface PlayedMove {
  readonly position: GamePosition;
  /** The cell it filled; null for how the game began. */
  readonly cell: number | null;
  /** Who made it, such as `minimax`. */
  readonly player: string;
  /** What the player expects, from -1 (orange wins) to 1 (blue wins); null when it does not say. */
  readonly score: number | null;
  /** Positions looked at to find it. */
  readonly lookCount: number;
}
