import type { Direction } from "hyway/core";

export type { Direction };
export type Status = "playing" | "won" | "lost";

export interface TileView {
  /** Stable across moves, so renderers can animate the same element/sprite. */
  id: number;
  value: number;
  row: number;
  col: number;
}

export interface Snapshot {
  size: number;
  tiles: TileView[];
  score: number;
  best: number;
  status: Status;
}

/** Implemented by both the TypeScript and the Rust (WebAssembly) engine adapters. */
export interface Engine {
  snapshot(): Snapshot;
  /** Returns true when the board changed. */
  move(direction: Direction): boolean;
  restart(): void;
  keepPlaying(): void;
}

/** Implemented by the DOM-element and canvas renderers. */
export interface BoardRenderer {
  render(snapshot: Snapshot): void;
}
