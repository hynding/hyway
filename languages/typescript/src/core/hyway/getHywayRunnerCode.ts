import type { HywayLanguage } from "./HywayLanguage.js";
import type { HywaySources } from "./HywaySources.js";
import { getGame } from "./writing/getGame.js";
import { getRustRunnerCode } from "./writing/steps/getRustRunnerCode.js";
import { getTypeScriptRunnerCode } from "./writing/steps/getTypeScriptRunnerCode.js";

/**
 * A game's test runner in `language`: what runs the scenarios of the game's features
 * folder (`features/games/<title>`) that are tagged for the language, against the step
 * definitions `getHywayStepsCode` writes. Rust's is the `main.rs` of its cucumber test,
 * which fails on a skipped step; TypeScript's is cucumber-js's `cucumber.yaml`, laid out.
 * Rust's code is not laid out: rustfmt does that.
 */
export function getHywayRunnerCode(sources: HywaySources, language: HywayLanguage): string {
  const game = getGame(sources, language);
  return language === "rust" ? getRustRunnerCode(game) : getTypeScriptRunnerCode(game);
}
