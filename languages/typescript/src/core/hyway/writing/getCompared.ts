import type { HywayExpression } from "../HywayExpression.js";
import { getTerm } from "./getTerm.js";

/** The values whose operators bind tighter than a comparison, in either language. */
const TIGHTER_KINDS: ReadonlySet<string> = new Set(["math", "negate"]);

/** The `code` of one side of a comparison, or of what is added to a number: one term or a sum. */
export const getCompared = (code: string, side: HywayExpression): string =>
  TIGHTER_KINDS.has(side.kind) ? code : getTerm(code);
