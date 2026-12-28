import { getUsedImports } from "../getUsedImports.js";
import type { HywayGame } from "../HywayGame.js";
import { RustExpressions } from "../RustExpressions.js";
import { getGameScope } from "../steps/getGameScope.js";
import { getGameTypeNames } from "../steps/getGameTypeNames.js";
import { getRustUseLine } from "../steps/getRustUseLine.js";
import { typeNames } from "../typeNames.js";
import { getCarriedTypes } from "./getCarriedTypes.js";
import { getEnginePlan } from "./getEnginePlan.js";
import { getGameClassName } from "./getGameClassName.js";
import type { HywayEnginePlan } from "./HywayEnginePlan.js";
import { RustBindingDoes } from "./RustBindingDoes.js";
import { RustBindingEvents } from "./RustBindingEvents.js";
import { RustBindingShows } from "./RustBindingShows.js";
import { RustFlatValues } from "./RustFlatValues.js";

const LANGUAGE = "rust";
const STATE_PATH = "self.state";
const OPTIONS_PATH = "self.options";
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

const getOptionType = ({ game, expressions }: Writing, name: string, type: string): string =>
  type === typeNames.yesOrNo ? "bool" : expressions.numbers.getMember(game.options, name);

/** The lints the constructor's flat inputs set off, which nothing but a flat API excuses. */
const getExpectLines = (writing: Writing, inputs: number): string[] => {
  const isFlagged = writing.plan.options.some((option) => option.type === typeNames.yesOrNo);
  const lints = [
    ...(inputs > MOST_INPUTS ? ["clippy::too_many_arguments"] : []),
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

/** The game's random made from the host's seed, in the number type its export takes. */
const getSeededLines = ({ plan, expressions }: Writing): string[] => {
  const [seed] = plan.seeded?.inputs ?? [];
  if (plan.seeded === null || seed === undefined) return [];
  expressions.numbers.locals.set(seed.name, SEED_TYPE);
  const { phrase } = plan.seeded;
  const inputs = [{ kind: "name", name: seed.name }] as const;
  const made = expressions.getValue({ kind: "call", phrase, inputs, rules: [] }, "");
  return [`let mut rng = ${made};`];
};

const getConstructorLines = (writing: Writing, does: RustBindingDoes): string[] => {
  const { game, plan, expressions } = writing;
  const [seed] = plan.seeded?.inputs ?? [];
  const names = plan.options.map((option) => toSnakeCase(option.name));
  const inputs = [
    ...(seed === undefined ? [] : [`${toSnakeCase(seed.name)}: ${SEED_TYPE}`]),
    ...plan.options.map(
      (option) =>
        `${toSnakeCase(option.name)}: ${getOptionType(writing, option.name, option.type)}`,
    ),
  ];
  const options = expressions.getTypeName(game.options.phrase);
  const isWhole = names.length === game.options.fields.length;
  const rest = isWhole ? [] : [`..${options}::default()`];
  return [
    "#[wasm_bindgen(constructor)]",
    "#[must_use]",
    `pub fn new(${inputs.join(", ")}) -> Game {`,
    names.length === 0
      ? `let options = ${options}::default();`
      : `let options = ${options} { ${[...names, ...rest].join(", ")} };`,
    ...getSeededLines(writing),
    ...does.getStartLines(plan.start, ""),
    `Game { state, ${seed === undefined ? "" : "rng, "}options }`,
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

/** The class JavaScript sees: the game, its random if it draws, and the options it started from. */
const getHolderLines = ({ game, plan, expressions }: Writing, className: string): string[] => [
  `#[wasm_bindgen(js_name = ${className})]`,
  "pub struct Game {",
  `state: ${expressions.getTypeName(game.state.phrase)},`,
  ...(plan.seeded === null ? [] : [`rng: ${plan.seeded.wraps[LANGUAGE]?.name ?? ""},`]),
  `options: ${expressions.getTypeName(game.options.phrase)},`,
  "}",
];

/** The choices whose words a host gives, each once. */
const getChoiceTypes = ({ does }: HywayEnginePlan): string[] => {
  const words = does.flatMap((done) => done.inputs).filter((input) => input.kind === "choice");
  return [...new Set(words.map((input) => input.type))];
};

/**
 * A game's Rust bindings for WebAssembly: a class that holds a game, its options and its
 * random, with a method for each value its engine shows and each thing it does, and the
 * functions that flatten the events it reports.
 */
export function getRustBindingsCode(game: HywayGame): string {
  const plan = getEnginePlan(game);
  const scope = getGameScope(game);
  // The seed is a name of the constructor, so the call that makes the random can read it.
  for (const seed of plan.seeded?.inputs ?? []) scope.locals.set(seed.name, seed.type);
  const expressions = new RustExpressions(scope, STATE_PATH, OPTIONS_PATH);
  const writing: Writing = { game, plan, expressions };
  const flat = new RustFlatValues(game, expressions);
  const shows = new RustBindingShows(game, expressions, flat);
  const does = new RustBindingDoes(game, expressions);
  const className = getGameClassName(game.file.title);
  const readers = getChoiceTypes(plan).map((type) => does.getReaderLines(type));
  const methods = [
    getConstructorLines(writing, does),
    ...plan.shows.map((shown) => shows.getLines(shown)),
    ...plan.does.map((done) => does.getLines(done)),
    ...plan.asked.map((shown) => shows.getLines(shown)),
  ];
  const { reported } = plan;
  const body = [
    ...readers,
    ...getCarriedTypes(game, plan).map((item) => flat.getTypeLines(item)),
    ...(reported === null ? [] : new RustBindingEvents(expressions, flat).getBlocks(reported)),
    getHolderLines(writing, className),
    [
      `#[wasm_bindgen(js_class = ${className})]`,
      "impl Game {",
      methods.map((lines) => lines.join("\n")).join("\n\n"),
      "}",
    ],
  ];
  const code = body.flat().join("\n");
  const inputs = plan.options.length + (plan.seeded === null ? 0 : 1);
  const head = [...DESCRIPTION, ...getExpectLines(writing, inputs)];
  return [head, ...getUseBlocks(writing, code), ...body]
    .filter((block) => block.length > 0)
    .map((block) => block.join("\n"))
    .join("\n\n")
    .concat("\n");
}
