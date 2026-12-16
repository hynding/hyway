import assert from "assert";
import { Given, When, Then, world } from "@cucumber/cucumber";
import { getEqualRuns } from "@/core/data-structures/arrays/getEqualRuns";
import { getMergedLine } from "@/core/data-structures/arrays/getMergedLine";
import { getRandomItem } from "@/core/data-structures/arrays/getRandomItem";
import { getUnoccupiedIndices } from "@/core/data-structures/arrays/getUnoccupiedIndices";
import { getWrappedPoint } from "@/core/data-structures/grids/getWrappedPoint";
import type { Direction } from "@/core/math/geometry/Direction";
import { isDirectionQueueable } from "@/core/math/geometry/isDirectionQueueable";
import { isRectOverlapping } from "@/core/math/geometry/isRectOverlapping";
import type { Rect } from "@/core/math/geometry/Rect";
import { getSeededRandom } from "@/core/math/random/getSeededRandom";
import { getRampedNumber } from "@/core/math/ramp/getRampedNumber";

Given("the game line {string}", (line: string) => {
  world.line = line.split(",").map((v) => (v === "" ? null : Number(v)));
});

When("I merge the game line", () => {
  world.merged = getMergedLine<number>(
    world.line,
    (a, b) => a === b,
    (a, b) => a + b,
  ).map((entry) => entry.value);
});

Then("the merged game line should be {string}", (expected: string) => {
  assert.strictEqual(world.merged.join(","), expected);
});

Given("two seeded randoms with seed {int}", (seed: number) => {
  world.randoms = [getSeededRandom(seed), getSeededRandom(seed)];
});

Then("they should produce the same sequence in [0, 1)", () => {
  for (let i = 0; i < 100; i++) {
    const [a, b] = world.randoms.map((random: () => number) => random());
    assert.strictEqual(a, b);
    assert.ok(a >= 0 && a < 1);
  }
});

Given("the current direction is {string}", (direction: string) => {
  world.direction = direction as Direction;
});

When(
  "I queue the directions {string} with a limit of {int}",
  (directions: string, limit: number) => {
    const queue: Direction[] = [];
    for (const next of directions.split(",") as Direction[]) {
      if (isDirectionQueueable(queue, world.direction, next, limit)) {
        queue.push(next);
      }
    }
    world.queue = queue;
  },
);

Then("the direction queue should be {string}", (expected: string) => {
  assert.strictEqual(world.queue.join(","), expected);
});

Then(
  "the point {int},{int} wrapped in a {int}x{int} grid should be {int},{int}",
  (x: number, y: number, w: number, h: number, ex: number, ey: number) => {
    assert.deepStrictEqual(getWrappedPoint({ x, y }, w, h), { x: ex, y: ey });
  },
);

Then(
  "ramping {int} to {int} by {int} over {int} steps should give {int}",
  (start: number, limit: number, step: number, count: number, expected: number) => {
    assert.strictEqual(getRampedNumber(start, limit, step, count), expected);
  },
);

When(
  "I pick a random item from {string} with a fixed random of {float}",
  (items: string, fixed: number) => {
    const item = getRandomItem(items.split(",").filter(Boolean), () => fixed);
    world.text = item ?? "none";
  },
);

Then("the random item should be {string}", (expected: string) => {
  assert.strictEqual(world.text, expected);
});

When(
  "I list the unoccupied indices of {int} slots with {string} occupied",
  (count: number, occupied: string) => {
    world.text = getUnoccupiedIndices(count, occupied.split(",").filter(Boolean).map(Number)).join(
      ",",
    );
  },
);

Then("the unoccupied indices should be {string}", (expected: string) => {
  assert.strictEqual(world.text, expected);
});

When("I find the equal runs of at least {int} in {string}", (minLength: number, items: string) => {
  const runs = getEqualRuns(items === "" ? [] : items.split(","), minLength);
  world.text = runs.map(({ start, length }) => `${start}:${length}`).join(",");
});

Then("the equal runs should be {string}", (expected: string) => {
  assert.strictEqual(world.text, expected);
});

Then(
  "finding equal runs of at least {int} should fail with {string}",
  (minLength: number, message: string) => {
    assert.throws(() => getEqualRuns(["a"], minLength), { name: "RangeError", message });
  },
);

/** Reads a rect written as "x,y,width,height". */
const parseRect = (text: string): Rect => {
  const [x, y, width, height] = text.split(",").map(Number);
  return { x, y, width, height };
};

Then(
  "the rects {string} and {string} should be {string}",
  (a: string, b: string, expected: string) => {
    const overlapping = isRectOverlapping(parseRect(a), parseRect(b));
    assert.strictEqual(overlapping ? "overlapping" : "apart", expected);
  },
);
