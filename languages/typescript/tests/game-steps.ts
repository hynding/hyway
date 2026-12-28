import assert from "assert";
import { Given, When, Then } from "@cucumber/cucumber";
import { getEqualRuns } from "@/core/data-structures/arrays/getEqualRuns";
import { getJoinedPairs } from "@/core/data-structures/arrays/getJoinedPairs";
import { getMergedLine } from "@/core/data-structures/arrays/getMergedLine";
import { getRandomItem } from "@/core/data-structures/arrays/getRandomItem";
import { getRequiredItem } from "@/core/data-structures/arrays/getRequiredItem";
import { getRequiredItems } from "@/core/data-structures/arrays/getRequiredItems";
import { getShuffledArray } from "@/core/data-structures/arrays/getShuffledArray";
import { getSortedItems } from "@/core/data-structures/arrays/getSortedItems";
import { getRandomUnoccupiedIndex } from "@/core/data-structures/arrays/getRandomUnoccupiedIndex";
import { getUnoccupiedIndices } from "@/core/data-structures/arrays/getUnoccupiedIndices";
import { isGridNeighbour } from "@/core/data-structures/grids/isGridNeighbour";
import { getWrappedPoint } from "@/core/data-structures/grids/getWrappedPoint";
import type { Direction } from "@/core/math/geometry/Direction";
import { getDirectionDegrees } from "@/core/math/geometry/getDirectionDegrees";
import { isDirectionQueueable } from "@/core/math/geometry/isDirectionQueueable";
import { isRectOverlapping } from "@/core/math/geometry/isRectOverlapping";
import type { Rect } from "@/core/math/geometry/Rect";
import { getRandomInteger } from "@/core/math/random/getRandomInteger";
import { getRetriedResult } from "@/core/math/random/getRetriedResult";
import { getScriptedRandom } from "@/core/math/random/getScriptedRandom";
import { getSeededRandom } from "@/core/math/random/getSeededRandom";
import { getRampedNumber } from "@/core/math/ramp/getRampedNumber";
import { getThrownMessage } from "./machine-learning/world";
import { parseDirection } from "./parseDirection";
import type { LibraryWorld } from "./world";

const SEQUENCE_LENGTH = 100;

/** Reads a rect written as "x,y,width,height". */
const parseRect = (text: string): Rect => {
  const [x, y, width, height] = getRequiredItems(text.split(",").map(Number), 0, 4);
  return { x, y, width, height };
};

When(
  "I retry at most {int} times an attempt that works on try {int}",
  function (this: LibraryWorld, attempts: number, working: number) {
    let tried = 0;
    const result = getRetriedResult(attempts, () => {
      tried++;
      return tried === working ? tried : null;
    });
    this.text = String(result ?? "none");
  },
);

Then("the retried result should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

Given("the game line {string}", function (this: LibraryWorld, line: string) {
  this.line = line.split(",").map((value) => (value === "" ? null : Number(value)));
});

When("I merge the game line", function (this: LibraryWorld) {
  const merged = getMergedLine<number>(
    this.line,
    (a, b) => a === b,
    (a, b) => a + b,
  );
  this.text = merged.map((entry) => entry.value).join(",");
});

Then("the merged game line should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

When("I join equal neighbours of {string} into pairs", function (this: LibraryWorld, text: string) {
  const items = text === "" ? [] : text.split(",");
  const pairs = getJoinedPairs(items, (first, second) => first === second);
  this.text = pairs.map((pair) => pair.join("+")).join(",");
});

Then("the joined pairs should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

When("I sort {string} by length", function (this: LibraryWorld, text: string) {
  this.text = getSortedItems(text.split(","), (item) => item.length).join(",");
});

Then("the sorted items should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

Then(
  "the points {int},{int} and {int},{int} should be neighbours: {word}",
  function (firstX: number, firstY: number, secondX: number, secondY: number, expected: string) {
    const isFound = isGridNeighbour({ x: firstX, y: firstY }, { x: secondX, y: secondY });
    assert.strictEqual(isFound, expected === "yes");
  },
);

Given("two seeded randoms with seed {int}", function (this: LibraryWorld, seed: number) {
  this.randoms = [getSeededRandom(seed), getSeededRandom(seed)];
});

Then("they should produce the same sequence in [0, 1)", function (this: LibraryWorld) {
  for (let i = 0; i < SEQUENCE_LENGTH; i++) {
    const [a, b] = getRequiredItems(
      this.randoms.map((random) => random()),
      0,
      2,
    );
    assert.strictEqual(a, b);
    assert.ok(a >= 0 && a < 1);
  }
});

When(
  "I draw {int} random integers below {int} from the scripted picks {string}",
  function (this: LibraryWorld, draws: number, count: number, picks: string) {
    const random = getScriptedRandom(picks.split(",").map(Number), count);
    const drawn = Array.from({ length: draws }, () => getRandomInteger(0, count - 1, random));
    this.text = drawn.join(",");
  },
);

Then("the drawn integers should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

Then("a scripted random with no picks should fail with {string}", (message: string) => {
  assert.strictEqual(
    getThrownMessage(() => getScriptedRandom([], 1)),
    message,
  );
});

Given("the current direction is {string}", function (this: LibraryWorld, direction: string) {
  this.direction = parseDirection(direction);
});

When(
  "I queue the directions {string} with a limit of {int}",
  function (this: LibraryWorld, directions: string, limit: number) {
    const queue: Direction[] = [];
    for (const next of directions.split(",").map(parseDirection)) {
      if (isDirectionQueueable(queue, this.direction, next, limit)) {
        queue.push(next);
      }
    }
    this.queue = queue;
  },
);

Then("the direction queue should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.queue.join(","), expected);
});

Then("the direction {string} should be {int} degrees", (direction: string, degrees: number) => {
  assert.strictEqual(getDirectionDegrees(parseDirection(direction)), degrees);
});

Then(
  "the point {int},{int} wrapped in a {int}x{int} grid should be {int},{int}",
  function (
    this: LibraryWorld,
    x: number,
    y: number,
    width: number,
    height: number,
    expectedX: number,
    expectedY: number,
  ) {
    assert.deepStrictEqual(getWrappedPoint({ x, y }, width, height), {
      x: expectedX,
      y: expectedY,
    });
  },
);

Then(
  "ramping {int} to {int} by {int} over {int} steps should give {int}",
  function (
    this: LibraryWorld,
    start: number,
    limit: number,
    step: number,
    count: number,
    expected: number,
  ) {
    assert.strictEqual(getRampedNumber(start, limit, step, count), expected);
  },
);

When(
  "I pick a random item from {string} with a fixed random of {float}",
  function (this: LibraryWorld, items: string, fixed: number) {
    const item = getRandomItem(
      items.split(",").filter((entry) => entry !== ""),
      () => fixed,
    );
    this.text = item ?? "none";
  },
);

Then("the random item should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

When(
  "I shuffle {string} with a fixed random of {float}",
  function (this: LibraryWorld, items: string, fixed: number) {
    this.text = getShuffledArray(items.split(","), () => fixed).join(",");
  },
);

Then("the shuffled array should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

When(
  "I get the required item at {float} of {string}",
  function (this: LibraryWorld, index: number, items: string) {
    this.text = getRequiredItem(items.split(","), index);
  },
);

Then("the required item should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

Then(
  "getting the required item at {float} of {string} should fail with {string}",
  function (this: LibraryWorld, index: number, items: string, message: string) {
    assert.throws(() => getRequiredItem(items.split(","), index), { name: "RangeError", message });
  },
);

Given("the items {string}", function (this: LibraryWorld, items: string) {
  this.items = items.split(",");
});

When(
  "I get {float} required items from {float}",
  function (this: LibraryWorld, count: number, start: number) {
    this.text = getRequiredItems(this.items, start, count).join(",");
  },
);

Then("the required items should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

Then(
  "getting {float} required items from {float} should fail with {string}",
  function (this: LibraryWorld, count: number, start: number, message: string) {
    assert.throws(() => getRequiredItems(this.items, start, count), {
      name: "RangeError",
      message,
    });
  },
);

const parseIndices = (indices: string): number[] =>
  indices
    .split(",")
    .filter((entry) => entry !== "")
    .map(Number);

When(
  "I list the unoccupied indices of {int} slots with {string} occupied",
  function (this: LibraryWorld, count: number, occupied: string) {
    this.text = getUnoccupiedIndices(count, parseIndices(occupied)).join(",");
  },
);

When(
  "I pick a random unoccupied index of {int} slots with {string} occupied and a fixed random of {float}",
  function (this: LibraryWorld, count: number, occupied: string, fixed: number) {
    const index = getRandomUnoccupiedIndex(count, parseIndices(occupied), () => fixed);
    this.text = String(index ?? "none");
  },
);

Then(
  "the random unoccupied index should be {string}",
  function (this: LibraryWorld, expected: string) {
    assert.strictEqual(this.text, expected);
  },
);

Then("the unoccupied indices should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

When(
  "I find the equal runs of at least {int} in {string}",
  function (this: LibraryWorld, minLength: number, items: string) {
    const runs = getEqualRuns(items === "" ? [] : items.split(","), minLength);
    this.text = runs.map(({ start, length }) => `${start}:${length}`).join(",");
  },
);

Then("the equal runs should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(this.text, expected);
});

Then(
  "finding equal runs of at least {int} should fail with {string}",
  function (this: LibraryWorld, minLength: number, message: string) {
    assert.throws(() => getEqualRuns(["a"], minLength), { name: "RangeError", message });
  },
);

Then(
  "the rects {string} and {string} should be {string}",
  function (this: LibraryWorld, a: string, b: string, expected: string) {
    const isOverlapping = isRectOverlapping(parseRect(a), parseRect(b));
    assert.strictEqual(isOverlapping ? "overlapping" : "apart", expected);
  },
);
