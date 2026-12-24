import { toPascalCase } from "../../../patterns/naming-conventions/toPascalCase.js";
import type { HywayGame } from "../HywayGame.js";
import { RustExpressions } from "../RustExpressions.js";
import { typeNames } from "../typeNames.js";
import { getGameScope } from "./getGameScope.js";
import { getKeptNames } from "./getKeptNames.js";
import { getRustGameUses } from "./getRustGameUses.js";
import { getRustKeptType } from "./getRustKeptType.js";

const SELF = "self";
const EVENTS_KIND = "!";

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

/**
 * A game's Rust world: the scenario state its steps share. It holds the options, the game,
 * the events the last transition provided and each name the steps keep with `let`.
 */
export function getRustWorldCode(game: HywayGame): string {
  const expressions = new RustExpressions(getGameScope(game), SELF, SELF);
  const getTypeName = (phrase: string): string => expressions.getTypeName(phrase);
  const events = game.file.items.find((item) => item.kind === EVENTS_KIND);
  const kept = getKeptNames(game).map(
    (name) =>
      `pub ${toSnakeCase(name.name)}: Option<${getRustKeptType(game, name, getTypeName).type}>,`,
  );
  const body = [
    `/// Scenario state for the ${game.file.title} steps: what one step leaves for the next.`,
    "#[derive(Debug, Default, World)]",
    `pub struct ${toPascalCase(game.file.title)}World {`,
    `pub options: ${getTypeName(game.options.phrase)},`,
    `pub state: Option<${getTypeName(game.state.phrase)}>,`,
    ...(events === undefined
      ? []
      : [`pub events: ${getTypeName(typeNames.toList(events.phrase))},`]),
    ...kept,
    "}",
  ].join("\n");
  const uses = ["use cucumber::World;", ...getRustGameUses(game, body, getTypeName)];
  return [uses.join("\n"), body].join("\n\n").concat("\n");
}
