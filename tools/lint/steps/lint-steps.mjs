/** Steps that run one hyway lint rule over a TypeScript snippet. */

import assert from "node:assert/strict";
import { Given, Then, When } from "@cucumber/cucumber";
import { Linter } from "eslint";
import tseslint from "typescript-eslint";
import { hywayPlugin } from "../plugin.mjs";
import { parseRuleId } from "./parsing.mjs";

Given("the file {string} contains", function (fileName, code) {
  this.fileName = fileName;
  this.code = code;
});

When("I lint it with {string}", function (ruleName) {
  const ruleId = `hyway/${parseRuleId(ruleName)}`;
  const config = {
    files: ["**/*.ts"],
    languageOptions: { parser: tseslint.parser },
    plugins: { hyway: hywayPlugin },
    rules: { [ruleId]: "error" },
  };
  this.problems = new Linter().verify(this.code, [config], { filename: this.fileName });
});

Then("there should be no problems", function () {
  assert.deepEqual(this.problems, []);
});

Then("there should be {int} problem(s)", function (count) {
  assert.equal(this.problems.length, count, JSON.stringify(this.problems));
});

Then("the problems should name {string}", function (text) {
  const messages = this.problems.map((problem) => problem.message);
  assert.ok(
    messages.some((message) => message.includes(`'${text}'`)),
    `no problem names '${text}': ${JSON.stringify(messages)}`,
  );
});
