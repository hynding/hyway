import { getScope } from "./getScope.js";
import { getTypeScriptDocLines } from "./getTypeScriptDocLines.js";
import { getTypeScriptImportLines } from "./getTypeScriptImportLines.js";
import { getUsedImports } from "./getUsedImports.js";
import { getWrittenItems } from "./getWrittenItems.js";
import type { HywayGame } from "./HywayGame.js";
import type { HywayImport } from "./HywayImport.js";
import { getGameScope } from "./steps/getGameScope.js";
import { TypeScriptExpressions } from "./TypeScriptExpressions.js";
import { TypeScriptTypes } from "./TypeScriptTypes.js";
import { TypeScriptWriter } from "./TypeScriptWriter.js";

const STATE = "state";

/**
 * The lines above a file's own code: what it imports, then the wrapped types it hands on
 * under its own names, and the types the language writes in its own words.
 */
const getImportBlocks = (uses: readonly HywayImport[]): string[][] => {
  const imported = uses.filter((used) => used.module !== "");
  const types = imported.filter((used) => used.isType);
  const own = uses.filter((used) => used.module === "" && used.writtenAs !== null);
  const handedOn = `export type { ${types.map((used) => used.local).join(", ")} };`;
  return [
    [
      ...getTypeScriptImportLines(
        imported.filter((used) => !used.isType),
        "import",
      ),
      ...getTypeScriptImportLines(types, "import type"),
    ],
    [
      ...(types.length === 0 ? [] : [handedOn]),
      ...own.map((used) => `export type ${used.local} = ${used.writtenAs ?? ""};`),
    ],
  ];
};

/**
 * A game's whole TypeScript module: its description, its imports, the types its game file
 * defines and every item of its topics, a blank line between each.
 */
export function getTypeScriptFileCode(game: HywayGame): string {
  const expressions = new TypeScriptExpressions(getGameScope(game), STATE, STATE);
  const writeItem = (phrase: string): string =>
    new TypeScriptWriter(getScope(game, phrase)).writeItem();
  const written = [
    ...new TypeScriptTypes(game, expressions).getBlocks(),
    ...getWrittenItems(game, writeItem).map((text) => [text]),
  ];
  const code = written.map((block) => block.join("\n")).join("\n\n");
  const uses = getUsedImports(game, code, (phrase) => expressions.getTypeName(phrase));
  return [getTypeScriptDocLines(game.file.description, ""), ...getImportBlocks(uses), ...written]
    .filter((block) => block.length > 0)
    .map((block) => block.join("\n"))
    .join("\n\n")
    .concat("\n");
}
