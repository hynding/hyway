import assert from "assert";
import { Then, When } from "@cucumber/cucumber";
import { getDividedSolution } from "@/core/problem-solving/getDividedSolution";
import { getGreedySelection } from "@/core/problem-solving/getGreedySelection";
import { getMemoizedSolution } from "@/core/problem-solving/getMemoizedSolution";
import { parseList, parseNumbers } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { getResult } from "./world";

const getMerged = (first: readonly number[], second: readonly number[]): number[] => {
  const merged: number[] = [];
  let place = 0;
  for (const number of second) {
    while ((first[place] ?? Infinity) <= number) merged.push(...first.slice(place, ++place));
    merged.push(number);
  }
  return [...merged, ...first.slice(place)];
};

const getSortedByHalves = (numbers: readonly number[]): readonly number[] =>
  getDividedSolution<readonly number[], readonly number[]>(numbers, {
    getParts: (part) => {
      const middle = Math.ceil(part.length / 2);
      return part.length < 2 ? [] : [part.slice(0, middle), part.slice(middle)];
    },
    getSolution: (part, [first, second]) => (first && second ? getMerged(first, second) : part),
  });

const getFewestCoins = (coins: readonly number[], amount: number): number =>
  getMemoizedSolution<number, number>(
    amount,
    {
      getParts: (rest) => coins.filter((coin) => coin <= rest).map((coin) => rest - coin),
      getSolution: (rest, counts) => (rest === 0 ? 0 : 1 + Math.min(...counts)),
    },
    (rest) => rest,
  );

Then("{string} sorted by halves should be {string}", function (numbers: string, expected: string) {
  assert.strictEqual(getSortedByHalves(parseNumbers(numbers)).join(), expected);
});

Then(
  "the fewest of the coins {string} for {int} should be {string}",
  function (coins: string, amount: number, expected: string) {
    const count = getFewestCoins(parseNumbers(coins), amount);
    assert.strictEqual(count === Infinity ? "none" : String(count), expected);
  },
);

When(
  "I work out the Fibonacci number {int} by its parts",
  function (this: LibraryWorld, place: number) {
    let solvedCount = 0;
    const getSolution = (part: number, solutions: readonly number[]): number => {
      solvedCount += 1;
      return part < 2 ? part : solutions.reduce((sum, solution) => sum + solution, 0);
    };
    const getParts = (part: number): number[] => (part < 2 ? [] : [part - 1, part - 2]);
    const solution = getMemoizedSolution(place, { getParts, getSolution }, (part) => part);
    this.algorithms.results.set("solution", String(solution));
    this.algorithms.results.set("solved count", String(solvedCount));
  },
);

Then("the solution should be {int}", function (this: LibraryWorld, expected: number) {
  assert.strictEqual(getResult(this.algorithms, "solution"), String(expected));
});

Then("{int} problems should have been solved", function (this: LibraryWorld, expected: number) {
  assert.strictEqual(getResult(this.algorithms, "solved count"), String(expected));
});

Then(
  "a problem that is a part of its own part should fail with {string}",
  function (message: string) {
    const rules = { getParts: (part: number) => [1 - part], getSolution: () => 0 };
    const action = (): number => getMemoizedSolution(0, rules, (part) => part);
    assert.strictEqual(getThrownMessage(action), message);
  },
);

Then(
  "the talks that fit of {string} should be {string}",
  function (talks: string, expected: string) {
    const items = parseList(talks).map((text) => text.split("-").map(Number));
    const selection = getGreedySelection(items, {
      getCost: ([, end = 0]) => end,
      canAdd: (selected, [start = 0]) => start >= (selected.at(-1)?.[1] ?? 0),
    });
    assert.strictEqual(selection.map((talk) => talk.join("-")).join(), expected);
  },
);

Then(
  "the coins {string} taken greedily for {int} should be {string}",
  function (coins: string, amount: number, expected: string) {
    // As many of each coin as could fit at all.
    const items = parseNumbers(coins).flatMap((coin) =>
      Array<number>(Math.floor(amount / coin)).fill(coin),
    );
    const selection = getGreedySelection(items, {
      getCost: (coin) => -coin,
      canAdd: (selected, coin) => selected.reduce((sum, other) => sum + other, coin) <= amount,
    });
    assert.strictEqual(selection.join(), expected);
  },
);
