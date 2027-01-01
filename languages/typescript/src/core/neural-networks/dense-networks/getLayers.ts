import type { Layer } from "./Layer.js";

/** The layers that have weights: all but the inputs. */
export const getLayers = (layerSizes: readonly number[]): Layer[] => {
  let start = 0;
  let [inputCount = 0] = layerSizes;
  return layerSizes.slice(1).map((neuronCount) => {
    const layer = { inputCount, neuronCount, start };
    start += neuronCount * (inputCount + 1);
    inputCount = neuronCount;
    return layer;
  });
};
