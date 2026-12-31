import assert from "assert";
import { Then } from "@cucumber/cucumber";
import { getBouncedVector } from "@/core/math/geometry/getBouncedVector";
import { getLimitedVector } from "@/core/math/geometry/getLimitedVector";
import { getRandomVector } from "@/core/math/geometry/getRandomVector";
import { getScaledVector } from "@/core/math/geometry/getScaledVector";
import { getVectorDifference } from "@/core/math/geometry/getVectorDifference";
import { getVectorLength } from "@/core/math/geometry/getVectorLength";
import { getVectorSum } from "@/core/math/geometry/getVectorSum";
import type { Vector } from "@/core/math/geometry/Vector";
import { getThrownMessage } from "./machine-learning/world";
import type { LibraryWorld } from "./world";

const TOLERANCE = 1e-9;

/** Reads a vector written as "x,y". */
const parseVector = (text: string): Vector => {
  const [x = 0, y = 0] = text.split(",").map(Number);
  return { x, y };
};

const assertAbout = (actual: number, expected: number): void => {
  assert.ok(Math.abs(actual - expected) < TOLERANCE, `${actual} is not about ${expected}`);
};

const assertVectorAbout = (actual: Vector, expected: string): void => {
  const { x, y } = parseVector(expected);
  assertAbout(actual.x, x);
  assertAbout(actual.y, y);
};

Then(
  "the sum of the vectors {string} and {string} should be about {string}",
  (vector: string, otherVector: string, expected: string) => {
    assertVectorAbout(getVectorSum(parseVector(vector), parseVector(otherVector)), expected);
  },
);

Then(
  "the difference of the vectors {string} and {string} should be about {string}",
  (vector: string, otherVector: string, expected: string) => {
    assertVectorAbout(getVectorDifference(parseVector(vector), parseVector(otherVector)), expected);
  },
);

Then(
  "the vector {string} scaled by {float} should be about {string}",
  (vector: string, scale: number, expected: string) => {
    assertVectorAbout(getScaledVector(parseVector(vector), scale), expected);
  },
);

Then(
  "the length of the vector {string} should be about {float}",
  (vector: string, expected: number) => {
    assertAbout(getVectorLength(parseVector(vector)), expected);
  },
);

Then(
  "the vector {string} limited to {float} should be about {string}",
  (vector: string, maxLength: number, expected: string) => {
    assertVectorAbout(getLimitedVector(parseVector(vector), maxLength), expected);
  },
);

Then(
  "limiting the vector {string} to {float} should fail with {string}",
  (vector: string, maxLength: number, message: string) => {
    const action = (): unknown => getLimitedVector(parseVector(vector), maxLength);
    assert.strictEqual(getThrownMessage(action), message);
  },
);

Then(
  "the velocity {string} bounced off a surface facing {string} should be about {string}",
  (velocity: string, normal: string, expected: string) => {
    assertVectorAbout(getBouncedVector(parseVector(velocity), parseVector(normal)), expected);
  },
);

Then(
  "a random vector at most {float} long should be about {string}",
  function (this: LibraryWorld, maxLength: number, expected: string) {
    assertVectorAbout(getRandomVector(maxLength, this.machineLearning.random), expected);
  },
);
