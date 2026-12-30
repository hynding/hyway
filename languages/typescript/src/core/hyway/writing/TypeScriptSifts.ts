import { toCamelCase } from "../../patterns/naming-conventions/toCamelCase.js";
import type { HywayExpression } from "../HywayExpression.js";
import { getFound } from "./getFound.js";
import { getTypeScriptBlock } from "./getTypeScriptBlock.js";
import { getTypeOf } from "./getTypeOf.js";
import type { HywayScope } from "./HywayScope.js";
import type { HywaySift } from "./HywaySift.js";
import type { HywaySiftStage } from "./HywaySiftStage.js";
import type { TypeScriptExpressions } from "./TypeScriptExpressions.js";
import { typeNames } from "./typeNames.js";

type Stages = readonly HywaySiftStage[];

const INDENT = "  ";

/** The stages up to the first that does more than keep the items a condition holds for. */
const getSifting = (stages: Stages): Extract<HywaySiftStage, { kind: "those" }>[] => {
  const end = stages.findIndex(({ kind }) => kind !== "those");
  return (end === -1 ? stages : stages.slice(0, end)).filter((stage) => stage.kind === "those");
};

/** Writes lists made one from another as one loop that keeps only the items of the last. */
export class TypeScriptSifts {
  private readonly scope: HywayScope;
  private readonly expressions: TypeScriptExpressions;

  constructor(scope: HywayScope, expressions: TypeScriptExpressions) {
    this.scope = scope;
    this.expressions = expressions;
  }

  /** The loop, after the list it fills and before what is handed back. */
  getLines({ stages, name, isGiven }: HywaySift, depth: number): string[] {
    const { locals } = this.scope;
    const [first, last] = [getFound(stages[0], "a list to go through"), stages.at(-1)];
    const indent = INDENT.repeat(depth);
    const kept = toCamelCase(name);
    locals.set(first.name, typeNames.getItem(getTypeOf(this.scope, first.list)));
    const head = this.getHead(first);
    const inner = this.getStageLines(stages, kept, depth + 1);
    const type = this.getKeptType(stages);
    for (const stage of stages) {
      locals.delete(stage.name);
      this.expressions.setAlias(stage.name, null);
    }
    const loop = [`${indent}${head} {`, ...inner, `${indent}}`];
    if (last?.kind === "search") {
      return [...loop, `${indent}return ${String(last.quantity === "every")};`];
    }
    if (!isGiven) locals.set(name, type);
    const made = `${indent}const ${kept}: ${this.expressions.getTypeName(type)} = [];`;
    return [made, ...loop, ...(isGiven ? [`${indent}return ${kept};`] : [])];
  }

  private getHead({ name, list }: HywaySiftStage): string {
    const path = this.expressions.getPath(name);
    const getValue = (expression: HywayExpression): string =>
      this.expressions.getValue(expression, "");
    if (list.kind !== "range") return `for (const ${path} of ${getValue(list)})`;
    return `for (let ${path} = ${getValue(list.from)}; ${path} < ${getValue(list.to)}; ${path}++)`;
  }

  /** The type of the last list, while the names of the stages' items hold theirs. */
  private getKeptType(stages: Stages): string {
    const last = getFound(stages.at(-1), "a list to keep");
    const item = last.kind === "each" ? last.value : { kind: "name" as const, name: last.name };
    return typeNames.toList(getTypeOf(this.scope, item));
  }

  /** What the loop does with one item, from the first of the stages on. */
  private getStageLines(stages: Stages, kept: string, depth: number): string[] {
    const [stage, ...others] = stages;
    const { expressions } = this;
    const indent = INDENT.repeat(depth);
    if (stage?.kind === "each") {
      const [next] = others;
      if (next === undefined) {
        return [`${indent}${kept}.push(${expressions.getValue(stage.value, "")});`];
      }
      const made = expressions.getDeclaration(next.name, stage.value);
      return [`${indent}${made}`, ...this.getStageLines(others, kept, depth)];
    }
    if (stage?.kind === "search") {
      const isAny = stage.quantity === "any";
      const held = expressions.getCondition(stage.condition, isAny ? "when" : "unless");
      return [`${indent}if (${held}) return ${String(isAny)};`];
    }
    return this.getSiftedLines(stages, kept, depth);
  }

  /** The items that every one of the next conditions holds for, and what is done with them. */
  private getSiftedLines(stages: Stages, kept: string, depth: number): string[] {
    const { expressions } = this;
    const sifting = getSifting(stages);
    const [next, ...later] = stages.slice(sifting.length);
    const path = this.getSharedPath(stages.slice(0, sifting.length + 1));
    const [only] = sifting;
    const condition: HywayExpression =
      only !== undefined && sifting.length === 1
        ? only.condition
        : { kind: "and", terms: sifting.map((stage) => stage.condition) };
    const head = `if (${expressions.getCondition(condition, "when")})`;
    if (next === undefined) return getTypeScriptBlock(head, [`${kept}.push(${path});`], depth);
    if (next.kind === "each" && later.length === 0) {
      return getTypeScriptBlock(head, this.getStageLines([next], kept, 0), depth);
    }
    const inner = this.getStageLines([next, ...later], kept, depth + 1);
    return [`${INDENT.repeat(depth)}${head} {`, ...inner, `${INDENT.repeat(depth)}}`];
  }

  /**
   * The name of the first stage's item, which the others' items go by too: an item that is only
   * kept is still the one before it.
   */
  private getSharedPath([first, ...others]: Stages): string {
    if (first === undefined) return "";
    const path = this.expressions.getPath(first.name);
    const type = this.scope.locals.get(first.name) ?? "";
    for (const { name } of others.filter((stage) => stage.name !== first.name)) {
      this.scope.locals.set(name, type);
      this.expressions.setAlias(name, path);
    }
    return path;
  }
}
