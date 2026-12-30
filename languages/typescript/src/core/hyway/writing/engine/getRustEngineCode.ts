import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayGame } from "../HywayGame.js";
import { RustExpressions } from "../RustExpressions.js";
import { getGameScope } from "../steps/getGameScope.js";
import { getGameTypeNames } from "../steps/getGameTypeNames.js";
import { TypeScriptExpressions } from "../TypeScriptExpressions.js";
import { typeNames } from "../typeNames.js";
import { getBoundName } from "./getBoundName.js";
import { getEnginePlan } from "./getEnginePlan.js";
import { getEventReaderBlocks } from "./getEventReaderBlocks.js";
import { getFlatInputs } from "./getFlatInputs.js";
import { getFlatRead } from "./getFlatRead.js";
import { getFlatReaderBlocks } from "./getFlatReaderBlocks.js";
import { getGameClassName } from "./getGameClassName.js";
import { getHostInputs } from "./getHostInputs.js";
import type { HywayDone } from "./HywayDone.js";
import type { HywayEnginePlan } from "./HywayEnginePlan.js";
import type { HywayShown } from "./HywayShown.js";
import { RustBindingShows } from "./RustBindingShows.js";
import { RustFlatValues } from "./RustFlatValues.js";

const STATE = "state";
const GAME_MODULE = "../typescript/src/index.ts";
const ENGINE_MODULE = "./engine.ts";
const LIBRARY = "hyway/core";
/** The library's readers the written code may call. */
const LIBRARY_NAMES = ["getCountedItems", "getRequiredItem"];
/** What events and nested values cross in: the one number type that holds every other. */
const FLAT_ARRAY = "Float64Array";
const RETURNED: Readonly<Record<string, string>> = { bool: "boolean", String: "string" };

/** The game, its engine, how TypeScript names its types and how Rust's bindings show them. */
interface Writing {
  readonly game: HywayGame;
  readonly plan: HywayEnginePlan;
  readonly getTypeName: (phrase: string) => string;
  readonly getBoundName: (phrase: string) => string;
  readonly shows: RustBindingShows;
}

/** The name of the function that reads a flat array as a list of the events. */
const getReaderName = (type: string): string => `get${type}List`;

/** What a method of the Rust class gives, as TypeScript sees it. */
const getReturned = ({ shows }: Writing, shown: HywayShown): string => {
  if (shown.kind === "flat") return FLAT_ARRAY;
  const returned = RETURNED[shows.getPresentType(shown)] ?? "number";
  return typeNames.isOptional(shown.type) ? `${returned} | undefined` : returned;
};

/** A value read from the Rust class's method of the same name. */
const getShownValue = (writing: Writing, shown: HywayShown): string => {
  const { game, getTypeName } = writing;
  const call = `game.${writing.getBoundName(shown.name)}()`;
  if (shown.kind === "flat") {
    return `getFlatValue(${call}, (next) => ${getFlatRead(game, shown.type, getTypeName)})`;
  }
  const word = getTypeName(typeNames.getPresent(shown.type));
  const values = {
    plain: call,
    optionalPlain: `${call} ?? null`,
    choice: `${call} as ${word}`,
    optionalChoice: `(${call} as ${word} | undefined) ?? null`,
  };
  return values[shown.kind];
};

const getDoneLines = (writing: Writing, done: HywayDone): string[] => {
  const taken = getHostInputs(done)
    .map(({ name }) => toCamelCase(name))
    .join(", ");
  const given = getFlatInputs(done).map(({ input, number }) =>
    [input.name, ...(number?.path ?? [])].map(toCamelCase).join("."),
  );
  const call = `game.${writing.getBoundName(done.name)}(${given.join(", ")})`;
  const start = `${toCamelCase(done.name)}: (${taken}) =>`;
  if (done.isReporting) {
    const events = writing.getTypeName(writing.plan.reported?.phrase ?? "");
    return [`${start} ${getReaderName(events)}(${call}),`];
  }
  return done.isAnswering ? [`${start} ${call},`] : [`${start} {`, `${call};`, "},"];
};

/** The bound class as an interface: its snapshot, and a method per thing it does or works out. */
const getShapeLines = (writing: Writing): string[] => {
  const className = getGameClassName(writing.game.file.title);
  const getGivenLine = (shown: HywayShown): string =>
    `${writing.getBoundName(shown.name)}(): ${getReturned(writing, shown)};`;
  return [
    `/** Shape of the wasm-bindgen \`${className}\` class (see \`rust/src/wasm.rs\`). */`,
    "export interface RustGame {",
    `snapshot(): ${FLAT_ARRAY};`,
    ...writing.plan.does.map((done) => {
      const taken = getFlatInputs(done).map(
        ({ name, input }) =>
          `${toCamelCase(name)}: ${input.kind === "choice" ? "string" : "number"}`,
      );
      const answer = done.isAnswering ? "boolean" : "void";
      const given = done.isReporting ? FLAT_ARRAY : answer;
      return `${writing.getBoundName(done.name)}(${taken.join(", ")}): ${given};`;
    }),
    ...writing.plan.asked.map(getGivenLine),
    "}",
  ];
};

const getImportLines = ({ game, getTypeName }: Writing, code: string): string[] => {
  const types = getGameTypeNames(game, code, getTypeName);
  const library = LIBRARY_NAMES.filter((name) => code.includes(`${name}(`));
  return [
    ...(library.length === 0 ? [] : [`import { ${library.join(", ")} } from "${LIBRARY}";`]),
    ...(types.length === 0 ? [] : [`import type { ${types.join(", ")} } from "${GAME_MODULE}";`]),
    `import type { Engine, Snapshot } from "${ENGINE_MODULE}";`,
  ];
};

/**
 * The engine a renderer drives, over a game's Rust as its WebAssembly bindings give it:
 * the shape of the bound class, and an engine that turns its flat values back into the
 * game's own. `game` is the game as TypeScript writes it and `bound` as Rust does.
 */
export function getRustEngineCode(game: HywayGame, bound: HywayGame): string {
  const names = new TypeScriptExpressions(getGameScope(game), STATE, STATE);
  const expressions = new RustExpressions(getGameScope(bound), STATE, STATE);
  const flat = new RustFlatValues(bound, expressions);
  const writing: Writing = {
    game,
    plan: getEnginePlan(game),
    getTypeName: (phrase) => names.getTypeName(phrase),
    getBoundName: (phrase) => getBoundName(phrase, bound.map),
    shows: new RustBindingShows(bound, expressions, flat),
  };
  const engine = [
    "/** The Rust game as an engine: its flat values turned back into the game's own. */",
    "export function createRustEngine(game: RustGame): Engine {",
    "return {",
    "snapshot: (): Snapshot =>",
    "getFlatValue(game.snapshot(), (next) => ({",
    ...writing.plan.shows.map(
      (shown) =>
        `${toCamelCase(shown.name)}: ${getFlatRead(game, shown.type, writing.getTypeName)},`,
    ),
    "})),",
    ...writing.plan.does.flatMap((done) => getDoneLines(writing, done)),
    ...writing.plan.asked.map(
      (shown) => `${toCamelCase(shown.name)}: () => ${getShownValue(writing, shown)},`,
    ),
    "};",
    "}",
  ];
  const { reported } = writing.plan;
  const code = [
    ...getFlatReaderBlocks(game, writing.plan, writing.getTypeName),
    ...(reported === null ? [] : getEventReaderBlocks(game, reported, writing.getTypeName)),
    getShapeLines(writing),
    engine,
  ].map((lines) => lines.join("\n"));
  const imports = getImportLines(writing, code.join("\n"));
  return [imports.join("\n"), ...code].join("\n\n").concat("\n");
}
