import { getMean, getSeededRandom, type TrainingSet } from "hyway/core";
import { createStepMemory } from "../../lab/createStepMemory.ts";
import { getFieldMarks } from "../../lab/getFieldMarks.ts";
import { getMethod } from "../../lab/getMethod.ts";
import { getMethodSetting } from "../../lab/getMethodSetting.ts";
import { getNumberedTone } from "../../lab/getNumberedTone.ts";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getReadableShare } from "../../lab/getReadableShare.ts";
import type { Lab } from "../../lab/Lab.ts";
import type { LabRun } from "../../lab/LabRun.ts";
import type { LabValues } from "../../lab/LabValues.ts";
import type { Mark } from "../../lab/Mark.ts";
import { PLOT, SCENE } from "../samples/constants.ts";
import { getPatternSetting } from "../samples/getPatternSetting.ts";
import { getSampleMarks } from "../samples/getSampleMarks.ts";
import { CLASS_METHODS } from "./CLASS_METHODS.ts";
import type { Classifier } from "./Classifier.ts";
import { FIELD, SETTINGS } from "./constants.ts";
import { getLessonSamples } from "./getLessonSamples.ts";

const FIELD_STRENGTH = 0.22;
const KEPT_RADIUS = 9;

/** The share of samples a classifier gets right. */
const getRightShare = (
  { getLabel }: Classifier,
  { samples, labels }: TrainingSet<number>,
): string =>
  getReadableShare(
    getMean(samples.map((sample, index) => (getLabel(sample) === labels[index] ? 1 : 0))),
  );

const getMarks = (
  { getLabel, kept = [] }: Classifier,
  trainingSet: TrainingSet<number>,
): Mark[] => [
  ...getFieldMarks(SCENE, FIELD, (middle) => ({
    tone: getNumberedTone(getLabel(PLOT.getSample(middle))),
    strength: FIELD_STRENGTH,
  })),
  ...getSampleMarks(trainingSet.samples, (index) =>
    getNumberedTone(trainingSet.labels[index] ?? 0),
  ),
  ...kept.map(({ sample, label }): Mark => ({
    kind: "dot",
    ...PLOT.getPlace(sample),
    radius: KEPT_RADIUS,
    tone: getNumberedTone(label),
  })),
];

const getRun = (values: LabValues): LabRun => {
  const { getLearner, stepName, lastStep, note, labelLimit } = getMethod(CLASS_METHODS, values);
  const { trainingSet, heldBack } = getLessonSamples(values, labelLimit);
  const getRandom = (): (() => number) => getSeededRandom(getNumberValue(values, "chance"));
  const getClassifier = createStepMemory(getLearner({ trainingSet, values, getRandom }));
  return {
    stepName,
    firstStep: 1,
    lastStep,
    getFrame: (step) => {
      const classifier = getClassifier(step);
      return {
        note,
        marks: getMarks(classifier, trainingSet),
        facts: [
          ["Right on the samples shown", getRightShare(classifier, trainingSet)],
          ["Right on samples held back", getRightShare(classifier, heldBack)],
          ...(classifier.findings ?? []),
        ],
      };
    },
  };
};

/** Learns from samples with labels which label belongs where. */
export const classLab: Lab = {
  id: "classes",
  title: "Learn labels",
  section: "Machine learning",
  summary:
    "Samples with a label each, drawn as dots. The ground has the colour of the label that the method would give there, and samples it never saw test it.",
  size: SCENE,
  settings: [getMethodSetting(CLASS_METHODS, "network"), getPatternSetting("moons"), ...SETTINGS],
  pressing: {
    hint: "Press the ground to add a sample of the colour chosen above.",
    reach: 20,
    getPressed: (values, place) => {
      const [x, y] = PLOT.getSample(place);
      const added = `${x.toFixed(2)} ${y.toFixed(2)} ${values.label ?? ""}`;
      return { ...values, added: `${values.added ?? ""} ${added}`.trim() };
    },
  },
  getSources: (values) => getMethod(CLASS_METHODS, values).sources,
  getRun,
};
