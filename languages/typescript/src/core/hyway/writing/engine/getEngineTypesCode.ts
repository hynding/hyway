import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayGame } from "../HywayGame.js";
import { getTypeScriptDocLines } from "../getTypeScriptDocLines.js";
import { getGameScope } from "../steps/getGameScope.js";
import { getGameTypeNames } from "../steps/getGameTypeNames.js";
import { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import { typeNames } from "../typeNames.js";
import { getEnginePlan } from "./getEnginePlan.js";
import { getHostInputs } from "./getHostInputs.js";
import type { HywayDone } from "./HywayDone.js";

type GetTypeName = (phrase: string) => string;

const STATE = "state";
const GAME_MODULE = "../typescript/src/index.ts";

/** One method of the engine, under the description of the transition it does; `events` is what it gives when it reports. */
const getDoneLines = (done: HywayDone, events: string, getTypeName: GetTypeName): string[] => {
  const taken = getHostInputs(done).map(
    (input) => `${toCamelCase(input.name)}: ${getTypeName(input.type)}`,
  );
  const answer = done.isAnswering ? getTypeName(typeNames.yesOrNo) : "void";
  return [
    ...(done.isStarting ? [] : getTypeScriptDocLines(done.item.description, "")),
    `${toCamelCase(done.name)}(${taken.join(", ")}): ${done.isReporting ? events : answer};`,
  ];
};

/**
 * What a game's renderers and engines share, from its `## Engine`: the snapshot a renderer
 * reads, whose lists are the game's own and not to be changed, with each value in the game's own type, and the engine it drives.
 */
export function getEngineTypesCode(game: HywayGame): string {
  const plan = getEnginePlan(game);
  const expressions = new TypeScriptExpressions(getGameScope(game), STATE, STATE);
  const getTypeName: GetTypeName = (phrase) => expressions.getTypeName(phrase);
  const events = getTypeName(typeNames.toList(plan.reported?.phrase ?? ""));
  const snapshot = [
    "/** What a renderer reads from a game, whichever language runs it. */",
    "export interface Snapshot {",
    ...plan.shows.flatMap((shown) => [
      ...getTypeScriptDocLines(shown.about, ""),
      `${toCamelCase(shown.name)}: ${typeNames.isList(shown.type) ? "readonly " : ""}${getTypeName(shown.type)};`,
    ]),
    "}",
  ];
  const engine = [
    "/** What a renderer drives: implemented over the TypeScript game and over the Rust one. */",
    "export interface Engine {",
    "snapshot(): Snapshot;",
    ...plan.does.flatMap((done) => getDoneLines(done, events, getTypeName)),
    ...plan.asked.flatMap((shown) => [
      ...getTypeScriptDocLines(shown.about, ""),
      `${toCamelCase(shown.name)}(): ${getTypeName(shown.type)};`,
    ]),
    "}",
  ];
  const code = [snapshot, engine].map((lines) => lines.join("\n"));
  const types = getGameTypeNames(game, code.join("\n"), getTypeName);
  const imports =
    types.length === 0 ? [] : [`import type { ${types.join(", ")} } from "${GAME_MODULE}";`];
  return [...imports, ...code].join("\n\n").concat("\n");
}
