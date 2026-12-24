import type { HywayGame } from "../HywayGame.js";
import { getFeaturesFolder } from "./getFeaturesFolder.js";

/**
 * A game's TypeScript test runner, which is cucumber-js's settings: the scenarios of the
 * game's features folder that are tagged for TypeScript, bound by every file of its tests.
 */
export function getTypeScriptRunnerCode(game: HywayGame): string {
  return [
    "default:",
    '  tags: "@typescript"',
    "  paths:",
    `    - "../../../${getFeaturesFolder(game)}/**/*.feature"`,
    "  import:",
    '    - "tests/**/*.ts"',
    "",
  ].join("\n");
}
