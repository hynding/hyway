import type { HywayGame } from "../HywayGame.js";
import { getFeaturesFolder } from "./getFeaturesFolder.js";
import { getWorldName } from "./getWorldName.js";

/** The step file `getHywayStepsCode` writes, named after the game file its steps are in. */
const STEP_FILE = "game";
/**
 * How every game's runner ends: it runs the scenarios tagged for Rust, and the test run fails on a
 * failed or skipped step and on a feature that cannot be read.
 */
const RUN_LINES = [
  ".with_default_cli()",
  ".fail_on_skipped()",
  ".filter_run_and_exit(FEATURES, |feature, rule, scenario| {",
  "let rule_tags = rule.into_iter().flat_map(|r| r.tags.iter());",
  "feature.tags.iter().chain(rule_tags).chain(scenario.tags.iter()).any(|t| t == LANGUAGE_TAG)",
  "})",
  ".await;",
  "}",
];

/**
 * A game's Rust test runner: it takes in the parsing module, the steps and the world, and
 * runs the scenarios of the game's features folder that are tagged for Rust.
 */
export function getRustRunnerCode(game: HywayGame): string {
  const folder = getFeaturesFolder(game);
  const world = getWorldName(game);
  const blocks = [
    [
      `//! Cucumber runner for the \`@rust\` scenarios in \`${folder}\`.`,
      "#![expect(",
      "clippy::needless_pass_by_value,",
      'reason = "cucumber passes each captured value as its own owned step argument"',
      ")]",
    ],
    // The one step file is named here, so the steps folder needs no module file of its own.
    ["mod parsing;", "mod steps {", `mod ${STEP_FILE};`, "}", "mod world;"],
    ["use cucumber::World as _;", `use world::${world};`],
    [
      `const FEATURES: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/../../../${folder}");`,
      'const LANGUAGE_TAG: &str = "rust";',
    ],
    [
      "#[tokio::main]",
      "async fn main() {",
      "// Fails on skipped steps so a shared scenario without a Rust step is an error.",
      `${world}::cucumber()`,
      ...RUN_LINES,
    ],
  ];
  return blocks
    .map((block) => block.join("\n"))
    .join("\n\n")
    .concat("\n");
}
