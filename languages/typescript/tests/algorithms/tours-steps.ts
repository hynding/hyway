import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import { getRequiredItem } from "@/core/data-structures/arrays/getRequiredItem";
import { getWeightedIndex } from "@/core/data-structures/arrays/getWeightedIndex";
import { getEuclideanDistance } from "@/core/math/geometry/getEuclideanDistance";
import type { AntColony } from "@/core/optimization/tours/AntColony";
import { getAntColony } from "@/core/optimization/tours/getAntColony";
import { getNearestNeighbourTour } from "@/core/optimization/tours/getNearestNeighbourTour";
import { getOrderCrossover } from "@/core/optimization/tours/getOrderCrossover";
import { getRandomReversal } from "@/core/optimization/tours/getRandomReversal";
import { getTourLength } from "@/core/optimization/tours/getTourLength";
import { parseList, parseNumbers } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { getRoundedText, getRowsText, parseNumberOptions, parseRows } from "./parsing";
import { getResult } from "./world";

const getDistances = ({ algorithms: { rows } }: LibraryWorld): number[][] =>
  rows.map((place) => rows.map((other) => getEuclideanDistance(place, other)));

const sendOut = (world: LibraryWorld): AntColony => {
  const options = parseNumberOptions(world.dataFormats.options);
  return getAntColony(getDistances(world), options, world.machineLearning.random);
};

Given("the places {string}", function (this: LibraryWorld, places: string) {
  this.algorithms.rows = parseRows(places);
});

Then(
  "the tour {string} should be {float} long",
  function (this: LibraryWorld, tour: string, length: number) {
    assert.strictEqual(getTourLength(getDistances(this), parseNumbers(tour)), length);
  },
);

Then(
  "the nearest neighbour tour from {int} should be {string}",
  function (this: LibraryWorld, start: number, tour: string) {
    assert.strictEqual(getNearestNeighbourTour(getDistances(this), start).join(","), tour);
  },
);

Then(
  "finding the nearest neighbour tour from {int} should fail with {string}",
  function (this: LibraryWorld, start: number, message: string) {
    const action = (): unknown => getNearestNeighbourTour(getDistances(this), start);
    assert.strictEqual(getThrownMessage(action), message);
  },
);

Then(
  "a random reversal of {string} should be {string}",
  function (this: LibraryWorld, items: string, expected: string) {
    const reversed = getRandomReversal(parseList(items), this.machineLearning.random);
    assert.strictEqual(reversed.join(","), expected);
  },
);

Then(
  "an order crossover of {string} and {string} should be {string}",
  function (this: LibraryWorld, parent: string, otherParent: string, expected: string) {
    const parents = [parseList(parent), parseList(otherParent)] as const;
    const child = getOrderCrossover(parents, this.machineLearning.random);
    assert.strictEqual(child.join(","), expected);
  },
);

Then(
  "an order crossover of {string} and {string} should fail with {string}",
  function (this: LibraryWorld, parent: string, otherParent: string, message: string) {
    const parents = [parseList(parent), parseList(otherParent)] as const;
    const action = (): unknown => getOrderCrossover(parents, this.machineLearning.random);
    assert.strictEqual(getThrownMessage(action), message);
  },
);

When("I send out an ant colony", function (this: LibraryWorld) {
  const { best, trails } = sendOut(this);
  this.algorithms.results = new Map([
    ["tour", best.state.join(",")],
    ["length", getRoundedText(best.cost)],
    ["trails", getRowsText(trails)],
  ]);
});

Then(
  "the colony's best tour should be {string} with a length of {float}",
  function (this: LibraryWorld, tour: string, length: number) {
    assert.strictEqual(getResult(this.algorithms, "tour"), tour);
    assert.strictEqual(getResult(this.algorithms, "length"), String(length));
  },
);

Then(
  "the colony's best tour should be {float} long",
  function (this: LibraryWorld, length: number) {
    assert.strictEqual(getResult(this.algorithms, "length"), String(length));
  },
);

Then(
  "the colony's trail from {int} to {int} should be {float}",
  function (this: LibraryWorld, from: number, to: number, expected: number) {
    const trails = parseRows(getResult(this.algorithms, "trails"));
    assert.strictEqual(getRequiredItem(getRequiredItem(trails, from), to), expected);
  },
);

Then(
  "sending out an ant colony should fail with {string}",
  function (this: LibraryWorld, message: string) {
    assert.strictEqual(
      getThrownMessage(() => sendOut(this)),
      message,
    );
  },
);

Then(
  "a weighted index of {string} should be {string}",
  function (this: LibraryWorld, weights: string, expected: string) {
    const index = getWeightedIndex(parseNumbers(weights), this.machineLearning.random);
    assert.strictEqual(String(index ?? "none"), expected);
  },
);

Then(
  "a weighted index of {string} should fail with {string}",
  function (this: LibraryWorld, weights: string, message: string) {
    const action = (): unknown =>
      getWeightedIndex(parseNumbers(weights), this.machineLearning.random);
    assert.strictEqual(getThrownMessage(action), message);
  },
);
