import type { Direction, GridPoint } from "hyway/core";

export type { Direction, GridPoint };
export type Status = "playing" | "won";

export interface Snapshot {
  width: number;
  height: number;
  rocks: GridPoint[];
  /** The gems not collected yet. */
  gems: GridPoint[];
  piece: GridPoint;
  moves: number;
  /** Null when the level has no solution. */
  par: number | null;
  status: Status;
}

/** Implemented by both the TypeScript and the Rust (WebAssembly) engine adapters. */
export interface Engine {
  snapshot(): Snapshot;
  /** Returns true when the piece moved. */
  slide(direction: Direction): boolean;
  /** The first slide of a shortest solution from here; null when there is none. */
  hint(): Direction | null;
  restart(): void;
  newLevel(): void;
}

/** Implemented by the DOM-element and canvas renderers. */
export interface BoardRenderer {
  render(snapshot: Snapshot): void;
}
