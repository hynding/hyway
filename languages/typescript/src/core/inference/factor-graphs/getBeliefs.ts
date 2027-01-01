import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import { getRequiredItem } from "../../data-structures/arrays/getRequiredItem.js";
import type { BeliefOptions } from "./BeliefOptions.js";
import type { Beliefs } from "./Beliefs.js";
import type { Factor } from "./Factor.js";
import type { FactorGraph } from "./FactorGraph.js";
import { getFactorMessages } from "./getFactorMessages.js";
import { getPossibleShares } from "./getPossibleShares.js";

/** What one factor says about one of its variables: a chance per state. */
type Message = readonly number[];
/** The place of a factor in the graph, and of a variable in the factor. */
interface Link {
  readonly factor: number;
  readonly place: number;
}

const DEFAULT_OPTIONS: Required<BeliefOptions> = { maxRounds: 100, tolerance: 1e-6 };

const assertFactor = ({ variables, weights }: Factor, stateCounts: readonly number[]): void => {
  const combinationCount = variables.reduce(
    (count, variable) => count * (stateCounts[variable] ?? NaN),
    1,
  );
  if (weights.length !== combinationCount) {
    throw new RangeError("a factor must have a weight for each combination of states");
  }
};

/** What messages say together: the product of their chances of each state. */
const getJointMessage = (messages: readonly Message[], stateCount: number): number[] =>
  Array.from({ length: stateCount }, (_, state) =>
    messages.reduce((chance, message) => chance * getRequiredItem(message, state), 1),
  );

/** The places of every variable in the factors. */
const getLinks = ({ stateCounts, factors }: FactorGraph): Link[][] =>
  stateCounts.map((_, variable) =>
    factors.flatMap(({ variables }, factor) =>
      variables.flatMap((other, place): Link[] => (other === variable ? [{ factor, place }] : [])),
    ),
  );

/** The largest change of a chance from one round to the next. */
const getChange = (messages: readonly Message[][], next: readonly Message[][]): number => {
  const before = messages.flat(2);
  return next
    .flat(2)
    .reduce(
      (most, chance, index) => Math.max(most, Math.abs(chance - getRequiredItem(before, index))),
      0,
    );
};

/**
 * Belief propagation: how likely each state of each variable is, from factors that say which states
 * go together, by passing on what each factor makes of the others. Exact when the factors form no
 * loop, and mostly close when they do.
 */
export const getBeliefs = (graph: FactorGraph, options: BeliefOptions = {}): Beliefs => {
  const { maxRounds, tolerance } = { ...DEFAULT_OPTIONS, ...options };
  assertWholeNumber(maxRounds, 0, "max rounds");
  const { stateCounts, factors } = graph;
  for (const factor of factors) assertFactor(factor, stateCounts);
  const links = getLinks(graph);
  let messages: Message[][] = factors.map(({ variables }) =>
    variables.map((variable) => getJointMessage([], getRequiredItem(stateCounts, variable))),
  );
  /** What is said about a variable, all but what came by one link. */
  const getSaid = (variable: number, except?: Link): number[] => {
    const heard = getRequiredItem(links, variable).filter(
      ({ factor, place }) => factor !== except?.factor || place !== except.place,
    );
    const said = heard.map(({ factor, place }) =>
      getRequiredItem(getRequiredItem(messages, factor), place),
    );
    return getJointMessage(said, getRequiredItem(stateCounts, variable));
  };

  let change = Infinity;
  for (let round = 0; round < maxRounds && change > tolerance; round++) {
    const next = factors.map((factor, index) => {
      const getIncoming = (variable: number, place: number): number[] =>
        getSaid(variable, { factor: index, place });
      return getFactorMessages(factor, factor.variables.map(getIncoming));
    });
    change = getChange(messages, next);
    messages = next;
  }
  const probabilities = stateCounts.map((_, variable) => getPossibleShares(getSaid(variable)));
  return { probabilities, isSettled: change <= tolerance };
};
