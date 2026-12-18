import type { GameEvent, Item, Options, Pour, Status } from "../typescript/src/index.ts";

export type { GameEvent, Item, Pour, Status };

/** Every option filled in. */
export type Settings = Required<Options>;

export interface Snapshot {
  queueSize: number;
  /** Each queue bottom first. */
  queues: Item[][];
  selected: number | null;
  moves: number;
  status: Status;
}

/** Implemented by both the TypeScript and the Rust (WebAssembly) engine adapters. */
export interface Engine {
  snapshot(): Snapshot;
  selectQueue(queue: number): GameEvent[];
  pour(from: number, to: number): GameEvent[];
  undo(): GameEvent[];
  restart(): void;
  newGame(settings: Settings): void;
  /** Pours that sort the queues from here, or null when the solver finds none. */
  solve(): Pour[] | null;
}

/** What a renderer draws: the state, what the last action caused, and a suggested pour. */
export interface View {
  snapshot: Snapshot;
  events: readonly GameEvent[];
  hint: Pour | null;
}

/** Implemented by the DOM-element and canvas renderers. */
export interface BoardRenderer {
  render(view: View): void;
  /** Calls `listener` with the queue the player clicks or taps. */
  onQueueClick(listener: (queue: number) => void): void;
}
