import type { HywayGame } from "../HywayGame.js";
import { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import { getGameScope } from "./getGameScope.js";
import { getGameTypeNames } from "./getGameTypeNames.js";
import { getTypeScriptSteps } from "./getTypeScriptSteps.js";
import { getUsedEntries } from "./getUsedEntries.js";
import { isMentioned } from "./isMentioned.js";
import { TypeScriptParsing } from "./TypeScriptParsing.js";

const STATE = "state";
const GAME_MODULE = "../src/index.ts";
/** What the module's functions may need from outside, each brought in when it is named. */
const NEEDS: readonly { readonly name: string; readonly line: string }[] = [
  { name: "DataTable", line: 'import type { DataTable } from "@cucumber/cucumber";' },
];
/** The library functions the module's functions may call. */
const CALLED = ["getRequiredItem", "getRequiredItems"];
const DEFAULTS = /\bDEFAULT_\w+/;

/**
 * A game's TypeScript parsing module: of the functions that read and write values as a
 * scenario writes them, the ones its steps name, under what they import.
 */
export function getTypeScriptParsingCode(game: HywayGame): string {
  const steps = getTypeScriptSteps(game)
    .flatMap((step) => step.body)
    .join("\n");
  const expressions = new TypeScriptExpressions(getGameScope(game), STATE, STATE);
  const entries = getUsedEntries(new TypeScriptParsing(game, expressions).getEntries(), steps);
  const code = entries.map((entry) => entry.getLines().join("\n")).join("\n\n");
  const [defaults] = DEFAULTS.exec(code) ?? [];
  const types = getGameTypeNames(game, code, (phrase) => expressions.getTypeName(phrase));
  const called = CALLED.filter((name) => isMentioned(code, name));
  const imports = [
    ...NEEDS.filter(({ name }) => isMentioned(code, name)).map(({ line }) => line),
    ...(called.length === 0 ? [] : [`import { ${called.join(", ")} } from "hyway/core";`]),
    ...(defaults === undefined ? [] : [`import { ${defaults} } from "${GAME_MODULE}";`]),
    ...(types.length === 0 ? [] : [`import type { ${types.join(", ")} } from "${GAME_MODULE}";`]),
  ];
  return [imports.join("\n"), code]
    .filter((block) => block !== "")
    .map((block) => `${block}\n`)
    .join("\n");
}
