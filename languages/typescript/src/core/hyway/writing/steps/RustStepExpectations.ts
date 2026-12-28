import type { HywayExpression } from "../../HywayExpression.js";
import type { HywayStepLine } from "../../HywayStepLine.js";
import { getTypeOf } from "../getTypeOf.js";
import type { HywayGame } from "../HywayGame.js";
import type { RustExpressions } from "../RustExpressions.js";
import { typeNames } from "../typeNames.js";
import { getComparisonKind } from "./getComparisonKind.js";
import { getKeptNames } from "./getKeptNames.js";
import { getRustKeptType } from "./getRustKeptType.js";
import { getWrittenForm } from "./getWrittenForm.js";
import type { HywayStepPlan } from "./HywayStepPlan.js";
import { rustParsingNames } from "./rustParsingNames.js";

type Expect = Extract<HywayStepLine, { kind: "expect" }>;
type Of<Kind extends HywayExpression["kind"]> = Extract<HywayExpression, { kind: Kind }>;

const LANGUAGE = "rust";
const EMPTY = "empty";
/** The name a search gives each item of the list it looks through. */
const EACH = "each";

/** Writes what a step expects as Rust. */
export class RustStepExpectations {
  private readonly game: HywayGame;
  private readonly plan: HywayStepPlan;
  private readonly expressions: RustExpressions;

  constructor(game: HywayGame, plan: HywayStepPlan, expressions: RustExpressions) {
    this.game = game;
    this.plan = plan;
    this.expressions = expressions;
  }

  getExpected(line: Expect): string {
    const { condition, isNegated } = line;
    const compared = this.findCompared(line);
    if (compared !== null) return compared;
    if (condition.kind === "has" && this.isCompared(condition.item)) {
      const itemType = typeNames.getItem(getTypeOf(this.plan.scope, condition.list));
      const form = getWrittenForm(this.game, itemType);
      const writer = rustParsingNames.getWriterName(form);
      const items = form.isCopied ? "iter().copied()" : "iter()";
      const list = this.expressions.getValue(condition.list, "");
      const sought = this.expressions.getValue(condition.item, "");
      return `assert!(${isNegated ? "!" : ""}${list}.${items}.any(|${EACH}| ${writer}(${EACH}) == ${sought}));`;
    }
    return this.getAsserted(line);
  }

  /** `is`, and `is not` or `expect not`, as the macro Clippy asks for; null for any other line. */
  private findCompared({ condition, isNegated }: Expect): string | null {
    const isDifferent = condition.kind === "not";
    const compared = isDifferent ? condition.value : condition;
    if (compared.kind !== "is") return null;
    return this.findEqual(compared, isDifferent === isNegated ? "assert_eq" : "assert_ne");
  }

  /** Two values a failure of the `macro` should show side by side; null for any other comparison. */
  private findEqual(condition: Of<"is">, macro: "assert_eq" | "assert_ne"): string | null {
    const { left, right } = condition;
    const type = getTypeOf(this.plan.scope, left);
    if (this.isCompared(right)) {
      const form = getWrittenForm(this.game, type);
      const written = rustParsingNames.getWritten(form, this.expressions.getValue(left, ""));
      return `${macro}!(${written}, ${this.expressions.getValue(right, "")});`;
    }
    if (getComparisonKind(this.plan.scope, condition) === "check") return null;
    const wanted = this.expressions.numbers.getNatural(left);
    const expected = this.isLent(right)
      ? `*${this.expressions.getValue(right, type)}`
      : this.expressions.getGiven(right, type, wanted);
    return `${macro}!(${this.expressions.getValue(left, "")}, ${expected});`;
  }

  private getAsserted({ condition, isNegated }: Expect): string {
    const isDifferent = condition.kind === "not";
    const compared = isDifferent ? condition.value : condition;
    if (this.isEmptyList(compared)) {
      // Clippy asks for the list itself, so that a failure shows what it held.
      const macro = isDifferent === isNegated ? "assert_eq" : "assert_ne";
      return `${macro}!(${this.expressions.getValue(compared.left, "")}.as_slice(), []);`;
    }
    const written = this.expressions.getCondition(condition, isNegated ? "unless" : "when");
    return `assert!(${written});`;
  }

  /** Whether `value` is a placeholder the step compares a value with as a scenario writes it. */
  private isCompared(value: HywayExpression): boolean {
    return (
      value.kind === "name" &&
      this.plan.placeholders.some(({ name, use }) => name === value.name && use === "compared")
    );
  }

  private isPlaceholder(value: HywayExpression): boolean {
    return value.kind === "name" && this.plan.placeholders.some(({ name }) => name === value.name);
  }

  /** Whether `value` is a name the world lends the step, one an earlier step kept. */
  private isLent(value: HywayExpression): boolean {
    if (value.kind !== "name" || this.isPlaceholder(value)) return false;
    const kept = getKeptNames(this.game).find(({ name }) => name === value.name);
    return kept !== undefined && !getRustKeptType(this.game, kept, (phrase) => phrase).isChanged;
  }

  /** Whether the condition is `list is empty` for a list kept as a `Vec`, which has a slice. */
  private isEmptyList(condition: HywayExpression): condition is Of<"is"> {
    if (condition.kind !== "is" || condition.right.kind !== "name") return false;
    if (condition.right.name !== EMPTY || condition.left.kind !== "name") return false;
    const { name } = condition.left;
    const field = this.plan.scope.state.fields.find((candidate) => candidate.name === name);
    return this.plan.scope.locals.has(name) || field?.keys[LANGUAGE] === undefined;
  }
}
