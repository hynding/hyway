/**
 * Everything a language's map says, by its section. A `{name}` in a key stands for code that
 * is already written, and what the map says for the key puts it in its place.
 */
export const hywayMapKeys = {
  naming: ["function", "predicate", "transition", "creation", "type", "constant"],
  types: ["number", "integer", "count", "yes or no", "text", "list of {item}", "{type} or nothing"],
  values: ["yes", "no", "nothing"],
  operations: [
    "smaller of {a} and {b}",
    "larger of {a} and {b}",
    "{a} divided down by {b}",
    "{a} modulo {b}",
    "{value} is nothing",
    "{value} is not nothing",
    "{list} is empty",
    "{list} is not empty",
  ],
} as const;
