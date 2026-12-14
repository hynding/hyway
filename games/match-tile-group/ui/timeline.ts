import type { Drop } from "../typescript/src/types.ts";
import type { GameEvent, GridPoint, Snapshot } from "./engine.ts";
import { depthFromEdge, laneLine } from "./layout.ts";

/** One step of animation; the board waits for each to finish before the next. */
export type Phase =
  | { kind: "deal"; duration: number; delays: number[] }
  | { kind: "swap"; duration: number; a: GridPoint; b: GridPoint }
  | { kind: "reject"; duration: number; a: GridPoint; b: GridPoint }
  | { kind: "clear"; duration: number; cells: GridPoint[]; chain: number; points: number }
  | { kind: "drop"; duration: number; drops: Drop[] }
  | { kind: "seize"; duration: number };

export const SWAP_MS = 180;
export const REJECT_MS = 280;
export const CLEAR_MS = 380;
export const DROP_MS_PER_ROOT_CELL = 150;
export const DEAL_FALL_MS = 520;
/** Each tile nearer the edge waits this much longer, so a lane lands from the far end first. */
export const DEAL_DEPTH_MS = 70;
/** Each lane further along waits this much longer, so the lanes ripple in. */
export const DEAL_LINE_MS = 35;
export const SEIZE_TILE_MS = 520;
/** How long the seizing takes to spread from the centre to the corners. */
export const SEIZE_SPREAD_MS = 900;

/** A fall over `cells` takes time in proportion to its square root, like gravity. */
export function dropDuration(cells: number): number {
  return DROP_MS_PER_ROOT_CELL * Math.sqrt(Math.max(1, cells));
}

export function dropDistance(drop: Drop): number {
  return Math.abs(drop.to.x - drop.from.x) + Math.abs(drop.to.y - drop.from.y);
}

/** Lane lengths by "side:line", counted from each cell's side. */
function laneLengths(snapshot: Snapshot): Map<string, number> {
  const lengths = new Map<string, number>();
  snapshot.cellSides.forEach((side, i) => {
    const point = { x: i % snapshot.width, y: Math.floor(i / snapshot.width) };
    const key = `${side}:${laneLine(point, side)}`;
    lengths.set(key, (lengths.get(key) ?? 0) + 1);
  });
  return lengths;
}

/** The opening animation: every tile falls in from its side, the far end of each lane first. */
export function dealPhase(snapshot: Snapshot): Phase {
  const lengths = laneLengths(snapshot);
  const delays = snapshot.cellSides.map((side, i) => {
    const point = { x: i % snapshot.width, y: Math.floor(i / snapshot.width) };
    const line = laneLine(point, side);
    const length = lengths.get(`${side}:${line}`) ?? 1;
    return (length - 1 - depthFromEdge(point, side, snapshot)) * DEAL_DEPTH_MS + line * DEAL_LINE_MS;
  });
  return { kind: "deal", duration: Math.max(0, ...delays) + DEAL_FALL_MS, delays };
}

function phaseFor(event: GameEvent): Phase {
  switch (event.type) {
    case "swap":
      return { kind: "swap", duration: SWAP_MS, a: event.from, b: event.to };
    case "reject":
      return { kind: "reject", duration: REJECT_MS, a: event.from, b: event.to };
    case "clear":
      return { kind: "clear", duration: CLEAR_MS, cells: event.cells, chain: event.chain, points: event.points };
    case "drop":
      return { kind: "drop", duration: Math.max(0, ...event.drops.map((drop) => dropDuration(dropDistance(drop)))), drops: event.drops };
    case "over":
      return { kind: "seize", duration: SEIZE_SPREAD_MS + SEIZE_TILE_MS };
  }
}

/** The animation for a swap's events, in order. */
export function phasesFor(events: readonly GameEvent[]): Phase[] {
  return events.map(phaseFor);
}
