/** Scenario state for the lint rule steps: the file under test and the problems found in it. */

import { setWorldConstructor, World } from "@cucumber/cucumber";

export class LintWorld extends World {
  fileName = "";
  code = "";
  /** @type {import("eslint").Linter.LintMessage[]} */
  problems = [];
}

setWorldConstructor(LintWorld);
