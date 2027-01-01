/** The neurons that weights are for, and the most a weight may be, above 0 or below. */
interface WeightsPlan {
  readonly neuronCount: number;
  readonly inputCount: number;
  readonly bound: number;
}

/** For each neuron, a bias of 0 and a random weight for each input. */
export const getRandomWeights = (
  { neuronCount, inputCount, bound }: WeightsPlan,
  random: () => number,
): number[] =>
  Array.from({ length: neuronCount * (inputCount + 1) }, (_, index) =>
    index % (inputCount + 1) === 0 ? 0 : bound * (2 * random() - 1),
  );
