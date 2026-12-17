import { getRequiredItem } from "hyway/core";
import { phaseClock } from "./animator.ts";
import { easeOutQuad } from "./easing.ts";
import type { Side, Snapshot } from "./engine.ts";
import {
  HALF_CELL,
  cellCentre,
  cellCorner,
  depthFromEdge,
  incomingCell,
  isSamePoint,
  outward,
  sideOf,
  viewSize,
} from "./layout.ts";
import type { Burst, Popup, Scene, SceneInput, Segment, TileSprite } from "./scene-types.ts";
import { tileSprites } from "./tile-sprites.ts";
import { EXPLODE_MS, explodeDelay } from "./timeline.ts";

const POPUP_RISE = 0.7;
const INCOMING_SCALE = 0.72;
const INCOMING_ALPHA = 0.6;
/** How far (in cells) an explosion's shock ring spreads. */
const BURST_RADIUS = 0.75;

/** The shock ring around each tile as its explosion goes off. */
function explosionBursts(input: SceneInput): Burst[] {
  const phase = input.animation.current?.phase;
  if (phase?.kind !== "clear") return [];
  const { elapsedMs } = phaseClock(input.animation, input.nowMs);
  return phase.exploded.flatMap(({ cell, ring }) => {
    const t = (elapsedMs - explodeDelay(ring)) / EXPLODE_MS;
    if (t <= 0 || t >= 1) return [];
    const centre = cellCentre(cell);
    return [{ x: centre.x, y: centre.y, radius: BURST_RADIUS * easeOutQuad(t), alpha: 1 - t }];
  });
}

/** Each lane's next tile outside the board; it fades back in as the tiles in front of it land. */
function incomingSprites(input: SceneInput): TileSprite[] {
  if (!input.shouldShowIncoming) return [];
  const { animation } = input;
  const phase = animation.current?.phase;
  const { progress } = phaseClock(animation, input.nowMs);
  // While tiles drop in, each lane that took a tile shows its new next tile fading in.
  const tiles = phase?.kind === "drop" ? phase.incoming : animation.incoming;
  const enteredFrom =
    phase?.kind === "drop" ? phase.drops.filter((drop) => drop.isNew).map((drop) => drop.from) : [];
  return input.snapshot.incoming.map(({ side, line }, i) => {
    const cell = incomingCell(side, line, input.snapshot);
    const isFadingIn =
      phase?.kind === "deal" || enteredFrom.some((from) => isSamePoint(from, cell));
    const centre = cellCentre(cell);
    const alpha = INCOMING_ALPHA * (isFadingIn ? progress : 1);
    return {
      tile: getRequiredItem(tiles, i),
      x: centre.x,
      y: centre.y,
      scale: INCOMING_SCALE,
      alpha,
      rotation: 0,
      grey: animation.isFrozen ? 1 : 0,
      glow: 0,
    };
  });
}

function hasSeveralSides(snapshot: Snapshot): boolean {
  return new Set(snapshot.cellSides).size > 1;
}

/** Cell edges between neighbouring cells that are refilled from different sides. */
function regionBorders(snapshot: Snapshot): Segment[] {
  if (!hasSeveralSides(snapshot)) return [];
  const segments: Segment[] = [];
  for (let y = 0; y < snapshot.height; y++) {
    for (let x = 0; x < snapshot.width; x++) {
      const corner = cellCorner({ x, y });
      const side = sideOf(snapshot, { x, y });
      if (x + 1 < snapshot.width && sideOf(snapshot, { x: x + 1, y }) !== side) {
        segments.push({ x1: corner.x + 1, y1: corner.y, x2: corner.x + 1, y2: corner.y + 1 });
      }
      if (y + 1 < snapshot.height && sideOf(snapshot, { x, y: y + 1 }) !== side) {
        segments.push({ x1: corner.x, y1: corner.y + 1, x2: corner.x + 1, y2: corner.y + 1 });
      }
    }
  }
  return segments;
}

/** The outer edge of the cell at each lane's mouth. */
function laneEdges(snapshot: Snapshot): (Segment & { side: Side })[] {
  if (!hasSeveralSides(snapshot)) return [];
  const edges: (Segment & { side: Side })[] = [];
  snapshot.cellSides.forEach((side, i) => {
    const point = { x: i % snapshot.width, y: Math.floor(i / snapshot.width) };
    if (depthFromEdge(point, side, snapshot) !== 0) return;
    const c = cellCentre(point);
    const step = outward(side);
    const mid = { x: c.x + step.x * HALF_CELL, y: c.y + step.y * HALF_CELL };
    const along = { x: Math.abs(step.y) * HALF_CELL, y: Math.abs(step.x) * HALF_CELL };
    edges.push({
      side,
      x1: mid.x - along.x,
      y1: mid.y - along.y,
      x2: mid.x + along.x,
      y2: mid.y + along.y,
    });
  });
  return edges;
}

function clearPopups(input: SceneInput): Popup[] {
  const current = input.animation.current;
  if (current?.phase.kind !== "clear") return [];
  const { cells, points, chain } = current.phase;
  const centres = cells.map(cellCentre);
  const x = centres.reduce((sum, c) => sum + c.x, 0) / centres.length;
  const y = centres.reduce((sum, c) => sum + c.y, 0) / centres.length;
  const { progress } = phaseClock(input.animation, input.nowMs);
  const text = chain > 1 ? `+${points} ×${chain}` : `+${points}`;
  return [{ text, x, y: y - POPUP_RISE * progress, alpha: 1 - progress * progress }];
}

/** Everything a renderer draws for one frame, in view units. Pure: the same input gives the same scene. */
export function buildScene(input: SceneInput): Scene {
  const { snapshot } = input;
  const origin = cellCorner({ x: 0, y: 0 });
  return {
    size: viewSize(snapshot.width, snapshot.height),
    board: { x: origin.x, y: origin.y, width: snapshot.width, height: snapshot.height },
    tiles: tileSprites(input),
    incoming: incomingSprites(input),
    borders: regionBorders(snapshot),
    edges: laneEdges(snapshot),
    selected: input.selected ? cellCentre(input.selected) : null,
    cursor: input.cursor ? cellCentre(input.cursor) : null,
    popups: clearPopups(input),
    bursts: explosionBursts(input),
  };
}
