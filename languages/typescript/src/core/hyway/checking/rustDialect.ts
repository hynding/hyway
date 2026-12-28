import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";
import { typeNames } from "../writing/typeNames.js";
import { getBracketed } from "./getBracketed.js";
import { getTopLevelParts } from "./getTopLevelParts.js";
import { getWithAnyType } from "./getWithAnyType.js";
import type { HywayDialect } from "./HywayDialect.js";
import type { HywaySignature } from "./HywaySignature.js";

const LIFETIME = /'\w+ /g;
const MUTABLE = /^mut /;
/** A borrow of something that is only read. */
const BORROW = /^&(?!mut )/;
const SLICE = /^\[(.+)\]$/;
const DEQUE = /^VecDeque</;
/** The two traits of a function that changes something, or runs once, when it is called. */
const FUNCTION_TRAIT = /\bFn(?:Mut|Once)\b/;
/** What the injected random is called in Rust, whose generators are `Rng`s. */
const RANDOM_NAMES: Readonly<Record<string, string>> = { random: "rng" };

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

const getInput = (text: string): HywaySignature["inputs"][number] => {
  const [name = "", type = ""] = getTopLevelParts(text, ": ");
  return { name: name.replace(MUTABLE, ""), type };
};

const findSignature = (source: string, name: string): HywaySignature | null => {
  const code = source.replace(LIFETIME, "");
  const found = new RegExp(String.raw`\bpub fn ${name}\b`).exec(code);
  if (found === null) return null;
  const rest = code.slice(found.index + found[0].length);
  const generic = rest.startsWith("<") ? getBracketed(rest) : null;
  const signature = generic === null ? rest : getWithAnyType(generic.rest, generic.inside);
  const taken = getBracketed(signature);
  if (taken === null) return null;
  const [declared = ""] = getTopLevelParts(taken.rest, "{");
  const [provides = ""] = getTopLevelParts(declared.replace(/^ ?-> /, ""), " where ");
  const inputs = getTopLevelParts(taken.inside, ",").filter((input) => input !== "");
  return { inputs: inputs.map(getInput), provides };
};

/** The parts between the braces of the `keyword` that declares `name`. */
const findParts = (code: string, keyword: string, name: string): string[] | null => {
  const found = new RegExp(String.raw`\bpub ${keyword} ${name} (?=\{)`).exec(code);
  if (found === null) return null;
  const body = getBracketed(code.slice(found.index + found[0].length))?.inside ?? "";
  return getTopLevelParts(body, ",").filter((part) => part !== "");
};

/** How Rust declares what `hyway-core` exports. */
export const rustDialect: HywayDialect = {
  getInputName: (name, type) => {
    const isQuestion =
      typeNames.isRule(type) && typeNames.getRule(type).provides === typeNames.yesOrNo;
    return RANDOM_NAMES[type] ?? toSnakeCase(isQuestion ? `is ${name}` : name);
  },
  getRuleType: (taken, provides) => `impl Fn(${taken.join(", ")}) -> ${provides}`,
  getPlainInputType: (type) =>
    type
      .replace(BORROW, "")
      .replace(SLICE, "Vec<$1>")
      .replace(DEQUE, "Vec<")
      .replace(FUNCTION_TRAIT, "Fn"),
  getFieldText: (name, type) => `${toSnakeCase(name)}: ${type}`,
  getWordText: (word) => word.keys.rust ?? toPascalCase(word.name),
  findSignature,
  findFields: (code, name) =>
    findParts(code, "struct", name)?.map((field) => field.replace(/^pub /, "")) ?? null,
  findWords: (code, name) => findParts(code, "enum", name),
};
