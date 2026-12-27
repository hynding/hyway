import type { HywayLanguage } from "../HywayLanguage.js";

/** hyway's built-in types, as `languages/hyway/maps` spells them; the maps are not read yet. */
export const builtInTypes: Readonly<Record<HywayLanguage, Readonly<Record<string, string>>>> = {
  typescript: {
    number: "number",
    integer: "number",
    count: "number",
    "yes or no": "boolean",
    text: "string",
  },
  rust: {
    number: "f64",
    integer: "i64",
    count: "usize",
    "yes or no": "bool",
    text: "String",
  },
};
