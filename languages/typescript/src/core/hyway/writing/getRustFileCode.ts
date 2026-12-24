import { getScope } from "./getScope.js";
import { getUsedImports } from "./getUsedImports.js";
import { getWrittenItems } from "./getWrittenItems.js";
import type { HywayGame } from "./HywayGame.js";
import type { HywayImport } from "./HywayImport.js";
import { RustExpressions } from "./RustExpressions.js";
import { RustTypes } from "./RustTypes.js";
import { RustWriter } from "./RustWriter.js";

const SELF = "self";
/** The standard library's collections a field may be kept in, each brought in when it is named. */
const COLLECTIONS = ["VecDeque"];

const getSpecifier = (used: HywayImport): string =>
  used.name === used.local ? used.name : `${used.name} as ${used.local}`;

/** One `use` line per module the uses come from, in the order of the modules. */
const getUseLines = (uses: readonly HywayImport[], keyword: string): string[] =>
  [...new Set(uses.map((used) => used.module))].sort().map((module) => {
    const names = uses.filter((used) => used.module === module).map(getSpecifier);
    const [only = ""] = names;
    return `${keyword} ${module}::${names.length === 1 ? only : `{${names.join(", ")}}`};`;
  });

/** A module built only with a feature, for each feature the layout names. */
const getFeatureLines = (game: HywayGame): string[] =>
  Object.entries(game.features).flatMap(([feature, module]) => [
    `#[cfg(feature = "${feature}")]`,
    `pub mod ${module};`,
  ]);

/**
 * A game's whole Rust module: its description, its feature modules, what it uses and hands
 * on, the types its game file defines, and every item of its topics as a method of the state.
 */
export function getRustFileCode(game: HywayGame): string {
  const { state, options, items, names } = game;
  const scope = { item: state, state, options, items, names, locals: new Map<string, string>() };
  const expressions = new RustExpressions(scope, SELF, SELF);
  const types = new RustTypes(game, expressions).getBlocks();
  const methods = getWrittenItems(game, (phrase) =>
    new RustWriter(getScope(game, phrase)).writeItem(),
  );
  const implementation = [
    `impl ${expressions.getTypeName(state.phrase)} {`,
    methods.join("\n\n"),
    "}",
  ];
  const written = [...types, implementation];
  const code = written.map((block) => block.join("\n")).join("\n\n");
  const uses = getUsedImports(game, code, (phrase) => expressions.getTypeName(phrase));
  const collections = COLLECTIONS.filter((name) => new RegExp(String.raw`\b${name}\b`).test(code));
  return [
    game.file.description.map((line) => `//! ${line}`),
    getFeatureLines(game),
    collections.map((name) => `use std::collections::${name};`),
    getUseLines(
      uses.filter((used) => !used.isType),
      "use",
    ),
    getUseLines(
      uses.filter((used) => used.isType),
      "pub use",
    ),
    ...written,
  ]
    .filter((block) => block.length > 0)
    .map((block) => block.join("\n"))
    .join("\n\n")
    .concat("\n");
}
