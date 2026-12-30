import { toCamelCase } from "../../patterns/naming-conventions/toCamelCase.js";
import { typeNames } from "../writing/typeNames.js";
import { getBracketed } from "./getBracketed.js";
import { getTopLevelParts } from "./getTopLevelParts.js";
import { getWithAnyType } from "./getWithAnyType.js";
import type { HywayDialect } from "./HywayDialect.js";
import type { HywaySignature } from "./HywaySignature.js";

const READONLY = /\breadonly /g;
/** A list the function only goes through, whatever holds it. */
const LIST_LIKE = /\b(?:ArrayLike|Iterable)<([^<>]+)>/g;
/** Brackets around a type that is one word or a list of one, which a list of it does not need. */
const NEEDLESS_BRACKETS = /\((\w+(?:\[\])*)\)\[\]/g;
/** A type that may be the name of another. */
const ONE_WORD = /^\w+$/;
const WORD = /"([^"]+)"/g;
/** What stands for any type where the function gives nothing of it back. */
const UNKNOWN = /\bunknown\b/g;
/** A default that says its input's type, which strict TypeScript then leaves out. */
const NUMBER = /^-?\d[\d_.]*$/;

const getPlainType = (type: string): string =>
  type
    .replace(READONLY, "")
    .replace(UNKNOWN, "T")
    .replace(LIST_LIKE, "$1[]")
    .replace(NEEDLESS_BRACKETS, "$1[]");

/** The type that `type` stands for: the one an alias of the same file gives it, without brackets around it all. */
const getMeantType = (type: string, code: string): string => {
  const alias = ONE_WORD.test(type) ? new RegExp(String.raw`\btype ${type} = ([^;]+);`) : null;
  const [, meant = type] = alias?.exec(code) ?? [];
  const bracketed = getBracketed(meant);
  const bare = bracketed?.rest === "" && meant.startsWith("(") ? bracketed.inside : meant;
  const [taken = "", ...provides] = getTopLevelParts(bare, "=>");
  if (provides.length === 0) return bare;
  const inputs = getTopLevelParts(taken.slice(1, -1), ",").map(
    (input) => getTopLevelParts(input, ":").at(-1) ?? "",
  );
  return `(${inputs.join(", ")}) => ${provides.join(" => ")}`;
};

const getInput = (text: string, code: string): HywaySignature["inputs"][number] => {
  const [declared = "", value = ""] = getTopLevelParts(text, " = ");
  const valueType = NUMBER.test(value) ? "number" : "";
  const [name = "", type = valueType] = getTopLevelParts(declared, ":");
  return { name: name.startsWith("{") ? null : name, type: getMeantType(type, code) };
};

/** What follows the name of the function `name` where it is declared, and what ends its type. */
const findDeclared = (code: string, name: string): { rest: string; end: string } | null => {
  const found = new RegExp(String.raw`\bexport (const ${name} = |function ${name}\b)`).exec(code);
  if (found === null) return null;
  const rest = code.slice(found.index + found[0].length);
  return { rest, end: found[0].includes("function") ? "{" : "=>" };
};

const findSignature = (code: string, name: string): HywaySignature | null => {
  const declared = findDeclared(code, name);
  if (declared === null) return null;
  const { rest, end } = declared;
  const generic = rest.startsWith("<") ? getBracketed(rest) : null;
  const signature = generic === null ? rest : getWithAnyType(generic.rest, generic.inside);
  const taken = getBracketed(signature);
  if (taken?.rest.startsWith(":") !== true) return null;
  // The first of several ways to call a function has no body: its declaration ends in `;`.
  const [first = ""] = getTopLevelParts(taken.rest.slice(1), ";");
  const [provides = ""] = getTopLevelParts(first, end);
  const inputs = getTopLevelParts(taken.inside, ",").filter((input) => input !== "");
  return {
    inputs: inputs.map((input) => getInput(input, code)),
    provides: getPlainType(getMeantType(provides, code)),
  };
};

const findFields = (code: string, name: string): string[] | null => {
  const [, body] = new RegExp(String.raw`\bexport interface ${name} \{([^}]*)\}`).exec(code) ?? [];
  if (body === undefined) return null;
  const fields = body.split(";").map((field) => getPlainType(field.trim()));
  return fields.filter((field) => field !== "");
};

const findWords = (code: string, name: string): string[] | null => {
  const [, words] = new RegExp(String.raw`\bexport type ${name} = ([^;]*);`).exec(code) ?? [];
  if (words === undefined) return null;
  return [...words.matchAll(WORD)].map(([, word = ""]) => word);
};

/** How TypeScript declares what `hyway/core` exports. */
export const typeScriptDialect: HywayDialect = {
  getInputName: (name, type) => {
    if (!typeNames.isRule(type)) return toCamelCase(name);
    const isQuestion = typeNames.getRule(type).provides === typeNames.yesOrNo;
    return toCamelCase(`${isQuestion ? "is" : "get"} ${name}`);
  },
  getRuleType: (taken, provides) => `(${taken.join(", ")}) => ${provides}`,
  getPlainInputType: getPlainType,
  getFieldText: (name, type) => `${toCamelCase(name)}: ${type}`,
  getWordText: (word) => toCamelCase(word.name),
  findSignature,
  findFields,
  findWords,
};
