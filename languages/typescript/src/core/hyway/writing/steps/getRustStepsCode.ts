import { toPascalCase } from "../../../patterns/naming-conventions/toPascalCase.js";
import type { HywayGame } from "../HywayGame.js";
import { RustExpressions } from "../RustExpressions.js";
import { getGameScope } from "./getGameScope.js";
import { getRustGameUses } from "./getRustGameUses.js";
import { getRustSteps } from "./getRustSteps.js";
import { getRustUseLine } from "./getRustUseLine.js";
import { isMentioned } from "./isMentioned.js";
import { RustParsing } from "./RustParsing.js";

const SELF = "self";
const END = "}";

/**
 * A game's Rust step definitions: one per step of its `## Steps`, under what they use from
 * cucumber, the game, the wrapped exports, its parsing module and its world.
 */
export function getRustStepsCode(game: HywayGame): string {
  const steps = getRustSteps(game);
  const code = steps.flatMap((step) => step.body).join("\n");
  const headers = steps.flatMap((step) => step.header).join("\n");
  const expressions = new RustExpressions(getGameScope(game), SELF, SELF);
  const parsing = new RustParsing(game, expressions).getEntries().map(({ name }) => name);
  const words = game.file.steps.map((step) => step.word.toLowerCase());
  const uses = [
    ...(isMentioned(headers, "Step") ? ["use cucumber::gherkin::Step;"] : []),
    ...getRustUseLine("cucumber", words),
    ...getRustGameUses(game, code, (phrase) => expressions.getTypeName(phrase)),
  ];
  const own = [
    ...getRustUseLine(
      "crate::parsing",
      parsing.filter((name) => isMentioned(code, name)),
    ),
    `use crate::world::${toPascalCase(game.file.title)}World;`,
  ];
  return [uses, own, ...steps.map((step) => [...step.header, ...step.body, END])]
    .map((block) => block.join("\n"))
    .join("\n\n")
    .concat("\n");
}
