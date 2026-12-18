import type { JsonValue } from "../json/JsonValue.js";
import { YamlParser } from "./parsing/YamlParser.js";

/**
 * The value of a single YAML document, read with the YAML 1.2 core schema like js-yaml's `load`.
 * Pass a type guard to check the document's shape and get that type back:
 * `getParsedYaml(text, isConfig)` returns a `Config`, or throws a TypeError when the guard says no.
 * Throws a YamlError (a SyntaxError) when the text is not one valid document.
 */
export function getParsedYaml(text: string): JsonValue;
export function getParsedYaml<Expected>(
  text: string,
  isExpected: (value: unknown) => value is Expected,
): Expected;
export function getParsedYaml(text: string, isExpected?: (value: unknown) => boolean): unknown {
  if (typeof text !== "string") throw new TypeError("yaml must be a string");
  const value = new YamlParser(text).readSingleDocument();
  if (isExpected !== undefined && !isExpected(value)) {
    throw new TypeError("the yaml does not have the expected shape");
  }
  return value;
}
