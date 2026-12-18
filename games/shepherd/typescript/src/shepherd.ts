import {
  getAnomalyScore,
  getIsolationForest,
  getRandomForest,
  getRandomForestPrediction,
} from "hyway/core";
import { ISOLATION_TREE_COUNT, SHEPHERD_TREE_COUNT, STRAY_SCORE } from "./constants.ts";
import type { Critter, Features, Kind, Rng, ShepherdGuess } from "./types.ts";

/**
 * What the shepherd says the critter is. An isolation forest grown on the penned critters and this
 * one scores how unusual it looks; at STRAY_SCORE or above it is a stray. (Growing on the critter
 * too lets splits fall between it and the herds, which is what isolates a stray quickly.) Otherwise a random forest grown on
 * the penned critters and their pens picks the pen.
 */
export function shepherdGuess(
  pens: readonly Critter[],
  features: Features,
  random: Rng,
): ShepherdGuess {
  const samples = pens.map((critter) => critter.features);
  const isolationForest = getIsolationForest(
    [...samples, features],
    { treeCount: ISOLATION_TREE_COUNT },
    random,
  );
  const anomalyScore = getAnomalyScore(isolationForest, features);
  if (anomalyScore >= STRAY_SCORE) {
    return { choice: "stray", anomalyScore };
  }
  const labels: Kind[] = pens.map((critter) => critter.kind);
  const forest = getRandomForest({ samples, labels }, { treeCount: SHEPHERD_TREE_COUNT }, random);
  return { choice: getRandomForestPrediction(forest, features), anomalyScore };
}
