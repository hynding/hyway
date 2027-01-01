import type { RustSource } from "./RustSource.ts";

const LEARNING = "machine_learning";
const NETWORKS = "neural_networks";
const KALMAN_MODEL = "inference/filtering/kalman_model";

/**
 * The library functions that are methods in Rust, where what was learned is a type with its own
 * functions, by their paths in TypeScript. They are in the file of that type.
 */
export const RUST_METHODS: Readonly<Record<string, RustSource>> = {
  "inference/filtering/getCorrectedEstimate": {
    path: KALMAN_MODEL,
    name: "KalmanModel::corrected_estimate",
  },
  "inference/filtering/getPredictedEstimate": {
    path: KALMAN_MODEL,
    name: "KalmanModel::predicted_estimate",
  },
  "machine-learning/boosting/getAdaBoostPrediction": {
    path: `${LEARNING}/boosting/ada_boost`,
    name: "AdaBoost::prediction",
  },
  "machine-learning/boosting/getGradientBoostingPrediction": {
    path: `${LEARNING}/boosting/gradient_boosting`,
    name: "GradientBoosting::prediction",
  },
  "machine-learning/components/getProjectedSample": {
    path: `${LEARNING}/components/principal_components`,
    name: "PrincipalComponents::projected_sample",
  },
  "machine-learning/decision-trees/getDecisionTreePrediction": {
    path: `${LEARNING}/decision_trees/decision_tree`,
    name: "DecisionTree::prediction",
  },
  "machine-learning/isolation-forests/getAnomalyScore": {
    path: `${LEARNING}/isolation_forests/isolation_forest`,
    name: "IsolationForest::anomaly_score",
  },
  "machine-learning/linear-models/getLinearPrediction": {
    path: `${LEARNING}/linear_models/linear_model`,
    name: "LinearModel::prediction",
  },
  "machine-learning/linear-models/getLogisticPrediction": {
    path: `${LEARNING}/linear_models/logistic_regression`,
    name: "LogisticRegression::prediction",
  },
  "machine-learning/naive-bayes/getNaiveBayes": {
    path: `${LEARNING}/naive_bayes/classifier`,
    name: "NaiveBayes",
  },
  "machine-learning/naive-bayes/getNaiveBayesPrediction": {
    path: `${LEARNING}/naive_bayes/classifier`,
    name: "NaiveBayes::prediction",
  },
  "machine-learning/random-forests/getRandomForestPrediction": {
    path: `${LEARNING}/random_forests/random_forest`,
    name: "RandomForest::prediction",
  },
  "machine-learning/support-vector-machines/getSupportVectorPrediction": {
    path: `${LEARNING}/support_vector_machines/support_vector_machine`,
    name: "SupportVectorMachine::prediction",
  },
  "neural-networks/dense-networks/getBackpropagation": {
    path: `${NETWORKS}/dense_networks/dense_network`,
    name: "DenseNetwork::backpropagation",
  },
  "neural-networks/recurrent-networks/getRecurrentBackpropagation": {
    path: `${NETWORKS}/recurrent_networks/recurrent_network`,
    name: "RecurrentNetwork::backpropagation",
  },
  "neural-networks/vector-quantization/getVectorQuantization": {
    path: `${NETWORKS}/vector_quantization/vector_quantizer`,
    name: "VectorQuantizer",
  },
};
