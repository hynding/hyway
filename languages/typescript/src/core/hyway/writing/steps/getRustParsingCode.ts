import type { HywayGame } from "../HywayGame.js";
import { RustExpressions } from "../RustExpressions.js";
import { getGameScope } from "./getGameScope.js";
import { getRustGameUses } from "./getRustGameUses.js";
import { getRustSteps } from "./getRustSteps.js";
import { getUsedEntries } from "./getUsedEntries.js";
import { isMentioned } from "./isMentioned.js";
import { RustParsing } from "./RustParsing.js";

const SELF = "self";
const PANIC_USE = "use std::panic::{catch_unwind, AssertUnwindSafe};";

/**
 * A game's Rust parsing module: of the functions that read and write values as a scenario
 * writes them, the ones its steps name, under what they use.
 */
export function getRustParsingCode(game: HywayGame): string {
  const steps = getRustSteps(game)
    .flatMap((step) => step.body)
    .join("\n");
  const expressions = new RustExpressions(getGameScope(game), SELF, SELF);
  const entries = getUsedEntries(new RustParsing(game, expressions).getEntries(), steps);
  const code = entries.map((entry) => entry.getLines().join("\n")).join("\n\n");
  const uses = [
    ...(isMentioned(code, "Step") ? ["use cucumber::gherkin::Step;"] : []),
    ...getRustGameUses(game, code, (phrase) => expressions.getTypeName(phrase)),
  ];
  return [isMentioned(code, "catch_unwind") ? PANIC_USE : "", uses.join("\n"), code]
    .filter((block) => block !== "")
    .map((block) => `${block}\n`)
    .join("\n");
}
