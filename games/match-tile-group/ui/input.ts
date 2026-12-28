import type { GridPoint } from "../typescript/src/index.ts";
import { cellAt } from "./layout.ts";
import type { ViewSize } from "./layout.ts";

/** How far (in cells) a pointer must travel before it counts as a swipe instead of a tap. */
const SWIPE_CELLS = 0.35;

export type Direction = "up" | "down" | "left" | "right";

const STEPS: Record<Direction, GridPoint> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function stepped(point: GridPoint, direction: Direction): GridPoint {
  return { x: point.x + STEPS[direction].x, y: point.y + STEPS[direction].y };
}

function isSame(a: GridPoint, b: GridPoint): boolean {
  return a.x === b.x && a.y === b.y;
}

function isNeighbour(a: GridPoint, b: GridPoint): boolean {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
}

/**
 * What a tap on a cell does with the current selection: selects it, clears the selection when it is
 * tapped again, or asks to swap when it is the selection's neighbour.
 */
export function tapped(
  selected: GridPoint | null,
  cell: GridPoint,
): { selected: GridPoint | null; swap: [GridPoint, GridPoint] | null } {
  if (selected && isSame(selected, cell)) return { selected: null, swap: null };
  if (selected && isNeighbour(selected, cell)) return { selected: null, swap: [selected, cell] };
  return { selected: cell, swap: null };
}

/** The main direction of a drag, once it is long enough to be a swipe. */
export function swipeDirection(dx: number, dy: number): Direction | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_CELLS) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
}

export interface PointerHandlers {
  tap(cell: GridPoint): void;
  swipe(from: GridPoint, direction: Direction): void;
}

/** Turns taps and drags on the stage into cells (in board coordinates) and swipe directions. */
export function bindPointerInput(
  stage: HTMLElement,
  view: () => ViewSize,
  handlers: PointerHandlers,
): void {
  let start: { x: number; y: number; cell: GridPoint } | null = null;
  const toView = (e: PointerEvent) => {
    const rect = stage.getBoundingClientRect();
    const unit = rect.width / view().columns;
    return { x: (e.clientX - rect.left) / unit, y: (e.clientY - rect.top) / unit };
  };
  stage.addEventListener("pointerdown", (e) => {
    const at = toView(e);
    start = { ...at, cell: cellAt(at) };
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!start) return;
    const at = toView(e);
    const direction = swipeDirection(at.x - start.x, at.y - start.y);
    if (direction === null) return;
    handlers.swipe(start.cell, direction);
    start = null;
  });
  stage.addEventListener("pointerup", () => {
    if (start) handlers.tap(start.cell);
    start = null;
  });
  stage.addEventListener("pointercancel", () => {
    start = null;
  });
}

const KEY_DIRECTIONS: Partial<Record<string, Direction>> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
};

export interface KeyHandlers {
  move(direction: Direction): void;
  press(): void;
  cancel(): void;
}

/** Arrow keys or WASD move, Space or Enter press, Escape cancels. Keys typed into the settings form are left alone. */
export function bindKeyInput(target: Window, handlers: KeyHandlers): void {
  target.addEventListener("keydown", (e) => {
    if (e.target instanceof HTMLElement && e.target.closest("form, input, button, select")) return;
    const direction = KEY_DIRECTIONS[e.code];
    if (direction !== undefined) handlers.move(direction);
    else if (e.code === "Space" || e.code === "Enter") handlers.press();
    else if (e.code === "Escape") handlers.cancel();
    else return;
    e.preventDefault();
  });
}
