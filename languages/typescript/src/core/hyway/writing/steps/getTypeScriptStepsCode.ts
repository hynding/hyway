import { getUsedImports } from "../getUsedImports.js";
import type { HywayGame } from "../HywayGame.js";
import { isWrittenItem } from "../isWrittenItem.js";
import { itemKinds } from "../itemKinds.js";
import { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import { getGameScope } from "./getGameScope.js";
import { getPublicConstantNames } from "./getPublicConstantNames.js";
import { getTypeScriptSteps } from "./getTypeScriptSteps.js";
import { getWorldName } from "./getWorldName.js";
import { isMentioned } from "./isMentioned.js";
import { TypeScriptParsing } from "./TypeScriptParsing.js";

const STATE = "state";
const CUCUMBER = "@cucumber/cucumber";
const GAME_MODULE = "../src/index.ts";
const END = "});";

const getImport = (names: readonly string[], module: string): string[] =>
  names.length === 0 ? [] : [`import { ${[...names].sort().join(", ")} } from "${module}";`];

/** What the steps' code takes from the wrapped exports, one line per module. */
const getWrappedImports = (game: HywayGame, code: string): string[] => {
  const uses = getUsedImports(game, code, (phrase) => phrase).filter(
    (used) => !used.isType && used.module !== "",
  );
  return [...new Set(uses.map((used) => used.module))].sort().flatMap((module) =>
    getImport(
      uses.filter((used) => used.module === module).map((used) => used.name),
      module,
    ),
  );
};

/**
 * A game's TypeScript step definitions: one per step of its `## Steps`, under what they
 * import from cucumber, the wrapped exports, the game, its parsing module and its world.
 */
export function getTypeScriptStepsCode(game: HywayGame): string {
  const steps = getTypeScriptSteps(game);
  const code = steps.flatMap((step) => step.body).join("\n");
  const headers = steps.flatMap((step) => step.header).join("\n");
  const expressions = new TypeScriptExpressions(getGameScope(game), STATE, STATE);
  const called = [...game.items.values()]
    .filter((item) => itemKinds.isWritten(item.kind) && !item.isPrivate)
    .filter(isWrittenItem)
    .map((item) => expressions.getItemName(item));
  const parsing = new TypeScriptParsing(game, expressions).getEntries().map(({ name }) => name);
  const isUsed = (name: string): boolean => isMentioned(code, name);
  const imports = [
    ...(isUsed("assert") ? ['import assert from "node:assert/strict";'] : []),
    ...getImport([...new Set(game.file.steps.map((step) => step.word))], CUCUMBER),
    ...(isMentioned(headers, "DataTable") ? [`import type { DataTable } from "${CUCUMBER}";`] : []),
    ...getWrappedImports(game, code),
    ...getImport([...getPublicConstantNames(game), ...called].filter(isUsed), GAME_MODULE),
    ...getImport(parsing.filter(isUsed), "./parsing.ts"),
    `import type { ${getWorldName(game)} } from "./world.ts";`,
  ];
  return [imports, ...steps.map((step) => [...step.header, ...step.body, END])]
    .map((block) => block.join("\n"))
    .join("\n\n")
    .concat("\n");
}
