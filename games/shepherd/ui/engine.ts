import type { GameEvent, GameStatus, Kind, Pen } from "../typescript/src/index.ts";

export type { GameEvent, GameStatus, Kind, Pen };

/** A penned critter as the renderers see it. */
export interface PennedCritter {
  pen: Pen;
  /** Size, hue and spots, each between 0 and 1. */
  features: readonly number[];
}

export interface Snapshot {
  pens: readonly PennedCritter[];
  /** The waiting critter's size, hue and spots. */
  critter: readonly number[];
  round: number;
  rounds: number;
  playerScore: number;
  shepherdScore: number;
  status: GameStatus;
}

/** Implemented by both the TypeScript and the Rust (WebAssembly) engine adapters. */
export interface Engine {
  snapshot(): Snapshot;
  /** Sorts the waiting critter and returns the events, in the TypeScript `GameEvent` shapes. */
  sort(choice: Kind): readonly GameEvent[];
  restart(): void;
}

/** Implemented by the DOM-element and canvas renderers: draws both pens and the waiting critter. */
export interface FieldRenderer {
  render(snapshot: Snapshot): void;
}
