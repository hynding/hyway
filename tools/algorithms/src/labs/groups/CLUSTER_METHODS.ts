import {
  type ClusterLinkage,
  getClusterMerges,
  getDensityClusters,
  getGaussianMixture,
  getHighestIndex,
  getKMeans,
  getMergedClusters,
  getMixtureProbabilities,
} from "hyway/core";
import { getNumberedTone } from "../../lab/getNumberedTone.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getReadableNumber } from "../../lab/getReadableNumber.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import type { Mark } from "../../lab/Mark.ts";
import { PLOT } from "../samples/constants.ts";
import { getSampleMarks } from "../samples/getSampleMarks.ts";
import { LEAST_GROUP, RADIUS_STRIDE, STEPS } from "./constants.ts";
import { getGroupTones } from "./getGroupTones.ts";
import { getPartOutline } from "./getPartOutline.ts";
import type { GroupMethod } from "./GroupMethod.ts";

const CENTER_RADIUS = 11;

const getLinkage = ({ linkage }: LabValues): ClusterLinkage =>
  linkage === "single" || linkage === "complete" ? linkage : "average";

/** Samples in the colours of their groups. */
const getGroupMarks = (
  samples: readonly (readonly number[])[],
  groups: readonly (number | null)[],
  leastSize?: number,
): Mark[] => {
  const tones = getGroupTones(groups, leastSize);
  return getSampleMarks(samples, (index) => tones[index] ?? "muted");
};

const getGroupCount = (groups: readonly (number | null)[]): number =>
  new Set(groups.filter((group) => group !== null)).size;

/** The methods that put samples into groups. */
export const CLUSTER_METHODS: Readonly<Record<string, GroupMethod>> = {
  means: {
    label: "k-means",
    sources: ["machine-learning/clustering/getKMeans"],
    stepName: "round",
    firstStep: 1,
    getLastStep: () => STEPS.means,
    note: "Each sample goes to the nearest centre, then each centre to the middle of its samples, and again. It likes round groups of much the same size.",
    getLearner: ({ samples, values, getRandom }) => {
      const clusterCount = getNumberValue(values, "groups");
      return (maxRounds) => {
        const found = getKMeans(samples, { clusterCount, maxRounds }, getRandom());
        const centers = found.centers.map((center, index): Mark => ({
          kind: "dot",
          ...PLOT.getPlace(center),
          radius: CENTER_RADIUS,
          tone: getNumberedTone(index),
          label: `centre ${index + 1}`,
        }));
        return {
          marks: [
            ...getSampleMarks(samples, (index) => getNumberedTone(found.clusters[index] ?? 0)),
            ...centers,
          ],
          facts: [
            ["Squared distances to the centres", getReadableNumber(found.cost)],
            ["Settled", found.isSettled ? "yes" : "not yet"],
          ],
        };
      };
    },
  },
  mixture: {
    label: "Gaussian mixture",
    sources: [
      "inference/mixtures/getGaussianMixture",
      "inference/mixtures/getMixtureProbabilities",
    ],
    stepName: "round",
    firstStep: 1,
    getLastStep: () => STEPS.mixture,
    note: "Expectation–maximization: how likely is each sample from each part, and what would the parts be if that were so? The parts may be long and lean.",
    getLearner: ({ samples, values, getRandom }) => {
      const partCount = getNumberValue(values, "groups");
      return (maxRounds) => {
        const mixture = getGaussianMixture(samples, { partCount, maxRounds }, getRandom());
        const outlines = mixture.parts.map((part, index): Mark => ({
          kind: "line",
          points: getPartOutline(part),
          tone: getNumberedTone(index),
        }));
        const groups = samples.map(
          (sample) => getHighestIndex(getMixtureProbabilities(mixture.parts, sample)) ?? 0,
        );
        return {
          marks: [
            ...outlines,
            ...getSampleMarks(samples, (index) => getNumberedTone(groups[index] ?? 0)),
          ],
          facts: [
            ["Log-likelihood", getReadableNumber(mixture.logLikelihood)],
            ["Settled", mixture.isSettled ? "yes" : "not yet"],
          ],
        };
      };
    },
  },
  density: {
    label: "Density clusters (DBSCAN)",
    sources: ["machine-learning/clustering/getDensityClusters"],
    stepName: "reach",
    firstStep: 1,
    getLastStep: () => STEPS.density,
    note: "Samples with enough others within reach belong together, whatever shape that makes. Those in no dense place stay grey. Each step reaches a little further.",
    getLearner: ({ samples, values }) => {
      const minSamples = getNumberValue(values, "core");
      return (step) => {
        const radius = step * RADIUS_STRIDE;
        const groups = getDensityClusters(samples, { radius, minSamples });
        return {
          marks: getGroupMarks(samples, groups),
          facts: [
            ["Reach", getReadableNumber(radius)],
            ["Groups", getGroupCount(groups).toString()],
            ["In no group", groups.filter((group) => group === null).length.toString()],
          ],
        };
      };
    },
  },
  merges: {
    label: "Hierarchical clustering",
    sources: [
      "machine-learning/clustering/getClusterMerges",
      "machine-learning/clustering/getMergedClusters",
    ],
    stepName: "merge",
    getLastStep: (sampleCount, values) => sampleCount - getNumberValue(values, "groups"),
    note: "Every sample begins on its own, and the two nearest clusters become one, again and again, until as many groups are left as asked for.",
    getLearner: ({ samples, values }) => {
      const merges = getClusterMerges(samples, getLinkage(values));
      return (step) => {
        const groups = getMergedClusters(merges, samples.length - step);
        const last = merges[step - 1];
        return {
          marks: getGroupMarks(samples, groups, LEAST_GROUP),
          facts: [
            ["Clusters", (samples.length - step).toString()],
            ["Distance of the last two merged", last ? getReadableNumber(last.distance) : "–"],
          ],
        };
      };
    },
  },
};
