import { getUsedImports } from "../getUsedImports.js";
import type { HywayGame } from "../HywayGame.js";
import { RustExpressions } from "../RustExpressions.js";
import { getGameScope } from "../steps/getGameScope.js";
import { getGameTypeNames } from "../steps/getGameTypeNames.js";
import { getRustUseLine } from "../steps/getRustUseLine.js";
import { typeNames } from "../typeNames.js";
import { getCarriedTypes } from "./getCarriedTypes.js";
import { getEnginePlan } from "./getEnginePlan.js";
import { getFlatInputs } from "./getFlatInputs.js";
import { getGameClassName } from "./getGameClassName.js";
import { getRustTakenOption } from "./getRustTakenOption.js";
import type { HywayEnginePlan } from "./HywayEnginePlan.js";
import { RustBindingDoes } from "./RustBindingDoes.js";
import { RustBindingEvents } from "./RustBindingEvents.js";
import { RustBindingShows } from "./RustBindingShows.js";
import { RustFlatValues } from "./RustFlatValues.js";

const LANGUAGE = "rust";
const STATE_PATH = "self.state";
const OPTIONS_PATH = "self.options";
/** What the class calls the random it draws from and the options it was started with. */
const RANDOM = "rng";
const OPTIONS = "options";
/** The type a host's seed comes in: a JavaScript number that is a whole one. */
const SEED_TYPE = "u32";
/** The most inputs a function takes before Clippy asks for a struct (`clippy.toml`). */
const MOST_INPUTS = 3;
const DESCRIPTION = [
  "//! WebAssembly bindings (`--features wasm`). Exposes a flat, JS-friendly API:",
  "//! typed arrays and strings instead of nested structs.",
];

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

/** What the game's own values are called and how they are written, for every part below. */
interface Writing {
  readonly game: HywayGame;
  readonly plan: HywayEnginePlan;
  readonly expressions: RustExpressions;
}

/** The lints flat inputs set off, which nothing but a flat API excuses. */
const getExpectLines = ({ plan }: Writing): string[] => {
  const isFlagged = plan.options.some((option) => option.type === typeNames.yesOrNo);
  const inputs = [
    plan.options.length + (plan.seeded === null ? 0 : 1),
    // A method also takes the game itself.
    ...plan.does.map((done) => getFlatInputs(done).length + 1),
  ];
  const lints = [
    ...(Math.max(...inputs) > MOST_INPUTS ? ["clippy::too_many_arguments"] : []),
    ...(isFlagged ? ["clippy::fn_params_excessive_bools"] : []),
  ];
  if (lints.length === 0) return [];
  return [
    "#![expect(",
    ...lints.map((lint) => `${lint},`),
    'reason = "wasm-bindgen exports take flat values, not an options struct"',
    ")]",
  ];
};

/**
 * The game's random made from the host's seed, in the number type its export takes, for the
 * lines that start a game: one that draws from it needs it to change.
 */
const getSeededLines = ({ plan, expressions }: Writing, start: readonly string[]): string[] => {
  const [seed] = plan.seeded?.inputs ?? [];
  if (plan.seeded === null || seed === undefined) return [];
  expressions.numbers.locals.set(seed.name, SEED_TYPE);
  const { phrase } = plan.seeded;
  const inputs = [{ kind: "name", name: seed.name }] as const;
  const made = expressions.getValue({ kind: "call", phrase, inputs, rules: [] }, "");
  const isDrawn = start.some((line) => line.includes(`&mut ${RANDOM}`));
  return [`let ${isDrawn ? "mut " : ""}${RANDOM} = ${made};`];
};

/** What the class holds beside the state, each only if one of its methods reads it. */
const getHeldNames = (methods: readonly string[][]): string[] => {
  const code = methods.flat().join("\n");
  return [RANDOM, OPTIONS].filter((name) => code.includes(`self.${name}`));
};

const getConstructorLines = (
  writing: Writing,
  does: RustBindingDoes,
  held: readonly string[],
): string[] => {
  const { game, plan, expressions } = writing;
  const [seed] = plan.seeded?.inputs ?? [];
  const taken = plan.options.map((option) => ({
    name: toSnakeCase(option.name),
    ...getRustTakenOption(game, expressions, option),
  }));
  const names = taken.map(({ name }) => name);
  const inputs = [
    ...(seed === undefined ? [] : [`${toSnakeCase(seed.name)}: ${SEED_TYPE}`]),
    ...taken.map(({ name, type }) => `${name}: ${type}`),
  ];
  const options = expressions.getTypeName(game.options.phrase);
  const isWhole = names.length === game.options.fields.length;
  const rest = isWhole ? [] : [`..${options}::default()`];
  const start = does.getStartLines(plan.start, { path: "", isKeeping: held.includes(OPTIONS) });
  return [
    "#[wasm_bindgen(constructor)]",
    "#[must_use]",
    `pub fn new(${inputs.join(", ")}) -> Game {`,
    ...taken.flatMap(({ reading }) => reading),
    names.length === 0
      ? `let options = ${options}::default();`
      : `let options = ${options} { ${[...names, ...rest].join(", ")} };`,
    ...getSeededLines(writing, start),
    ...start,
    `Game { ${["state", ...held].join(", ")} }`,
    "}",
  ];
};

const getUseBlocks = (writing: Writing, code: string): string[][] => {
  const { game, expressions } = writing;
  const getTypeName = (phrase: string): string => expressions.getTypeName(phrase);
  const exports = getUsedImports(game, code, getTypeName).filter((used) => !used.isType);
  const modules = [...new Set(exports.map((used) => used.module))].sort();
  return [
    [
      ...modules.flatMap((module) =>
        getRustUseLine(
          module,
          exports.filter((used) => used.module === module).map((used) => used.name),
        ),
      ),
      "use wasm_bindgen::prelude::*;",
    ],
    getRustUseLine("crate", getGameTypeNames(game, code, getTypeName)),
  ];
};

/** The class JavaScript sees: the game, with the random and the options its methods read. */
const getHolderLines = (
  { game, plan, expressions }: Writing,
  className: string,
  held: readonly string[],
): string[] => {
  const types: Readonly<Record<string, string>> = {
    [RANDOM]: plan.seeded?.wraps[LANGUAGE]?.name ?? "",
    [OPTIONS]: expressions.getTypeName(game.options.phrase),
  };
  return [
    `#[wasm_bindgen(js_name = ${className})]`,
    "pub struct Game {",
    `state: ${expressions.getTypeName(game.state.phrase)},`,
    ...held.map((name) => `${name}: ${types[name] ?? ""},`),
    "}",
  ];
};

/** The choices whose words a host gives, each once. */
const getChoiceTypes = ({ options, does }: HywayEnginePlan): string[] => {
  const listed = options.filter(({ type }) => typeNames.isList(type));
  const words = does.flatMap((done) => done.inputs).filter((input) => input.kind === "choice");
  return [...new Set([...listed, ...words].map(({ type }) => typeNames.getItem(type)))];
};

const getExpressions = (game: HywayGame, plan: HywayEnginePlan): RustExpressions => {
  const scope = getGameScope(game);
  // The seed is a name of the constructor, so the call that makes the random can read it.
  for (const seed of plan.seeded?.inputs ?? []) scope.locals.set(seed.name, seed.type);
  return new RustExpressions(scope, STATE_PATH, OPTIONS_PATH);
};

/**
 * A game's Rust bindings for WebAssembly: a class that holds a game, its options and its
 * random, with a method for each value its engine shows and each thing it does, and the
 * functions that flatten the events it reports.
 */
export function getRustBindingsCode(game: HywayGame): string {
  const plan = getEnginePlan(game);
  const expressions = getExpressions(game, plan);
  const writing: Writing = { game, plan, expressions };
  const flat = new RustFlatValues(game, expressions);
  const shows = new RustBindingShows(game, expressions, flat);
  const does = new RustBindingDoes(game, expressions);
  const className = getGameClassName(game.file.title);
  const readers = getChoiceTypes(plan).map((type) => does.getReaderLines(type));
  const methods = [
    ...plan.shows.map((shown) => shows.getLines(shown)),
    ...plan.does.map((done) => does.getLines(done)),
    ...plan.asked.map((shown) => shows.getLines(shown)),
  ];
  const { reported } = plan;
  const held = getHeldNames(methods);
  const members = [getConstructorLines(writing, does, held), ...methods];
  const blocks = [
    ...readers,
    ...getCarriedTypes(game, plan).map((item) => flat.getTypeLines(item)),
    ...(reported === null ? [] : new RustBindingEvents(expressions, flat).getBlocks(reported)),
    getHolderLines(writing, className, held),
    [
      `#[wasm_bindgen(js_class = ${className})]`,
      "impl Game {",
      members.map((lines) => lines.join("\n")).join("\n\n"),
      "}",
    ],
  ];
  const body = [...flat.getSharedBlocks(blocks.flat().join("\n")), ...blocks];
  const code = body.flat().join("\n");
  const head = [...DESCRIPTION, ...getExpectLines(writing)];
  return [head, ...getUseBlocks(writing, code), ...body]
    .filter((block) => block.length > 0)
    .map((block) => block.join("\n"))
    .join("\n\n")
    .concat("\n");
}
