import { getAnomalyScore, getGrowingMap, getIsolationForest, type MapNode } from "hyway/core";
import { getFieldMarks } from "../../lab/getFieldMarks.ts";
import { getReadableNumber } from "../../lab/getReadableNumber.ts";
import type { Mark } from "../../lab/Mark.ts";
import { PLOT, SCENE } from "../samples/constants.ts";
import { getSampleMarks } from "../samples/getSampleMarks.ts";
import { CLUSTER_METHODS } from "./CLUSTER_METHODS.ts";
import { FIELD, MAP, STEPS } from "./constants.ts";
import type { GroupMethod } from "./GroupMethod.ts";

const NODE_RADIUS = 6;
/** A sample that scores above this is called odd. */
const ODD_SCORE = 0.6;
const SCORE_STRENGTH = 0.8;

/** The nodes of a map and lines between those next to each other in it. */
const getMapMarks = (nodes: readonly MapNode[]): Mark[] => {
  const lines = nodes.flatMap(({ place, weights }) =>
    nodes
      .filter(({ place: { x, y } }) => x - place.x + (y - place.y) === 1)
      .filter(({ place: { x, y } }) => x === place.x || y === place.y)
      .map((next): Mark => ({
        kind: "line",
        points: [PLOT.getPlace(weights), PLOT.getPlace(next.weights)],
        tone: "second",
      })),
  );
  const dots = nodes.map(({ place, weights }): Mark => ({
    kind: "dot",
    ...PLOT.getPlace(weights),
    radius: NODE_RADIUS,
    tone: "second",
    label: `node ${place.x}, ${place.y}`,
  }));
  return [...lines, ...dots];
};

/** The methods that find out how samples lie. */
export const GROUP_METHODS: Readonly<Record<string, GroupMethod>> = {
  ...CLUSTER_METHODS,
  map: {
    label: "Growing self-organizing map",
    sources: ["neural-networks/growing-maps/getGrowingMap"],
    stepName: "epoch",
    getLastStep: () => STEPS.map,
    note: "A net is drawn over the samples. Each sample pulls the nearest node and its neighbours, and the net grows at its edge where nodes are too far from their samples.",
    getLearner:
      ({ samples, getRandom }) =>
      (step) => {
        const growingEpochCount = Math.ceil(step / 2);
        const epochs = { growingEpochCount, smoothingEpochCount: step - growingEpochCount };
        const nodes = getGrowingMap(samples, { ...MAP, ...epochs }, getRandom());
        return {
          marks: [...getSampleMarks(samples, () => "muted"), ...getMapMarks(nodes)],
          facts: [["Nodes", nodes.length.toString()]],
        };
      },
  },
  isolation: {
    label: "Isolation forest",
    sources: [
      "machine-learning/isolation-forests/getIsolationForest",
      "machine-learning/isolation-forests/getAnomalyScore",
    ],
    stepName: "tree",
    firstStep: 1,
    getLastStep: () => STEPS.isolation,
    note: "It looks for what belongs to no group: trees cut the ground at random, and a sample that is soon alone is odd. The redder the ground, the odder a sample there would be.",
    getLearner:
      ({ samples, getRandom }) =>
      (treeCount) => {
        const forest = getIsolationForest(samples, { treeCount }, getRandom());
        const scores = samples.map((sample) => getAnomalyScore(forest, sample));
        const ground = getFieldMarks(SCENE, FIELD, (middle) => {
          const score = getAnomalyScore(forest, PLOT.getSample(middle));
          return { tone: "bad", strength: Math.max(0, 2 * score - 1) * SCORE_STRENGTH };
        });
        const isOdd = (index: number): boolean => (scores[index] ?? 0) > ODD_SCORE;
        return {
          marks: [
            ...ground,
            ...getSampleMarks(samples, (index) => (isOdd(index) ? "bad" : "first")),
          ],
          facts: [
            ["Odd samples", scores.filter((score) => score > ODD_SCORE).length.toString()],
            ["Highest score", getReadableNumber(Math.max(...scores))],
          ],
        };
      },
  },
};
