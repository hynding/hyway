import { assertBetween } from "../../assertions/assertBetween.js";
import { assertPositive } from "../../assertions/assertPositive.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import type { DescentProblem } from "./DescentProblem.js";
import type { DescentResult } from "./DescentResult.js";
import type { GradientDescentOptions } from "./GradientDescentOptions.js";
import { getNextMotion } from "./getNextMotion.js";
import type { Motion } from "./Motion.js";

const DEFAULT_OPTIONS: Required<GradientDescentOptions> = {
  learningRate: 0.1,
  momentum: 0,
  maxSteps: 1000,
  tolerance: 1e-6,
};

/**
 * Gradient descent: steps down the slope until the ground is level or the steps run out. It ends in
 * the valley it starts in, which need not be the lowest.
 */
export const getGradientDescent = (
  { start, getGradient }: DescentProblem,
  options: GradientDescentOptions = {},
): DescentResult => {
  const settings = { ...DEFAULT_OPTIONS, ...options };
  const { maxSteps, tolerance } = settings;
  assertPositive(settings.learningRate, "learning rate");
  assertBetween(settings.momentum, [0, 1], "momentum");
  assertWholeNumber(maxSteps, 0, "max steps");
  let motion: Motion = { point: start, velocity: start.map(() => 0) };
  for (let stepCount = 0; stepCount < maxSteps; stepCount++) {
    const gradient = getGradient(motion.point);
    if (Math.hypot(...gradient) <= tolerance) {
      return { point: motion.point, stepCount, isSettled: true };
    }
    motion = getNextMotion(motion, gradient, settings);
  }
  return { point: motion.point, stepCount: maxSteps, isSettled: false };
};
