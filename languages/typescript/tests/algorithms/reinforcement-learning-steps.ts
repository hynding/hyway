import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import type { DecisionProcess } from "@/core/machine-learning/reinforcement-learning/DecisionProcess";
import { getActorCritic } from "@/core/machine-learning/reinforcement-learning/getActorCritic";
import { getBestActions } from "@/core/machine-learning/reinforcement-learning/getBestActions";
import { getPolicyGradient } from "@/core/machine-learning/reinforcement-learning/getPolicyGradient";
import { getQLearning } from "@/core/machine-learning/reinforcement-learning/getQLearning";
import { getValueIteration } from "@/core/machine-learning/reinforcement-learning/getValueIteration";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { getNumbersText, getRowsText, parseNumberOptions } from "./parsing";
import { type AlgorithmsState, getResult } from "./world";

/** The row of places: a step back or on, which fails to move by the chance that is left. */
const getRowProcess = ({ row: { placeCount, stepChance, slipChance } }: AlgorithmsState) => ({
  stateCount: placeCount - 1,
  actionCount: 2,
  start: 0,
  getOutcomes: (state: number, action: number) => {
    const next = action === 0 ? Math.max(0, state - 1) : state + 1;
    const isDone = next === placeCount - 1;
    return [
      { probability: stepChance, state: next, reward: isDone ? 1 : 0, isDone },
      { probability: slipChance, state, reward: 0, isDone: false },
    ];
  },
});

type Options = Readonly<Record<string, number>>;
type Method = (process: DecisionProcess, options: Options, random: () => number) => Learnt;

interface Learnt {
  readonly name: "action values" | "preferences";
  readonly rows: readonly (readonly number[])[];
  readonly values?: readonly number[];
}

const METHODS: Readonly<Record<string, Method>> = {
  "value iteration": (process, options) => ({
    name: "action values",
    rows: getValueIteration(process, options),
  }),
  "q learning": (process, options, random) => ({
    name: "action values",
    rows: getQLearning(process, options, random),
  }),
  "policy gradient": (process, options, random) => ({
    name: "preferences",
    rows: getPolicyGradient(process, options, random),
  }),
  "actor critic": (process, options, random) => {
    const { preferences, values } = getActorCritic(process, options, random);
    return { name: "preferences", rows: preferences, values };
  },
};

const learnToAct = (world: LibraryWorld, method: string): void => {
  const learnBy = METHODS[method];
  if (learnBy === undefined) throw new Error(`unknown method "${method}"`);
  const options = parseNumberOptions(world.dataFormats.options);
  const process = getRowProcess(world.algorithms);
  const { name, rows, values = [] } = learnBy(process, options, world.machineLearning.random);
  world.algorithms.results = new Map([
    [name, getRowsText(rows, ";")],
    ["best actions", getNumbersText(getBestActions(rows))],
    ["state values", getNumbersText(values)],
  ]);
};

Given("a row of {int} places", function (this: LibraryWorld, placeCount: number) {
  this.algorithms.row = { placeCount, stepChance: 1, slipChance: 0 };
});

Given(
  "a row of {int} places where {float} of the steps slip",
  function (this: LibraryWorld, placeCount: number, slipChance: number) {
    this.algorithms.row = { placeCount, stepChance: 1 - slipChance, slipChance };
  },
);

Given(
  "a row of {int} places where no step is possible",
  function (this: LibraryWorld, placeCount: number) {
    this.algorithms.row = { placeCount, stepChance: 0, slipChance: 0 };
  },
);

When("I learn to act by {string}", function (this: LibraryWorld, method: string) {
  learnToAct(this, method);
});

Then(
  /^the (action values|preferences|best actions|state values) should be "([^"]*)"$/,
  function (this: LibraryWorld, name: string, expected: string) {
    assert.strictEqual(getResult(this.algorithms, name), expected);
  },
);

Then(
  "learning to act by {string} should fail with {string}",
  function (this: LibraryWorld, method: string, message: string) {
    const action = (): void => {
      learnToAct(this, method);
    };
    assert.strictEqual(getThrownMessage(action), message);
  },
);
