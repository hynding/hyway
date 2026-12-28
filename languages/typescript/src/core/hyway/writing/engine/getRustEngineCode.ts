import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import { getFound } from "../getFound.js";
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
const LIBRARY_NAMES = ["getRequiredItem", "getRequiredItems"];
/** The typed array wasm-bindgen hands a `Vec` of each number type over as. */
const TYPED_ARRAYS: Readonly<Record<string, string>> = {
  i8: "Int8Array",
  u8: "Uint8Array",
  i16: "Int16Array",
  u16: "Uint16Array",
  i32: "Int32Array",
  u32: "Uint32Array",
  f32: "Float32Array",
  f64: "Float64Array",
};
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

/** The name of the function that reads a flat array as a list of the shape. */
const getReaderName = (type: string): string => `get${type}List`;

/** What a method of the Rust class gives, as TypeScript sees it. */
const getReturned = ({ shows }: Writing, shown: HywayShown): string => {
  if (shown.kind === "flat") return FLAT_ARRAY;
  if (shown.shape !== "") {
    const numbers = shows.getNumberType(shown);
    return getFound(TYPED_ARRAYS[numbers], `a typed array of ${numbers} for "${shown.name}"`);
  }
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
  const list = `${getReaderName(getTypeName(shown.shape))}(${call})`;
  const word = getTypeName(typeNames.getPresent(shown.type));
  const values = {
    plain: call,
    optionalPlain: `${call} ?? null`,
    choice: `${call} as ${word}`,
    optionalChoice: `(${call} as ${word} | undefined) ?? null`,
    shape: `getRequiredItem(${list}, 0)`,
    shapes: list,
    optionalShape: `${list}[0] ?? null`,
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

/** The highest number the repo's code uses without a name. */
const MAX_BARE_NUMBER = 2;

const toConstantName = (phrase: string): string => phrase.toUpperCase().replaceAll(" ", "_");

/** One function per shape the engine shows, which reads a flat array as a list of it. */
const getReaderBlocks = (writing: Writing): string[][] => {
  const { shows, asked } = writing.plan;
  const flat = [...shows, ...asked].filter((shown) => shown.shape !== "");
  return [...new Map(flat.map((shown) => [shown.shape, shown])).values()].flatMap((shown) => {
    const { shape } = shown;
    const { fields } = getFound(writing.game.items.get(shape), `an item called "${shape}"`);
    const type = writing.getTypeName(shape);
    const members = fields.map(({ name }) => toCamelCase(name)).join(", ");
    const isNamed = fields.length > MAX_BARE_NUMBER;
    const size = isNamed ? `${toConstantName(shape)}_SIZE` : String(fields.length);
    const named = [`/** Numbers a ${shape} takes. */`, `const ${size} = ${fields.length};`];
    const reader = [
      `/** The ${shape}s a flat \`[${members}, ...]\` array holds. */`,
      `const ${getReaderName(type)} = (flat: ${getReturned(writing, shown)}): ${type}[] =>`,
      `Array.from({ length: flat.length / ${size} }, (_, index) => {`,
      `const [${members}] = getRequiredItems(flat, index * ${size}, ${size});`,
      `return { ${members} };`,
      "});",
    ];
    return isNamed ? [named, reader] : [reader];
  });
};

/** The bound class as an interface: a method per value it shows and per thing it does. */
const getShapeLines = (writing: Writing): string[] => {
  const className = getGameClassName(writing.game.file.title);
  const getGivenLine = (shown: HywayShown): string =>
    `${writing.getBoundName(shown.name)}(): ${getReturned(writing, shown)};`;
  return [
    `/** Shape of the wasm-bindgen \`${className}\` class (see \`rust/src/wasm.rs\`). */`,
    "export interface RustGame {",
    ...writing.plan.shows.map(getGivenLine),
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
    "snapshot: (): Snapshot => ({",
    ...writing.plan.shows.map(
      (shown) => `${toCamelCase(shown.name)}: ${getShownValue(writing, shown)},`,
    ),
    "}),",
    ...writing.plan.does.flatMap((done) => getDoneLines(writing, done)),
    ...writing.plan.asked.map(
      (shown) => `${toCamelCase(shown.name)}: () => ${getShownValue(writing, shown)},`,
    ),
    "};",
    "}",
  ];
  const { reported } = writing.plan;
  const code = [
    ...getReaderBlocks(writing),
    ...getFlatReaderBlocks(game, writing.plan, writing.getTypeName),
    ...(reported === null ? [] : getEventReaderBlocks(game, reported, writing.getTypeName)),
    getShapeLines(writing),
    engine,
  ].map((lines) => lines.join("\n"));
  const imports = getImportLines(writing, code.join("\n"));
  return [imports.join("\n"), ...code].join("\n\n").concat("\n");
}
