import type { Direction } from "hyway/core";

export type { Direction };
export type Status = "ready" | "playing" | "paused" | "won" | "lost";

export interface Point {
  x: number;
  y: number;
}

export interface Snapshot {
  width: number;
  height: number;
  /** Head first. */
  snake: Point[];
  food: Point | null;
  /** Direction of the last step; use it to orient the head sprite. */
  direction: Direction;
  score: number;
  status: Status;
  /** Delay before the next tick; shrinks as the snake eats. */
  intervalMs: number;
}

/** Implemented by both the TypeScript and the Rust (WebAssembly) engine adapters. */
export interface Engine {
  snapshot(): Snapshot;
  /** Returns true when the turn was accepted. Input while "ready" starts the game. */
  setDirection(direction: Direction): boolean;
  togglePause(): void;
  tick(): void;
  restart(): void;
}

/** Implemented by the DOM-element and canvas renderers. */
export interface BoardRenderer {
  render(snapshot: Snapshot): void;
}
