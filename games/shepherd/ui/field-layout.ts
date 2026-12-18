import type { Pen, Snapshot } from "./engine.ts";

/** The field in layout units; renderers scale it to their own size. */
export const FIELD_WIDTH = 600;
export const FIELD_HEIGHT = 300;
/** Each pen is a grid of square cells, PEN_COLUMNS wide, at one side of the field. */
const PEN_COLUMNS = 4;
const PEN_CELL = 60;
const PEN_WIDTH = PEN_COLUMNS * PEN_CELL;
/** The waiting critter's cell, in the middle of the field. */
const WAITING_CELL = 110;

/** Where a critter goes and how big its cell is, in layout units. */
export interface Placement {
  role: Pen | "waiting";
  x: number;
  y: number;
  cell: number;
  features: readonly number[];
}

/** The left edge of a pen's grid. */
export const penLeft = (pen: Pen): number => (pen === "left" ? 0 : FIELD_WIDTH - PEN_WIDTH);
export const PEN_PIXEL_WIDTH = PEN_WIDTH;

/** Where every penned critter and the waiting critter sit. */
export function getPlacements(snapshot: Snapshot): Placement[] {
  const counts: Record<Pen, number> = { left: 0, right: 0 };
  const penned = snapshot.pens.map(({ pen, features }): Placement => {
    const index = counts[pen];
    counts[pen] = index + 1;
    return {
      role: pen,
      x: penLeft(pen) + ((index % PEN_COLUMNS) + 1 / 2) * PEN_CELL,
      y: (Math.floor(index / PEN_COLUMNS) + 1 / 2) * PEN_CELL,
      cell: PEN_CELL,
      features,
    };
  });
  const waiting: Placement = {
    role: "waiting",
    x: FIELD_WIDTH / 2,
    y: FIELD_HEIGHT / 2,
    cell: WAITING_CELL,
    features: snapshot.critter,
  };
  return snapshot.status === "playing" ? [...penned, waiting] : penned;
}
