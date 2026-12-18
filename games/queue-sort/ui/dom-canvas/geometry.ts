import type { QueueGrid } from "../layout.ts";

/** Sizes in items: a tube is a little wider than an item and leaves room above for a lifted run. */
const TUBE_WIDTH = 1.25;
const TUBE_GAP = 0.55;
const TUBE_PADDING = 0.15;
const LIFT_ROOM = 1.3;
const ROW_GAP = 0.35;

/** A tube's outline on the canvas, in canvas pixels. */
export interface TubeRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where everything goes for one size of canvas. */
export interface BoardGeometry {
  /** Item diameter in canvas pixels. */
  unit: number;
  tubes: TubeRect[];
  /** How far a selected run rises. */
  lift: number;
}

function rowHeight(queueSize: number): number {
  return LIFT_ROOM + queueSize + TUBE_PADDING * 2 + ROW_GAP;
}

function boardWidth(grid: QueueGrid): number {
  return grid.columns * (TUBE_WIDTH + TUBE_GAP) + TUBE_GAP;
}

/** Canvas height for a width, so the board keeps its shape. */
export function boardHeight(width: number, grid: QueueGrid, queueSize: number): number {
  return (width / boardWidth(grid)) * grid.rows * rowHeight(queueSize);
}

export function boardGeometry(width: number, grid: QueueGrid, queueSize: number): BoardGeometry {
  const unit = width / boardWidth(grid);
  const count = grid.columns * grid.rows;
  const tubes = Array.from({ length: count }, (_, index): TubeRect => {
    const column = index % grid.columns;
    const row = Math.floor(index / grid.columns);
    return {
      x: (TUBE_GAP + column * (TUBE_WIDTH + TUBE_GAP)) * unit,
      y: (row * rowHeight(queueSize) + LIFT_ROOM) * unit,
      width: TUBE_WIDTH * unit,
      height: (queueSize + TUBE_PADDING * 2) * unit,
    };
  });
  return { unit, tubes, lift: (LIFT_ROOM - TUBE_PADDING) * unit };
}

/** The tube whose column holds the point, lift room included, or null. */
export function tubeAt(geometry: BoardGeometry, x: number, y: number): number | null {
  const index = geometry.tubes.findIndex(
    (tube) =>
      x >= tube.x &&
      x <= tube.x + tube.width &&
      y >= tube.y - geometry.lift &&
      y <= tube.y + tube.height,
  );
  return index < 0 ? null : index;
}

/** Top-left corner of the item in `slot` (0 is the bottom), before any lift. */
export function itemCorner(
  geometry: BoardGeometry,
  tube: TubeRect,
  slot: number,
): { x: number; y: number } {
  const padding = TUBE_PADDING * geometry.unit;
  return {
    x: tube.x + (tube.width - geometry.unit) / 2,
    y: tube.y + tube.height - padding - (slot + 1) * geometry.unit,
  };
}
