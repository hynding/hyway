import type { Vector } from "hyway/core";
import { BOX, COLUMN_PITCH, FACT_COLUMNS, LEFT, SCENE } from "./constants.ts";

/** The top left corner of each fact's box. */
export const FACT_PLACES: ReadonlyMap<string, Vector> = new Map(
  FACT_COLUMNS.flatMap((facts, column) =>
    facts.map((fact, row): [string, Vector] => {
      const pitch = SCENE.height / facts.length;
      return [fact, { x: LEFT + column * COLUMN_PITCH, y: (row + 1 / 2) * pitch - BOX.height / 2 }];
    }),
  ),
);
