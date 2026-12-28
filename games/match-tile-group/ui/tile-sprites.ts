import { getRequiredItem } from "hyway/core";
import type { VisualBoard } from "./animator.ts";
import { phaseClock } from "./animator.ts";
import { clamp01, easeFallAndBounce, easeInOutSine, easeInQuad } from "./easing.ts";
import type { GridPoint } from "../typescript/src/index.ts";
import { cellCentre, depthFromEdge, isSamePoint, outward, sideOf } from "./layout.ts";
import type { ViewPoint } from "./layout.ts";
import type { SceneInput, TileSprite } from "./scene-types.ts";
import type { Tile } from "./tile.ts";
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

/** A tile and the cell it sits in. */
interface PlacedTile {
  tile: Tile;
  point: GridPoint;
}

type PhaseOf<K extends Phase["kind"]> = Extract<Phase, { kind: K }>;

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
const EXPLODE_SWELL_SCALE = 1.45;
const EXPLODE_SPIN = 1.4;
/** Dealt tiles start this many cells beyond their side's edge. */
const DEAL_START_CELLS = 2;

/** Idle phases scatter cells over this many steps; prime strides keep neighbours out of step. */
const IDLE_PHASE_STEPS = 17;
const IDLE_STRIDE_X = 7;
const IDLE_STRIDE_Y = 13;
/** Seized tiles tilt by one of five steps from -1 to 1. */
const TILT_STEPS = 5;
const TILT_STRIDE_X = 5;
const TILT_STRIDE_Y = 3;
const MIDDLE_TILT_STEP = 2;

function pointOf(board: VisualBoard, i: number): GridPoint {
  return { x: i % board.width, y: Math.floor(i / board.width) };
}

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

function restingSprite({ tile, point }: PlacedTile): TileSprite {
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

function idleSprite(placed: PlacedTile, nowMs: number): TileSprite {
  const wave = Math.sin(2 * Math.PI * (nowMs / IDLE_PERIOD_MS + idlePhase(placed.point)));
  const sprite = restingSprite(placed);
  return { ...sprite, scale: TILE_SCALE * (1 + IDLE_PULSE * wave), y: sprite.y + IDLE_BOB * wave };
}

/** A tile `amount` (0 to 1) of the way to seized: grey, shrunk and tilted, shaking on the way. */
function seizedSprite(placed: PlacedTile, amount: number, nowMs: number): TileSprite {
  const shaking =
    amount > 0 && amount < 1 ? SEIZE_SHAKE * (1 - amount) * Math.sin(nowMs * SEIZE_SHAKE_RATE) : 0;
  const sprite = restingSprite(placed);
  return {
    ...sprite,
    x: sprite.x + shaking,
    scale: TILE_SCALE * (1 - (1 - SEIZED_SCALE) * amount),
    rotation: SEIZED_TILT * seizedTilt(placed.point) * amount,
    grey: amount,
  };
}

/** A tile between phases: fully seized once the game is frozen, otherwise idling. */
function restSprite(input: SceneInput, placed: PlacedTile): TileSprite {
  return input.animation.isFrozen
    ? seizedSprite(placed, 1, input.nowMs)
    : idleSprite(placed, input.nowMs);
}

function lerp(a: ViewPoint, b: ViewPoint, t: number): ViewPoint {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

/** How far the seizing has reached a cell, 0 to 1, spreading from the centre out. */
function seizeAmount(board: VisualBoard, point: GridPoint, elapsedMs: number): number {
  const centre = { x: (board.width - 1) / 2, y: (board.height - 1) / 2 };
  const farthest = Math.hypot(centre.x, centre.y);
  // A one-cell board has no spread: its only cell is the centre.
  const reach = farthest === 0 ? 1 : farthest;
  const delay = (Math.hypot(point.x - centre.x, point.y - centre.y) / reach) * SEIZE_SPREAD_MS;
  return clamp01((elapsedMs - delay) / SEIZE_TILE_MS);
}

/** A tile falling in from its side at the start, or hidden until its turn. */
function dealtSprite(input: SceneInput, phase: PhaseOf<"deal">, placed: PlacedTile) {
  const { snapshot } = input;
  const { point } = placed;
  const i = point.y * snapshot.width + point.x;
  const elapsedMs = phaseClock(input.animation, input.nowMs).elapsedMs;
  const t = clamp01((elapsedMs - getRequiredItem(phase.delays, i)) / DEAL_FALL_MS);
  if (t <= 0) return null;
  const side = sideOf(snapshot, point);
  const step = outward(side);
  const distance = depthFromEdge(point, side, snapshot) + DEAL_START_CELLS;
  const target = cellCentre(point);
  const start = { x: target.x + step.x * distance, y: target.y + step.y * distance };
  const at = lerp(start, target, easeFallAndBounce(t));
  return { ...restingSprite(placed), ...at };
}

/** A tile blown up by a box: it flares, swells and spins away fast; still until its ring goes off. */
function explodingSprite(placed: PlacedTile, progress: number): TileSprite {
  const sprite = restingSprite(placed);
  if (progress <= 0) return sprite;
  const fade = easeInQuad(progress);
  return {
    ...sprite,
    scale: TILE_SCALE * (1 + (EXPLODE_SWELL_SCALE - 1) * progress),
    alpha: 1 - fade,
    rotation: EXPLODE_SPIN * progress * (seizedTilt(placed.point) >= 0 ? 1 : -1),
    glow: 1 - fade,
  };
}

function clearingSprite(placed: PlacedTile, progress: number): TileSprite {
  const sprite = restingSprite(placed);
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

/** The other cell of a swap, when `point` is one of the two. */
function swapPartner(phase: PhaseOf<"swap" | "reject">, point: GridPoint): GridPoint | null {
  if (isSamePoint(point, phase.a)) return phase.b;
  if (isSamePoint(point, phase.b)) return phase.a;
  return null;
}

/** A swapped tile moves to its partner's cell; a rejected one nudges toward it and back. */
function swappingSprite(input: SceneInput, phase: PhaseOf<"swap" | "reject">, placed: PlacedTile) {
  const other = swapPartner(phase, placed.point);
  if (other === null) return restSprite(input, placed);
  const { progress } = phaseClock(input.animation, input.nowMs);
  const t =
    phase.kind === "swap" ? easeInOutSine(progress) : REJECT_NUDGE * Math.sin(Math.PI * progress);
  return { ...restingSprite(placed), ...lerp(cellCentre(placed.point), cellCentre(other), t) };
}

/** Exploding and matched tiles animate away; the rest keep still. */
function clearPhaseSprite(input: SceneInput, phase: PhaseOf<"clear">, placed: PlacedTile) {
  const { elapsedMs } = phaseClock(input.animation, input.nowMs);
  const explosion = phase.exploded.find((e) => isSamePoint(e.cell, placed.point));
  if (explosion) {
    return explodingSprite(
      placed,
      clamp01((elapsedMs - explodeDelay(explosion.ring)) / EXPLODE_MS),
    );
  }
  if (phase.cells.some((cell) => isSamePoint(cell, placed.point))) {
    return clearingSprite(placed, clamp01(elapsedMs / CLEAR_MS));
  }
  return restSprite(input, placed);
}

/** The sprite for a tile during the running phase, or null to leave it out. */
function phaseSprite(input: SceneInput, phase: Phase, placed: PlacedTile): TileSprite | null {
  switch (phase.kind) {
    case "deal":
      return dealtSprite(input, phase, placed);
    case "swap":
    case "reject":
      return swappingSprite(input, phase, placed);
    case "clear":
      return clearPhaseSprite(input, phase, placed);
    case "drop": {
      // Tiles that move are drawn by `droppingSprites`.
      const isMoving = phase.drops.some(
        (drop) => !drop.isNew && isSamePoint(drop.from, placed.point),
      );
      return isMoving ? null : restSprite(input, placed);
    }
    case "seize": {
      const { elapsedMs } = phaseClock(input.animation, input.nowMs);
      const amount = seizeAmount(input.animation.board, placed.point, elapsedMs);
      return seizedSprite(placed, amount, input.nowMs);
    }
  }
}

function droppingSprites(input: SceneInput, phase: PhaseOf<"drop">): TileSprite[] {
  const { elapsedMs } = phaseClock(input.animation, input.nowMs);
  return phase.drops.map((drop) => {
    const t = clamp01(elapsedMs / dropDuration(dropDistance(drop)));
    const at = lerp(cellCentre(drop.from), cellCentre(drop.to), easeFallAndBounce(t));
    return { ...restingSprite({ tile: drop.tile, point: drop.to }), ...at };
  });
}

/** Every tile on the board as drawn this frame, plus the tiles still falling into place. */
export function tileSprites(input: SceneInput): TileSprite[] {
  const { board, current } = input.animation;
  const sprites: TileSprite[] = [];
  board.cells.forEach((tile, i) => {
    if (tile === null) return;
    const placed = { tile, point: pointOf(board, i) };
    const sprite = current ? phaseSprite(input, current.phase, placed) : restSprite(input, placed);
    if (sprite) sprites.push(sprite);
  });
  if (current?.phase.kind === "drop") sprites.push(...droppingSprites(input, current.phase));
  return sprites;
}
