import { getTopLevelParts } from "./getTopLevelParts.js";

/** The name of a type parameter, whatever is asked of it (`Key: Eq + Hash`, `Key extends object`). */
const PARAMETER_NAME = /^\w+/;
/** What a wrapping's `<item>`, or any word in such brackets, is called in every language. */
const ANY_TYPE = "T";

/** `code` with each of the type `parameters` of its function (`Node, Step`) called `T`. */
export const getWithAnyType = (code: string, parameters: string): string =>
  getTopLevelParts(parameters, ",")
    .map((parameter) => PARAMETER_NAME.exec(parameter.trim())?.[0] ?? ANY_TYPE)
    .reduce(
      (written, name) => written.replaceAll(new RegExp(String.raw`\b${name}\b`, "g"), ANY_TYPE),
      code,
    );
