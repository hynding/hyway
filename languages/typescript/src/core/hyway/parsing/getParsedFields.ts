import type { JsonValue } from "../../data-formats/json/JsonValue.js";
import { getParsedYaml } from "../../data-formats/yaml/getParsedYaml.js";
import type { HywayField } from "../HywayField.js";

/** A field that is its name alone (`status`), at any depth, which stands for `status: status`. */
const BARE_NAME = /^( *)([a-z][^:]*)$/;

const getObjectEntries = (value: JsonValue): [string, JsonValue][] =>
  typeof value === "object" && value !== null && !Array.isArray(value) ? Object.entries(value) : [];

const getField = (name: string, value: JsonValue): HywayField => {
  if (typeof value === "string") return { name, type: value, keys: {}, fields: [] };
  const entries = getObjectEntries(value);
  const keys = Object.fromEntries(
    entries.flatMap(([key, entry]) => (typeof entry === "object" ? [] : [[key, String(entry)]])),
  );
  const fields = entries.map(([key, entry]) => getField(key, entry));
  return { name, type: keys.type ?? "", keys, fields };
};

/** Reads a block of fields or choice words: `name: type`, a bare name, or a name with keys of its own. */
export function getParsedFields(text: string): HywayField[] {
  const yaml = text
    .split("\n")
    .map((line) => line.replace(BARE_NAME, "$1$2: $2"))
    .join("\n");
  return getObjectEntries(getParsedYaml(yaml)).map(([name, value]) => getField(name, value));
}
