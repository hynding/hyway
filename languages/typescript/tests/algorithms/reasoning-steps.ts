import assert from "assert";
import { type DataTable, Given, Then, When } from "@cucumber/cucumber";
import { getBackwardChaining } from "@/core/reasoning/chaining/getBackwardChaining";
import { getForwardChaining } from "@/core/reasoning/chaining/getForwardChaining";
import type { Proof } from "@/core/reasoning/chaining/Proof";
import { getRefutation } from "@/core/reasoning/clauses/getRefutation";
import { getSatisfiability } from "@/core/reasoning/clauses/getSatisfiability";
import { getParallelPlan } from "@/core/reasoning/planning/getParallelPlan";
import { parseList } from "../machine-learning/parsing";
import { getThrownMessage } from "../machine-learning/world";
import type { LibraryWorld } from "../world";
import { parseRows } from "./parsing";
import { getResult } from "./world";

const getProofText = ({ fact, rule, reasons }: Proof<string>): string =>
  rule === null ? fact : `${fact} (${rule}: ${reasons.map(getProofText).join(", ")})`;

const getRefutationText = (clauses: readonly (readonly number[])[]): string => {
  const steps = getRefutation(clauses)?.map(
    ({ clause, parents }) => `[${clause.join()}] from ${parents.join(" and ")}`,
  );
  return steps?.join(", ") ?? "none";
};

const findOut = ({ algorithms }: LibraryWorld, clauses: readonly (readonly number[])[]): void => {
  const { assignment, steps } = getSatisfiability(clauses);
  algorithms.results.set("assignment", assignment?.join(",") ?? "none");
  algorithms.results.set(
    "steps",
    steps.map(({ literal, reason }) => `${reason} ${literal}`).join(", "),
  );
};

Given("the facts {string}", function (this: LibraryWorld, facts: string) {
  this.algorithms.facts = parseList(facts);
});

Given("the rules", function (this: LibraryWorld, table: DataTable) {
  this.algorithms.rules = table.rows().map(([conditions = "", conclusion = ""]) => ({
    conditions: parseList(conditions),
    conclusion,
  }));
});

Then("forward chaining should give {string}", function (this: LibraryWorld, expected: string) {
  const { facts, rules } = this.algorithms;
  const inferences = getForwardChaining({ facts, rules });
  assert.strictEqual(inferences.map(({ fact, rule }) => `${fact} by ${rule}`).join(", "), expected);
});

Then(
  "the proof of {string} should be {string}",
  function (this: LibraryWorld, goal: string, expected: string) {
    const { facts, rules } = this.algorithms;
    const proof = getBackwardChaining(goal, { facts, rules });
    assert.strictEqual(proof === null ? "none" : getProofText(proof), expected);
  },
);

When("I find out whether {string} can hold", function (this: LibraryWorld, clauses: string) {
  findOut(this, parseRows(clauses, ";"));
});

Given("a clause without statements", function (this: LibraryWorld) {
  this.algorithms.rows = [[]];
});

Then("the assignment should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(getResult(this.algorithms, "assignment"), expected);
});

Then("the steps should be {string}", function (this: LibraryWorld, expected: string) {
  assert.strictEqual(getResult(this.algorithms, "steps"), expected);
});

Then(
  "finding out whether {string} can hold should fail with {string}",
  function (this: LibraryWorld, clauses: string, message: string) {
    const action = (): void => {
      findOut(this, parseRows(clauses, ";"));
    };
    assert.strictEqual(getThrownMessage(action), message);
  },
);

Then(
  "the refutation of {string} should be {string}",
  function (this: LibraryWorld, clauses: string, expected: string) {
    assert.strictEqual(getRefutationText(parseRows(clauses, ";")), expected);
  },
);

Then(
  "refuting {string} should fail with {string}",
  function (this: LibraryWorld, clauses: string, message: string) {
    assert.strictEqual(
      getThrownMessage(() => getRefutationText(parseRows(clauses, ";"))),
      message,
    );
  },
);

Then(
  "the clauses should not hold together, without a step to show it",
  function (this: LibraryWorld) {
    const { rows } = this.algorithms;
    findOut(this, rows);
    assert.strictEqual(getResult(this.algorithms, "assignment"), "none");
    assert.strictEqual(getRefutationText(rows), "");
  },
);

Given("the actions", function (this: LibraryWorld, table: DataTable) {
  this.algorithms.actions = table
    .rows()
    .map(([conditions = "", additions = "", removals = ""]) => ({
      conditions: parseList(conditions),
      additions: parseList(additions),
      removals: parseList(removals),
    }));
});

Then(
  "the plan from {string} to {string} should be {string}",
  function (this: LibraryWorld, start: string, goal: string, expected: string) {
    const { actions } = this.algorithms;
    const steps = getParallelPlan({ start: parseList(start), goal: parseList(goal), actions });
    assert.strictEqual(steps?.map((step) => step.join()).join(";") ?? "none", expected);
  },
);
