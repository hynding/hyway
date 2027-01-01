import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import { getMetropolisSamples } from "@/core/inference/markov-chains/getMetropolisSamples";
import type { MetropolisSamples } from "@/core/inference/markov-chains/MetropolisSamples";
import { parseNumbers } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { getRoundedText, parseNumberOptions } from "./parsing";
import { getResult } from "./world";

/** How close the shares of drawn states have to come to their weights'. */
const NEARNESS = 0.02;
const HALF = 0.5;

const draw = (world: LibraryWorld, start: number): MetropolisSamples<number> => {
  const [weights = []] = world.algorithms.rows;
  const problem = {
    start,
    getLogWeight: (place: number) => Math.log(weights[place] ?? 0),
    getCandidate: (place: number, random: () => number) =>
      random() < HALF ? place - 1 : place + 1,
  };
  const options = parseNumberOptions(world.dataFormats.options);
  return getMetropolisSamples(problem, options, world.machineLearning.random);
};

Given("the row of weights {string}", function (this: LibraryWorld, weights: string) {
  this.algorithms.rows = [parseNumbers(weights)];
});

When("I draw states from place {int}", function (this: LibraryWorld, start: number) {
  const { samples, acceptedShare } = draw(this, start);
  this.algorithms.results.set("states", samples.join(","));
  this.algorithms.results.set("accepted share", getRoundedText(acceptedShare));
});

Then("the drawn states should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(getResult(this.algorithms, "states"), expected);
});

Then("the accepted share should be {float}", function (this: LibraryWorld, expected: number) {
  assert.strictEqual(getResult(this.algorithms, "accepted share"), String(expected));
});

Then(
  "the drawn states should have about the shares {string}",
  function (this: LibraryWorld, shares: string) {
    const states = parseNumbers(getResult(this.algorithms, "states"));
    parseNumbers(shares).forEach((share, place) => {
      const drawn = states.filter((state) => state === place).length / states.length;
      assert.ok(Math.abs(drawn - share) < NEARNESS, `${place}: ${drawn} is not about ${share}`);
    });
  },
);

Then(
  "drawing states from place {int} should fail with {string}",
  function (this: LibraryWorld, start: number, message: string) {
    assert.strictEqual(
      getThrownMessage(() => draw(this, start)),
      message,
    );
  },
);
