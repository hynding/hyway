import { getRequiredItem } from "hyway/core";
import type { Snapshot } from "./engine.ts";
import type { Tile } from "./tile.ts";
import type { Phase } from "./timeline.ts";

/** The tiles as the player currently sees them, which lag behind the engine until the animation ends. */
export interface VisualBoard {
  width: number;
  height: number;
  cells: (Tile | null)[];
}

export interface Animation {
  board: VisualBoard;
  queue: Phase[];
  /** The running phase and when it started, or null when idle. */
  current: { phase: Phase; startMs: number } | null;
  /** Score shown so far: points are added as each clear finishes. */
  score: number;
  /**
   * Each lane's next tile as the player should see it. The engine has already drawn the tiles that
   * follow later drops, so this only moves on as each drop lands.
   */
  incoming: Tile[];
  /** Set once the game over animation has run: the tiles stay seized. */
  isFrozen: boolean;
}

export function boardOf(snapshot: Snapshot): VisualBoard {
  return { width: snapshot.width, height: snapshot.height, cells: snapshot.tiles.flat() };
}

const index = (board: VisualBoard, point: { x: number; y: number }) =>
  point.y * board.width + point.x;

/** Moves each dropped tile into `cells`, which start as the board's cells before the drop. */
function landDrops(
  board: VisualBoard,
  cells: VisualBoard["cells"],
  phase: Extract<Phase, { kind: "drop" }>,
): void {
  // Lift every moving tile first: a cell can be both left and landed on in one drop.
  for (const drop of phase.drops) if (!drop.isNew) cells[index(board, drop.from)] = null;
  for (const drop of phase.drops) cells[index(board, drop.to)] = drop.tile;
}

/** The board once a phase has finished. */
export function boardAfter(board: VisualBoard, phase: Phase): VisualBoard {
  const cells = [...board.cells];
  switch (phase.kind) {
    case "swap": {
      const [i, j] = [index(board, phase.a), index(board, phase.b)];
      [cells[i], cells[j]] = [getRequiredItem(cells, j), getRequiredItem(cells, i)];
      break;
    }
    case "clear":
      for (const cell of phase.cells) cells[index(board, cell)] = null;
      break;
    case "drop":
      landDrops(board, cells, phase);
      break;
    case "deal":
    case "reject":
    case "seize":
      // These animate tiles in place; the board's cells stay as they are.
      break;
  }
  return { ...board, cells };
}

/** A fresh game: the deal animation runs first. */
export function startedAnimation(snapshot: Snapshot, deal: Phase, nowMs: number): Animation {
  return {
    board: boardOf(snapshot),
    queue: [],
    current: { phase: deal, startMs: nowMs },
    score: snapshot.score,
    incoming: snapshot.incoming.map((lane) => lane.tile),
    isFrozen: false,
  };
}

export function isAnimating(animation: Animation): boolean {
  return animation.current !== null || animation.queue.length > 0;
}

export function queued(animation: Animation, phases: readonly Phase[]): Animation {
  return { ...animation, queue: [...animation.queue, ...phases] };
}

function finished(animation: Animation, phase: Phase): Animation {
  return {
    ...animation,
    board: boardAfter(animation.board, phase),
    score: animation.score + (phase.kind === "clear" ? phase.points : 0),
    incoming: phase.kind === "drop" ? phase.incoming : animation.incoming,
    isFrozen: animation.isFrozen || phase.kind === "seize",
  };
}

/** Finishes every phase whose time is up and starts the next, chaining start times so none is skipped. */
export function advanced(animation: Animation, nowMs: number): Animation {
  let next = animation;
  let startMs = next.current ? next.current.startMs : nowMs;
  for (;;) {
    if (next.current) {
      const endMs = next.current.startMs + next.current.phase.duration;
      if (nowMs < endMs) return next;
      next = { ...finished(next, next.current.phase), current: null };
      startMs = endMs;
    }
    const [phase, ...rest] = next.queue;
    if (phase === undefined) return next;
    next = {
      ...next,
      queue: rest,
      current: { phase, startMs: Math.max(startMs, nowMs - phase.duration) },
    };
  }
}

/** Progress of the running phase in [0, 1], and the milliseconds since it started. */
export function phaseClock(
  animation: Animation,
  nowMs: number,
): { progress: number; elapsedMs: number } {
  if (!animation.current) return { progress: 1, elapsedMs: 0 };
  const elapsedMs = Math.max(0, nowMs - animation.current.startMs);
  const duration = animation.current.phase.duration;
  return { progress: duration > 0 ? Math.min(1, elapsedMs / duration) : 1, elapsedMs };
}
