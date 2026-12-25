import type { HywayExpression } from "../../HywayExpression.js";
import type { HywayStepLine } from "../../HywayStepLine.js";
import { getTypeOf } from "../getTypeOf.js";
import type { HywayGame } from "../HywayGame.js";
import type { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import { typeNames } from "../typeNames.js";
import { getComparisonKind } from "./getComparisonKind.js";
import { getWrittenForm } from "./getWrittenForm.js";
import type { HywayStepPlan } from "./HywayStepPlan.js";
import { typeScriptParsingNames } from "./typeScriptParsingNames.js";

type Expect = Extract<HywayStepLine, { kind: "expect" }>;
type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;

/** The name a search gives each item of the list it looks through. */
const EACH = "each";
/** The variable for a value that is worked out and may be nothing, so that it is worked out once. */
const FOUND = "found";
const CALL_END = ")";

/** Writes what a step expects as TypeScript. */
export class TypeScriptStepExpectations {
  private readonly game: HywayGame;
  private readonly plan: HywayStepPlan;
  private readonly expressions: TypeScriptExpressions;

  constructor(game: HywayGame, plan: HywayStepPlan, expressions: TypeScriptExpressions) {
    this.game = game;
    this.plan = plan;
    this.expressions = expressions;
  }

  getExpected({ condition, isNegated }: Expect): string[] {
    if (!isNegated && condition.kind === "is") {
      return this.findEqual(condition) ?? [`assert.ok(${this.getCondition(condition, "when")});`];
    }
    if (condition.kind === "has" && this.isCompared(condition.item)) {
      const itemType = typeNames.getItem(getTypeOf(this.plan.scope, condition.list));
      const writer = typeScriptParsingNames.getWriterName(getWrittenForm(this.game, itemType));
      const list = this.expressions.getValue(condition.list, "");
      const sought = this.expressions.getValue(condition.item, "");
      const found = `${list}.some((${EACH}) => ${writer}(${EACH}) === ${sought})`;
      return [`assert.ok(${isNegated ? "!" : ""}${found});`];
    }
    return [`assert.ok(${this.getCondition(condition, isNegated ? "unless" : "when")});`];
  }

  private getCondition(condition: HywayExpression, word: "when" | "unless"): string {
    return this.expressions.getCondition(condition, word);
  }

  /** Two values a failure should show side by side; null for any other comparison. */
  private findEqual(condition: Of<"is">): string[] | null {
    const { left, right } = condition;
    const kind = getComparisonKind(this.plan.scope, condition);
    if (kind === "check") return null;
    const type = getTypeOf(this.plan.scope, left);
    const actual = this.expressions.getValue(left, "");
    const expected = this.expressions.getValue(right, type);
    if (this.isCompared(right)) return this.getCompared(actual, type, expected);
    return [`assert.${kind === "whole" ? "deepEqual" : "equal"}(${actual}, ${expected});`];
  }

  /** A value compared with a placeholder as the scenario writes it. */
  private getCompared(actual: string, type: string, expected: string): string[] {
    const form = getWrittenForm(this.game, type);
    const isFoundOnce = form.isOptional && !form.isList && actual.endsWith(CALL_END);
    const written = typeScriptParsingNames.getWritten(form, isFoundOnce ? FOUND : actual);
    return [
      ...(isFoundOnce ? [`const ${FOUND} = ${actual};`] : []),
      `assert.equal(${written}, ${expected});`,
    ];
  }

  /** Whether `value` is a placeholder the step compares a value with as a scenario writes it. */
  private isCompared(value: HywayExpression): boolean {
    return (
      value.kind === "name" &&
      this.plan.placeholders.some(({ name, use }) => name === value.name && use === "compared")
    );
  }
}
