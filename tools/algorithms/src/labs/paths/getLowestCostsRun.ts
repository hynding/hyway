import { getLowestCosts } from "hyway/core";
import type { LabRun } from "../../lab/LabRun.ts";
import type { Mark } from "../../lab/Mark.ts";
import { CELL } from "./constants.ts";
import { getMapMarks } from "./getMapMarks.ts";
import type { PathMap } from "./PathMap.ts";

const NEAR_STRENGTH = 0.65;
const FAR_STRENGTH = 0.1;

/** The cells that can be reached for more and more, each with what it costs at least. */
export const getLowestCostsRun = (map: PathMap, note: string): LabRun => {
  const costs = getLowestCosts({ ...map.graph, isGoal: () => false });
  const highest = Math.max(...costs.map((cost) => cost ?? 0));
  const getMarks = (limit: number): Mark[] =>
    costs.flatMap((cost, node): Mark[] => {
      if (cost === null || cost > limit) return [];
      const { x, y } = map.getPoint(node);
      const nearness = highest === 0 ? 1 : 1 - cost / highest;
      const strength = FAR_STRENGTH + nearness * (NEAR_STRENGTH - FAR_STRENGTH);
      const place = { x: x * CELL, y: y * CELL };
      const middle = { x: place.x + CELL / 2, y: place.y + CELL / 2 };
      const size = { width: CELL, height: CELL };
      return [
        { kind: "cell", ...place, ...size, tone: "first", strength },
        { kind: "text", ...middle, tone: "strong", text: cost.toString(), size: "small" },
      ];
    });
  return {
    stepName: "cost",
    lastStep: highest,
    getFrame: (step) => ({
      note,
      marks: getMapMarks(map, getMarks(step)),
      facts: [
        [
          "Cells within reach",
          costs.filter((cost) => cost !== null && cost <= step).length.toString(),
        ],
        [
          "Cells out of every reach",
          costs.filter((cost, node) => cost === null && map.costs[node] !== null).length.toString(),
        ],
        ["Dearest cell to reach", highest.toString()],
      ],
    }),
  };
};
