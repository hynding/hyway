import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { DenseNetwork } from "./DenseNetwork.js";
import { getLayerOutputs } from "./getLayerOutputs.js";

/** What the last layer of a network tells of a sample. */
export const getNetworkOutput = (
  network: DenseNetwork,
  sample: readonly number[],
): readonly number[] => {
  const outputs = getLayerOutputs(network, sample);
  return getRequiredItem(outputs, outputs.length - 1);
};
