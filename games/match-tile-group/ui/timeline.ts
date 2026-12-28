import type { Drop, Explosion, GameEvent, GridPoint } from "../typescript/src/index.ts";
import type { Snapshot } from "./engine.ts";
import { depthFromEdge, laneLine } from "./layout.ts";
import type { Tile } from "./tile.ts";

/** One step of animation; the board waits for each to finish before the next. */
export type Phase =
  | { kind: "deal"; duration: number; delays: number[] }
  | { kind: "swap"; duration: number; a: GridPoint; b: GridPoint }
  | { kind: "reject"; duration: number; a: GridPoint; b: GridPoint }
  | {
      kind: "clear";
      duration: number;
      cells: GridPoint[];
      exploded: Explosion[];
      chain: number;
      points: number;
    }
  | { kind: "drop"; duration: number; drops: Drop[]; incoming: Tile[] }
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

/** Exploding tiles go off once the box has swelled. */
export const EXPLODE_START_MS = 120;
/** Each ring further from the box goes off this much later: a quick chain reaction. */
export const EXPLODE_RING_MS = 45;
export const EXPLODE_MS = 240;

/** When an exploded tile, `ring` steps from its box, starts to blow up. */
export function explodeDelay(ring: number): number {
  return EXPLODE_START_MS + (ring - 1) * EXPLODE_RING_MS;
}

/** Long enough for the matched tiles to vanish and the furthest ring to blow up. */
export function clearDuration(exploded: readonly Explosion[]): number {
  const furthest = Math.max(0, ...exploded.map((explosion) => explosion.ring));
  return furthest === 0 ? CLEAR_MS : Math.max(CLEAR_MS, explodeDelay(furthest) + EXPLODE_MS);
}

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
  snapshot.cellSides.flat().forEach((side, i) => {
    const point = { x: i % snapshot.width, y: Math.floor(i / snapshot.width) };
    const key = `${side}:${laneLine(point, side)}`;
    lengths.set(key, (lengths.get(key) ?? 0) + 1);
  });
  return lengths;
}

/** The opening animation: every tile falls in from its side, the far end of each lane first. */
export function dealPhase(snapshot: Snapshot): Phase {
  const lengths = laneLengths(snapshot);
  const delays = snapshot.cellSides.flat().map((side, i) => {
    const point = { x: i % snapshot.width, y: Math.floor(i / snapshot.width) };
    const line = laneLine(point, side);
    const length = lengths.get(`${side}:${line}`) ?? 1;
    return (
      (length - 1 - depthFromEdge(point, side, snapshot)) * DEAL_DEPTH_MS + line * DEAL_LINE_MS
    );
  });
  return { kind: "deal", duration: Math.max(0, ...delays) + DEAL_FALL_MS, delays };
}

function phaseFor(event: GameEvent): Phase {
  switch (event.type) {
    case "swap":
      return { kind: "swap", duration: SWAP_MS, a: event.pair.one, b: event.pair.other };
    case "reject":
      return { kind: "reject", duration: REJECT_MS, a: event.pair.one, b: event.pair.other };
    case "clear": {
      const { cells, exploded, chain, points } = event;
      return { kind: "clear", duration: clearDuration(exploded), cells, exploded, chain, points };
    }
    case "drop": {
      const duration = Math.max(0, ...event.drops.map((drop) => dropDuration(dropDistance(drop))));
      return { kind: "drop", duration, drops: event.drops, incoming: event.incoming };
    }
    case "over":
      return { kind: "seize", duration: SEIZE_SPREAD_MS + SEIZE_TILE_MS };
  }
}

/** The animation for a swap's events, in order. */
export function phasesFor(events: readonly GameEvent[]): Phase[] {
  return events.map(phaseFor);
}
