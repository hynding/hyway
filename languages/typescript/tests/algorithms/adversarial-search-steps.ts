import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import type { AdversarialRules } from "@/core/search/adversarial/AdversarialRules";
import { getAlphaBetaMove } from "@/core/search/adversarial/getAlphaBetaMove";
import { getMinimaxMove } from "@/core/search/adversarial/getMinimaxMove";
import { getMonteCarloMove } from "@/core/search/adversarial/getMonteCarloMove";
import type { RatedMove } from "@/core/search/adversarial/RatedMove";
import { getRequiredItem } from "@/core/data-structures/arrays/getRequiredItem";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { getRoundedText, parseNumberOptions } from "./parsing";
import { getResult, getText } from "./world";

/** What each move leads to, or the score of a game that is over. */
type GameTree = number | GameTree[];

/** A place in a game tree. */
interface Place {
  tree: GameTree;
  movesMade: number;
}

const TREE_RULES: AdversarialRules<Place, number> = {
  getMoves: ({ tree }) => (typeof tree === "number" ? [] : [...tree.keys()]),
  getNextState: ({ tree, movesMade }, move) => {
    if (typeof tree === "number") throw new Error("the game is over");
    return { tree: getRequiredItem(tree, move), movesMade: movesMade + 1 };
  },
  getScore: ({ tree }) => (typeof tree === "number" ? tree : 0),
  isMaximizing: ({ movesMade }) => movesMade % 2 === 0,
};

const getStart = (world: LibraryWorld): Place => ({
  tree: JSON.parse(getText(world.algorithms, "game tree")) as GameTree,
  movesMade: 0,
});

const keepMove = (world: LibraryWorld, { move, score, visitCount }: RatedMove<number>): void => {
  world.algorithms.results = new Map([
    ["move", String(move ?? "none")],
    ["score", getRoundedText(score)],
    ["visit count", String(visitCount)],
  ]);
};

const chooseByMonteCarlo = (world: LibraryWorld): RatedMove<number> => {
  const options = parseNumberOptions(world.dataFormats.options);
  const { random } = world.machineLearning;
  return getMonteCarloMove(getStart(world), { rules: TREE_RULES, options }, random);
};

Given("the game tree {string}", function (this: LibraryWorld, tree: string) {
  this.algorithms.texts.set("game tree", tree);
});

When(
  "I look {int} moves ahead by {string}",
  function (this: LibraryWorld, depth: number, search: string) {
    const getMove = search === "minimax" ? getMinimaxMove : getAlphaBetaMove;
    keepMove(this, getMove(getStart(this), depth, TREE_RULES));
  },
);

When("I choose a move by Monte Carlo search", function (this: LibraryWorld) {
  keepMove(this, chooseByMonteCarlo(this));
});

Then("the chosen move should be {string}", function (this: LibraryWorld, move: string) {
  assert.strictEqual(getResult(this.algorithms, "move"), move);
});

Then(
  "the chosen move should be {string} with a score of {float}",
  function (this: LibraryWorld, move: string, score: number) {
    assert.strictEqual(getResult(this.algorithms, "move"), move);
    assert.strictEqual(getResult(this.algorithms, "score"), String(score));
  },
);

Then(
  "the search should have looked at {int} states",
  function (this: LibraryWorld, visitCount: number) {
    assert.strictEqual(getResult(this.algorithms, "visit count"), String(visitCount));
  },
);

Then(
  "choosing a move by Monte Carlo search should fail with {string}",
  function (this: LibraryWorld, message: string) {
    assert.strictEqual(
      getThrownMessage(() => chooseByMonteCarlo(this)),
      message,
    );
  },
);
