import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/**
 * What a page keeps from one action to the next as types and a constant, above everything else
 * the page is written as. None for a page that keeps nothing.
 */
export function getKeptLines({ kept, expressions }: HywayPagePlan): string[] {
  if (kept === null) return [];
  const { eventType, answers } = kept;
  const events = eventType === "" ? "" : `readonly ${expressions.getTypeName(eventType)}[]`;
  const fields = [
    ...(events === "" ? [] : [{ name: "events", type: events, nothing: "[]" }]),
    ...answers.map(({ name, type }) => ({
      name: toCamelCase(name),
      type: expressions.getTypeName(type),
      nothing: "null",
    })),
  ];
  return [
    "/** What the page keeps from an action or an answer until the next. */",
    "interface Kept {",
    ...fields.map(({ name, type }) => `readonly ${name}: ${type};`),
    "}",
    "",
    "/** The game as the page shows it. */",
    "interface View extends Snapshot, Kept {}",
    "",
    "/** Puts what an action reported in place of what was kept. */",
    `type Report = (${events === "" ? "" : `events?: ${events}`}) => void;`,
    "",
    `const NOTHING_KEPT: Kept = { ${fields.map(({ name, nothing }) => `${name}: ${nothing}`).join(", ")} };`,
  ];
}
