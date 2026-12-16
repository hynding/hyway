import type { Animation, VisualBoard } from "./animator.ts";
import { phaseClock } from "./animator.ts";
import { clamp01, easeFallAndBounce, easeInOutSine, easeInQuad, easeOutQuad } from "./easing.ts";
import type { GridPoint, Side, Snapshot, Tile } from "./engine.ts";
import {
  cellCentre,
  cellCorner,
  depthFromEdge,
  incomingCell,
  outward,
  viewSize,
} from "./layout.ts";
import type { ViewPoint, ViewSize } from "./layout.ts";
import {
  CLEAR_MS,
  dropDistance,
  dropDuration,
  DEAL_FALL_MS,
  EXPLODE_MS,
  explodeDelay,
  SEIZE_SPREAD_MS,
  SEIZE_TILE_MS,
} from "./timeline.ts";
import type { Phase } from "./timeline.ts";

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

/** An expanding ring, centred at `x`, `y`, in view units. */
export interface Burst {
  x: number;
  y: number;
  radius: number;
  alpha: number;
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
  showIncoming: boolean;
}

const TILE_SCALE = 0.86;
const IDLE_PERIOD_MS = 2200;
const IDLE_PULSE = 0.035;
const IDLE_BOB = 0.025;
const SEIZED_SCALE = 0.9;
const SEIZED_TILT = 0.12;
const SEIZE_SHAKE = 0.07;
const SEIZE_SHAKE_RATE = 0.09;
const CLEAR_SWELL_END = 0.35;
const CLEAR_SWELL_SCALE = 1.22;
const CLEAR_SPIN = 0.8;
const REJECT_NUDGE = 0.35;
const POPUP_RISE = 0.7;
const INCOMING_SCALE = 0.72;
const INCOMING_ALPHA = 0.6;
const EXPLODE_SWELL_SCALE = 1.45;
const EXPLODE_SPIN = 1.4;
/** How far (in cells) an explosion's shock ring spreads. */
const BURST_RADIUS = 0.75;

function pointOf(board: VisualBoard, i: number): GridPoint {
  return { x: i % board.width, y: Math.floor(i / board.width) };
}

/** Idle phases scatter cells over this many steps; prime strides keep neighbours out of step. */
const IDLE_PHASE_STEPS = 17;
const IDLE_STRIDE_X = 7;
const IDLE_STRIDE_Y = 13;
/** Seized tiles tilt by one of five steps from -1 to 1. */
const TILT_STEPS = 5;
const TILT_STRIDE_X = 5;
const TILT_STRIDE_Y = 3;
const MIDDLE_TILT_STEP = 2;

/** A per-cell offset in [0, 1), so neighbouring idle tiles don't pulse in step. */
function idlePhase(point: GridPoint): number {
  const step = (point.x * IDLE_STRIDE_X + point.y * IDLE_STRIDE_Y) % IDLE_PHASE_STEPS;
  return step / IDLE_PHASE_STEPS;
}

/** A small fixed tilt per cell, for seized tiles. */
function seizedTilt(point: GridPoint): number {
  const step = (point.x * TILT_STRIDE_X + point.y * TILT_STRIDE_Y) % TILT_STEPS;
  return (step - MIDDLE_TILT_STEP) / MIDDLE_TILT_STEP;
}

function restingSprite(tile: Tile, point: GridPoint): TileSprite {
  const centre = cellCentre(point);
  return {
    tile,
    x: centre.x,
    y: centre.y,
    scale: TILE_SCALE,
    alpha: 1,
    rotation: 0,
    grey: 0,
    glow: 0,
  };
}

function idleSprite(tile: Tile, point: GridPoint, nowMs: number): TileSprite {
  const wave = Math.sin(2 * Math.PI * (nowMs / IDLE_PERIOD_MS + idlePhase(point)));
  const sprite = restingSprite(tile, point);
  return { ...sprite, scale: TILE_SCALE * (1 + IDLE_PULSE * wave), y: sprite.y + IDLE_BOB * wave };
}

function seizedSprite(tile: Tile, point: GridPoint, amount: number, nowMs: number): TileSprite {
  const shaking =
    amount > 0 && amount < 1 ? SEIZE_SHAKE * (1 - amount) * Math.sin(nowMs * SEIZE_SHAKE_RATE) : 0;
  const sprite = restingSprite(tile, point);
  return {
    ...sprite,
    x: sprite.x + shaking,
    scale: TILE_SCALE * (1 - (1 - SEIZED_SCALE) * amount),
    rotation: SEIZED_TILT * seizedTilt(point) * amount,
    grey: amount,
  };
}

function lerp(a: ViewPoint, b: ViewPoint, t: number): ViewPoint {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function isSame(a: GridPoint, b: GridPoint): boolean {
  return a.x === b.x && a.y === b.y;
}

/** How far the seizing has reached a cell, 0 to 1, spreading from the centre out. */
function seizeAmount(board: VisualBoard, point: GridPoint, elapsedMs: number): number {
  const centre = { x: (board.width - 1) / 2, y: (board.height - 1) / 2 };
  const reach = Math.hypot(centre.x, centre.y) || 1;
  const delay = (Math.hypot(point.x - centre.x, point.y - centre.y) / reach) * SEIZE_SPREAD_MS;
  return clamp01((elapsedMs - delay) / SEIZE_TILE_MS);
}

function sideOf(snapshot: Snapshot, point: GridPoint): Side {
  return snapshot.cellSides[point.y * snapshot.width + point.x];
}

/** A tile falling in from its side at the start, or hidden until its turn. */
function dealtSprite(
  input: SceneInput,
  phase: Extract<Phase, { kind: "deal" }>,
  tile: Tile,
  point: GridPoint,
): TileSprite | null {
  const { snapshot } = input;
  const i = point.y * snapshot.width + point.x;
  const elapsedMs = phaseClock(input.animation, input.nowMs).elapsedMs;
  const t = clamp01((elapsedMs - phase.delays[i]) / DEAL_FALL_MS);
  if (t <= 0) return null;
  const side = sideOf(snapshot, point);
  const step = outward(side);
  const distance = depthFromEdge(point, side, snapshot) + 2;
  const target = cellCentre(point);
  const start = { x: target.x + step.x * distance, y: target.y + step.y * distance };
  const at = lerp(start, target, easeFallAndBounce(t));
  return { ...restingSprite(tile, point), ...at };
}

/** A tile blown up by a box: it flares, swells and spins away fast; still until its ring goes off. */
function explodingSprite(tile: Tile, point: GridPoint, progress: number): TileSprite {
  const sprite = restingSprite(tile, point);
  if (progress <= 0) return sprite;
  const fade = easeInQuad(progress);
  return {
    ...sprite,
    scale: TILE_SCALE * (1 + (EXPLODE_SWELL_SCALE - 1) * progress),
    alpha: 1 - fade,
    rotation: EXPLODE_SPIN * progress * (seizedTilt(point) >= 0 ? 1 : -1),
    glow: 1 - fade,
  };
}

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

function clearingSprite(tile: Tile, point: GridPoint, progress: number): TileSprite {
  const sprite = restingSprite(tile, point);
  if (progress < CLEAR_SWELL_END) {
    const swell = progress / CLEAR_SWELL_END;
    return { ...sprite, scale: TILE_SCALE * (1 + (CLEAR_SWELL_SCALE - 1) * swell), glow: swell };
  }
  const fade = (progress - CLEAR_SWELL_END) / (1 - CLEAR_SWELL_END);
  return {
    ...sprite,
    scale: TILE_SCALE * CLEAR_SWELL_SCALE * (1 - fade),
    alpha: 1 - fade,
    rotation: CLEAR_SPIN * fade,
    glow: 1 - fade,
  };
}

/** The sprite for the tile at `point` during the running phase, or null to leave it out. */
function phaseSprite(
  input: SceneInput,
  phase: Phase,
  tile: Tile,
  point: GridPoint,
): TileSprite | null {
  const { progress, elapsedMs } = phaseClock(input.animation, input.nowMs);
  switch (phase.kind) {
    case "deal":
      return dealtSprite(input, phase, tile, point);
    case "swap":
    case "reject": {
      const other = isSame(point, phase.a) ? phase.b : isSame(point, phase.b) ? phase.a : null;
      if (!other) break;
      const t =
        phase.kind === "swap"
          ? easeInOutSine(progress)
          : REJECT_NUDGE * Math.sin(Math.PI * progress);
      return { ...restingSprite(tile, point), ...lerp(cellCentre(point), cellCentre(other), t) };
    }
    case "clear": {
      const explosion = phase.exploded.find((e) => isSame(e.cell, point));
      if (explosion) {
        return explodingSprite(
          tile,
          point,
          clamp01((elapsedMs - explodeDelay(explosion.ring)) / EXPLODE_MS),
        );
      }
      if (phase.cells.some((cell) => isSame(cell, point))) {
        return clearingSprite(tile, point, clamp01(elapsedMs / CLEAR_MS));
      }
      break;
    }
    case "drop":
      // Tiles that move are drawn by `droppingSprites`.
      if (phase.drops.some((drop) => !drop.isNew && isSame(drop.from, point))) return null;
      break;
    case "seize":
      return seizedSprite(
        tile,
        point,
        seizeAmount(input.animation.board, point, elapsedMs),
        input.nowMs,
      );
  }
  return input.animation.isFrozen
    ? seizedSprite(tile, point, 1, input.nowMs)
    : idleSprite(tile, point, input.nowMs);
}

function droppingSprites(input: SceneInput, phase: Extract<Phase, { kind: "drop" }>): TileSprite[] {
  const { elapsedMs } = phaseClock(input.animation, input.nowMs);
  return phase.drops.map((drop) => {
    const t = clamp01(elapsedMs / dropDuration(dropDistance(drop)));
    const at = lerp(cellCentre(drop.from), cellCentre(drop.to), easeFallAndBounce(t));
    return { ...restingSprite(drop.tile, drop.to), ...at };
  });
}

function tileSprites(input: SceneInput): TileSprite[] {
  const { board, current } = input.animation;
  const sprites: TileSprite[] = [];
  board.cells.forEach((tile, i) => {
    if (tile === null) return;
    const point = pointOf(board, i);
    const sprite = current
      ? phaseSprite(input, current.phase, tile, point)
      : input.animation.isFrozen
        ? seizedSprite(tile, point, 1, input.nowMs)
        : idleSprite(tile, point, input.nowMs);
    if (sprite) sprites.push(sprite);
  });
  if (current?.phase.kind === "drop") sprites.push(...droppingSprites(input, current.phase));
  return sprites;
}

/** Each lane's next tile outside the board; it fades back in as the tiles in front of it land. */
function incomingSprites(input: SceneInput): TileSprite[] {
  if (!input.showIncoming) return [];
  const { animation } = input;
  const phase = animation.current?.phase;
  const { progress } = phaseClock(animation, input.nowMs);
  // While tiles drop in, each lane that took a tile shows its new next tile fading in.
  const tiles = phase?.kind === "drop" ? phase.incoming : animation.incoming;
  const enteredFrom =
    phase?.kind === "drop" ? phase.drops.filter((drop) => drop.isNew).map((drop) => drop.from) : [];
  return input.snapshot.incoming.map(({ side, line }, i) => {
    const cell = incomingCell(side, line, input.snapshot);
    const isFadingIn = phase?.kind === "deal" || enteredFrom.some((from) => isSame(from, cell));
    const centre = cellCentre(cell);
    const alpha = INCOMING_ALPHA * (isFadingIn ? progress : 1);
    return {
      tile: tiles[i],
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
    const half = 0.5;
    const step = outward(side);
    const mid = { x: c.x + step.x * half, y: c.y + step.y * half };
    const along = { x: Math.abs(step.y) * half, y: Math.abs(step.x) * half };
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
