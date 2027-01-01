import {
  getLogisticPrediction,
  getLogisticRegression,
  getNaiveBayes,
  getNaiveBayesPrediction,
  getNearestNeighbourPrediction,
  getRadialKernel,
  getRequiredItem,
  getVectorQuantization,
} from "hyway/core";
import type { ClassMethod } from "./ClassMethod.ts";
import { LOGISTIC_STRIDE, PROTOTYPES_PER_LABEL, RADIAL_WIDTH, STEPS } from "./constants.ts";
import { getNetworkLearner } from "./getNetworkLearner.ts";
import { getVectorLearner } from "./getVectorLearner.ts";
import { TREE_METHODS } from "./TREE_METHODS.ts";

const VECTOR_SOURCES = [
  "machine-learning/support-vector-machines/getSupportVectorMachine",
  "machine-learning/support-vector-machines/getSupportVectorPrediction",
];

/** The methods that learn labels. */
export const CLASS_METHODS: Readonly<Record<string, ClassMethod>> = {
  logistic: {
    label: "Logistic regression",
    sources: [
      "machine-learning/linear-models/getLogisticRegression",
      "machine-learning/linear-models/getLogisticPrediction",
    ],
    stepName: "stage",
    lastStep: STEPS.logistic,
    note: "It draws straight borders, each where two labels are as likely, so it fails where no straight line will do.",
    getLearner:
      ({ trainingSet }) =>
      (step) => {
        const regression = getLogisticRegression(trainingSet, { maxSteps: step * LOGISTIC_STRIDE });
        return { getLabel: (sample) => getLogisticPrediction(regression, sample) };
      },
  },
  bayes: {
    label: "Naive Bayes",
    sources: [
      "machine-learning/naive-bayes/getNaiveBayes",
      "machine-learning/naive-bayes/getNaiveBayesPrediction",
    ],
    stepName: "pass",
    lastStep: 1,
    note: "One pass over the samples tells where each label lies and how widely. It takes the two features to have nothing to do with each other.",
    getLearner:
      ({ trainingSet }) =>
      () => {
        const classes = getNaiveBayes(trainingSet);
        return { getLabel: (sample) => getNaiveBayesPrediction(classes, sample) };
      },
  },
  neighbours: {
    label: "Nearest neighbours",
    sources: ["machine-learning/nearest-neighbours/getNearestNeighbourPrediction"],
    stepName: "neighbours",
    lastStep: STEPS.neighbours,
    note: "It learns nothing and asks the nearest samples for their label. With one neighbour every stray has its island; with more, borders grow smooth.",
    getLearner:
      ({ trainingSet }) =>
      (count) => ({
        getLabel: (sample) => getNearestNeighbourPrediction(trainingSet, sample, count),
      }),
  },
  ...TREE_METHODS,
  straight: {
    label: "Support vector machine, straight",
    sources: VECTOR_SOURCES,
    stepName: "stage",
    lastStep: STEPS.vectors,
    labelLimit: 2,
    note: "It puts the border as far from both labels as it can. Only the large samples bear on it. It tells two labels apart, so green is left out.",
    getLearner: getVectorLearner(),
  },
  radial: {
    label: "Support vector machine, bent",
    sources: [...VECTOR_SOURCES, "machine-learning/support-vector-machines/getRadialKernel"],
    stepName: "stage",
    lastStep: STEPS.vectors,
    labelLimit: 2,
    note: "A radial kernel goes by how near samples are, so the border may bend. Only the large samples bear on it. Green is left out.",
    getLearner: getVectorLearner(getRadialKernel(RADIAL_WIDTH)),
  },
  network: {
    label: "Neural network",
    sources: [
      "neural-networks/dense-networks/getDenseNetwork",
      "neural-networks/getTrainedNetwork",
      "neural-networks/dense-networks/getBackpropagation",
    ],
    stepName: "stage",
    lastStep: STEPS.network,
    note: "Two layers of neurons, trained by backpropagation. Each stage is four times through the samples.",
    getLearner: getNetworkLearner,
  },
  prototypes: {
    label: "Learning vector quantization",
    sources: ["neural-networks/vector-quantization/getVectorQuantization"],
    stepName: "epoch",
    lastStep: STEPS.prototypes,
    note: "Four prototypes for each label, the large dots: samples of their own label pull them nearer, others push them away. The nearest one tells the label.",
    getLearner:
      ({ trainingSet, getRandom }) =>
      (epochCount) => {
        const options = { prototypesPerLabel: PROTOTYPES_PER_LABEL, epochCount };
        const prototypes = getVectorQuantization(trainingSet, options, getRandom());
        return {
          getLabel: (sample) => getNearestNeighbourPrediction(prototypes, sample, 1),
          kept: prototypes.samples.map((sample, index) => ({
            sample,
            label: getRequiredItem(prototypes.labels, index),
          })),
        };
      },
  },
};
