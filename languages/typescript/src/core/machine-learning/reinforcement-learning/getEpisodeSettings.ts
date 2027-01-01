import { assertBetween } from "../../assertions/assertBetween.js";
import { assertPositive } from "../../assertions/assertPositive.js";
import { assertWholeNumber } from "../../assertions/assertWholeNumber.js";
import type { EpisodeOptions } from "./EpisodeOptions.js";

const DEFAULT_OPTIONS: Required<EpisodeOptions> = {
  episodeCount: 500,
  maxSteps: 100,
  discount: 0.9,
  learningRate: 0.1,
};

/** The options with their defaults filled in; throws a RangeError naming the first unusable one. */
export const getEpisodeSettings = (options: EpisodeOptions): Required<EpisodeOptions> => {
  const settings = { ...DEFAULT_OPTIONS, ...options };
  assertWholeNumber(settings.episodeCount, 0, "episode count");
  assertWholeNumber(settings.maxSteps, 0, "max steps");
  assertBetween(settings.discount, [0, 1], "discount");
  assertPositive(settings.learningRate, "learning rate");
  return settings;
};
