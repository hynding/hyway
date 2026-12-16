import assert from "assert";
import { Given, Then, When, world } from "@cucumber/cucumber";
import type { Animation } from "@/core/animation/Animation";
import { getAnimationFrame } from "@/core/animation/getAnimationFrame";
import { getFixedSteps } from "@/core/animation/getFixedSteps";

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
  (frames: string, ticksPerFrame: number, mode: string) => {
    const animation: Animation = {
      frames: frames === "" ? [] : frames.split(",").map(Number),
      ticksPerFrame,
      loop: parseLoopMode(mode),
    };
    world.animation = animation;
  },
);

Then("the animation frame at tick {int} should be {int}", (ticks: number, frame: number) => {
  assert.strictEqual(getAnimationFrame(world.animation, ticks), frame);
});

Then("the animation frame should fail with {string}", (message: string) => {
  assert.throws(() => getAnimationFrame(world.animation, 0), { name: "RangeError", message });
});

When(
  "I take fixed steps of {int} ms with {int} ms carried, {int} ms elapsed and at most {int} steps",
  (stepMs: number, carriedMs: number, elapsedMs: number, maxSteps: number) => {
    world.fixedSteps = getFixedSteps({ carriedMs, elapsedMs, stepMs, maxSteps });
  },
);

Then(
  "there should be {int} fixed steps with {int} ms carried",
  (steps: number, carriedMs: number) => {
    assert.deepStrictEqual(world.fixedSteps, { steps, carriedMs });
  },
);
