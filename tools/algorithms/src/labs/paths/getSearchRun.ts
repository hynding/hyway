import type { SearchResult } from "hyway/core";
import type { LabRun } from "../../lab/LabRun.ts";
import type { Mark } from "../../lab/Mark.ts";
import { getReadableNumber } from "../../lab/getReadableNumber.ts";
import type { Table } from "../../lab/Table.ts";
import { CELL, MAX_STEPS, MAX_VISITS } from "./constants.ts";
import { getMapMarks } from "./getMapMarks.ts";
import { PATH_METHODS } from "./PATH_METHODS.ts";
import type { PathMap } from "./PathMap.ts";

const SEEN_STRENGTH = 0.16;
const NEWEST_STRENGTH = 0.55;

const getLookedMarks = ({ getPoint }: PathMap, looked: readonly number[]): Mark[] =>
  [...new Set(looked)].map((node) => {
    const { x, y } = getPoint(node);
    return {
      kind: "cell",
      x: x * CELL,
      y: y * CELL,
      width: CELL,
      height: CELL,
      tone: "first",
      strength: node === looked.at(-1) ? NEWEST_STRENGTH : SEEN_STRENGTH,
    };
  });

const getWayMarks = ({ getPoint }: PathMap, { path }: SearchResult): Mark[] => {
  if (path === null) return [];
  const points = path.nodes.map(getPoint).map(({ x, y }) => ({
    x: (x + 1 / 2) * CELL,
    y: (y + 1 / 2) * CELL,
  }));
  return [{ kind: "line", points, tone: "second", stroke: "thick" }];
};

/** What every search finds on the map, side by side. */
const getComparison = (map: PathMap, beamWidth: number): Table => ({
  caption: "Every search on this map",
  head: ["Search", "Cost", "Steps", "Looks"],
  rows: Object.values(PATH_METHODS).flatMap(({ label, getResult }) => {
    if (getResult === null) return [];
    const { path, visited } = getResult(map, beamWidth);
    const found =
      path === null
        ? ["none", "–"]
        : [getReadableNumber(path.cost), (path.nodes.length - 1).toString()];
    return [[label, ...found, getReadableNumber(visited.length)]];
  }),
});

const getOutcome = ({ path, visited }: SearchResult): string => {
  if (path !== null) return "found";
  return visited.length >= MAX_VISITS ? "given up" : "none there";
};

/** A search of the map, one look after another; the way it found is shown at the end. */
export const getSearchRun = (
  map: PathMap,
  { result, note, beamWidth }: { result: SearchResult; note: string; beamWidth: number },
): LabRun => {
  const { visited, path } = result;
  const lastStep = Math.min(visited.length, MAX_STEPS);
  const table = getComparison(map, beamWidth);
  return {
    stepName: "look",
    lastStep,
    getFrame: (step) => {
      const looked = visited.slice(0, Math.ceil((step / lastStep) * visited.length));
      const isOver = step === lastStep;
      const way = isOver ? getWayMarks(map, result) : [];
      return {
        note,
        marks: getMapMarks(map, [...getLookedMarks(map, looked), ...way]),
        facts: [
          ["Looks at cells", getReadableNumber(looked.length)],
          ["Way to the goal", isOver ? getOutcome(result) : "looking"],
          ["What the way costs", isOver && path !== null ? getReadableNumber(path.cost) : "–"],
        ],
        table,
      };
    },
  };
};
