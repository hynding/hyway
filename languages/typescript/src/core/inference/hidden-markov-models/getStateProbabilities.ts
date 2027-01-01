import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import { getDotProduct } from "../../math/linear-algebra/getDotProduct.js";
import { getTransposedMatrix } from "../../math/linear-algebra/getTransposedMatrix.js";
import type { Matrix } from "../../math/linear-algebra/Matrix.js";
import { getSymbolChances } from "./getSymbolChances.js";
import type { HiddenMarkovModel } from "./HiddenMarkovModel.js";
import type { StateProbabilities } from "./StateProbabilities.js";

/** How likely each state is by what was seen so far, and how likely each thing seen was. */
interface ForwardPass {
  readonly rows: Matrix;
  /** The chance of each observation after those before it. */
  readonly scales: readonly number[];
}

/** From the first observation on. Null when one of them cannot be. */
const getForwardPass = (model: HiddenMarkovModel, symbolChances: Matrix): ForwardPass | null => {
  const arrivals = getTransposedMatrix(model.transitions);
  const rows: number[][] = [];
  const scales: number[] = [];
  let expected = model.start;
  for (const chances of symbolChances) {
    const joint = chances.map((chance, state) => chance * getRequiredItem(expected, state));
    const scale = joint.reduce((sum, value) => sum + value, 0);
    if (scale === 0) return null;
    const row = joint.map((value) => value / scale);
    rows.push(row);
    scales.push(scale);
    expected = arrivals.map((ways) => getDotProduct(ways, row));
  }
  return { rows, scales };
};

/**
 * How likely each state is at each time, by all that was seen before and after it (the
 * forward–backward algorithm). Null when the model cannot show the observations.
 */
export const getStateProbabilities = (
  model: HiddenMarkovModel,
  observations: readonly number[],
): StateProbabilities | null => {
  const symbolChances = getSymbolChances(model, observations);
  const forward = getForwardPass(model, symbolChances);
  if (forward === null) return null;
  const transitionCounts = model.transitions.map((row) => row.map(() => 0));
  // How much likelier what comes after makes each state; nothing comes after the last.
  let backward = model.start.map(() => 1);
  const probabilities: number[][] = [];
  for (const [time, row] of [...forward.rows.entries()].reverse()) {
    const after = backward;
    probabilities.push(row.map((value, state) => value * getRequiredItem(after, state)));
    if (time === 0) break;
    const scale = getRequiredItem(forward.scales, time);
    const shown = getRequiredItem(symbolChances, time).map(
      (chance, state) => (chance * getRequiredItem(after, state)) / scale,
    );
    const earlier = getRequiredItem(forward.rows, time - 1);
    backward = model.transitions.map((ways, from) => {
      const counts = getRequiredItem(transitionCounts, from);
      ways.forEach((chance, to) => {
        const flow = getRequiredItem(earlier, from) * chance * getRequiredItem(shown, to);
        counts[to] = getRequiredItem(counts, to) + flow;
      });
      return getDotProduct(ways, shown);
    });
  }
  return {
    probabilities: probabilities.reverse(),
    transitionCounts,
    logLikelihood: forward.scales.reduce((sum, scale) => sum + Math.log(scale), 0),
  };
};
