import assert from "assert";
import { Given, Then, When } from "@cucumber/cucumber";
import { getAnimationFrame } from "@/core/animation/getAnimationFrame";
import { getFixedSteps } from "@/core/animation/getFixedSteps";
import { getPresent, type LibraryWorld } from "./world";

const LOOP_MODES: Partial<Record<string, boolean>> = { looping: true, once: false };

/** Reads a canonical loop mode word ("looping", "once"). */
const parseLoopMode = (mode: string): boolean => {
  const isLooping = LOOP_MODES[mode];
  if (isLooping === undefined) {
    throw new TypeError(`Unknown loop mode "${mode}"`);
  }
  return isLooping;
};

Given(
  "the animation frames {string} at {int} ticks per frame, {word}",
  function (this: LibraryWorld, frames: string, ticksPerFrame: number, mode: string) {
    this.animation = {
      frames: frames === "" ? [] : frames.split(",").map(Number),
      ticksPerFrame,
      loop: parseLoopMode(mode),
    };
  },
);

Then(
  "the animation frame at tick {int} should be {int}",
  function (this: LibraryWorld, ticks: number, frame: number) {
    assert.strictEqual(
      getAnimationFrame(getPresent(this.animation, "the animation"), ticks),
      frame,
    );
  },
);

Then(
  "the animation frame should fail with {string}",
  function (this: LibraryWorld, message: string) {
    const animation = getPresent(this.animation, "the animation");
    assert.throws(() => getAnimationFrame(animation, 0), { name: "RangeError", message });
  },
);

When(
  "I take fixed steps of {int} ms with {int} ms carried, {int} ms elapsed and at most {int} steps",
  function (
    this: LibraryWorld,
    stepMs: number,
    carriedMs: number,
    elapsedMs: number,
    maxSteps: number,
  ) {
    this.fixedSteps = getFixedSteps({ carriedMs, elapsedMs, stepMs, maxSteps });
  },
);

Then(
  "there should be {int} fixed steps with {int} ms carried",
  function (this: LibraryWorld, steps: number, carriedMs: number) {
    assert.deepStrictEqual(this.fixedSteps, { steps, carriedMs });
  },
);
