import type { GridPoint, Side } from "../typescript/src/index.ts";
import type { Animation } from "./animator.ts";
import type { Snapshot } from "./engine.ts";
import type { ViewPoint, ViewSize } from "./layout.ts";
import type { Tile } from "./tile.ts";

/** One tile to draw, centred at `x`, `y` in view units. */
export interface TileSprite {
  tile: Tile;
  x: number;
  y: number;
  /** 1 fills the tile's usual size. */
  scale: number;
  alpha: number;
  /** Radians. */
  rotation: number;
  /** 0 in colour, 1 fully grey (seized). */
  grey: number;
  /** 0 to 1: a bright halo, for tiles about to clear. */
  glow: number;
}

/** A line in view units. */
export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Popup {
  text: string;
  x: number;
  y: number;
  alpha: number;
}

/** An expanding ring, centred at `x`, `y`, in view units. */
export interface Burst {
  x: number;
  y: number;
  radius: number;
  alpha: number;
}

export interface Scene {
  size: ViewSize;
  /** The board's top-left corner and size, in view units. */
  board: { x: number; y: number; width: number; height: number };
  tiles: TileSprite[];
  incoming: TileSprite[];
  /** Where cells of different sides meet: a staircase when a horizontal and a vertical side mix. */
  borders: Segment[];
  /** The board edge of each lane, by side, so the player can see where tiles come in. */
  edges: (Segment & { side: Side })[];
  selected: ViewPoint | null;
  cursor: ViewPoint | null;
  popups: Popup[];
  /** Shock rings of exploding tiles. */
  bursts: Burst[];
}

/** Implemented by the DOM-element and canvas renderers. */
export interface SceneRenderer {
  render(scene: Scene): void;
}

/** Interface state that is not part of the game. */
export interface SceneInput {
  snapshot: Snapshot;
  animation: Animation;
  nowMs: number;
  selected: GridPoint | null;
  cursor: GridPoint | null;
  shouldShowIncoming: boolean;
}
