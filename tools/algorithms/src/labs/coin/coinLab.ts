import { getDotProduct, getHighestIndex, getPosterior, getRequiredItem } from "hyway/core";
import { createSequence } from "../../lab/createSequence.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getReadableShare } from "../../lab/getReadableShare.ts";
import { getValuesRandom } from "../../lab/getValuesRandom.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import type { Mark } from "../../lab/Mark.ts";
import {
  BAR_GAP,
  BASE,
  MARGIN,
  PLOT_HEIGHT,
  PRIORS,
  SCENE,
  SETTINGS,
  SHARES,
  THROWS,
} from "./constants.ts";

const PERCENT = 100;
const LABEL_DROP = 18;
/** Every so manieth bar has its share written below it. */
const LABEL_EVERY = 2;

/** A bar for each explanation, as high as it is likely, the true one marked. */
const getMarks = (chances: readonly number[], truth: number): Mark[] => {
  const pitch = (SCENE.width - 2 * MARGIN) / SHARES.length;
  const highest = Math.max(...chances);
  return SHARES.flatMap((share, index): Mark[] => {
    const chance = getRequiredItem(chances, index);
    const height = (chance / highest) * PLOT_HEIGHT;
    const left = MARGIN + index * pitch;
    const isTrue = Math.round(share * PERCENT) === truth;
    const bar: Mark = {
      kind: "cell",
      x: left + BAR_GAP,
      y: BASE - height,
      width: pitch - 2 * BAR_GAP,
      height,
      tone: isTrue ? "second" : "first",
      label: `${getReadableShare(share)} heads: ${getReadableShare(chance)} likely`,
    };
    if (index % LABEL_EVERY !== 0) return [bar];
    const middle = left + pitch / 2;
    const text = getReadableShare(share);
    return [
      bar,
      { kind: "text", x: middle, y: BASE + LABEL_DROP, text, tone: "muted", size: "small" },
    ];
  });
};

const getRun = (values: LabValues): LabRun => {
  const truth = getNumberValue(values, "heads");
  const random = getValuesRandom(values);
  const throws = Array.from({ length: THROWS }, () => random() < truth / PERCENT);
  const getWeight = PRIORS[values.prior ?? ""];
  if (getWeight === undefined) throw new RangeError("there is no such prior");
  const getChances = createSequence<readonly number[]>(
    // Weights become chances when nothing is learnt from them.
    getPosterior(
      SHARES.map(getWeight),
      SHARES.map(() => 1),
    ) ?? [],
    (chances, step) => {
      const isHeads = getRequiredItem(throws, step - 1);
      const likelihoods = SHARES.map((share) => (isHeads ? share : 1 - share));
      return getPosterior(chances, likelihoods) ?? chances;
    },
  );
  return {
    stepName: "throw",
    lastStep: THROWS,
    getFrame: (step) => {
      const chances = getChances(step);
      const heads = throws.slice(0, step).filter(Boolean).length;
      const best = getRequiredItem(SHARES, getHighestIndex(chances) ?? 0);
      return {
        note: "How likely each explanation is. Each throw weighs it by how well it told that throw: Bayes’ theorem, once for every throw. Orange is the truth.",
        marks: getMarks(chances, truth),
        facts: [
          ["Heads and tails", `${heads} and ${step - heads}`],
          ["Likeliest share of heads", getReadableShare(best)],
          ["Chance of heads next", getReadableShare(getDotProduct(chances, SHARES))],
        ],
      };
    },
  };
};

/** Learns from throws how a coin is bent. */
export const coinLab: Lab = {
  id: "coin",
  title: "Weigh explanations",
  section: "Statistics and inference",
  summary:
    "A coin that may be bent: how often does it show heads? Every answer starts as likely as you let it, and each throw makes some likelier and others less so.",
  size: SCENE,
  settings: SETTINGS,
  getSources: () => ["inference/bayes/getPosterior"],
  getRun,
};
