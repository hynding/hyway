// Text that some YAML reader (1.1 or 1.2) would load as something other than a string,
// so a string with this text must be quoted. Mirrors js-yaml's dump schema.

const NULLS = ["", "~", "null", "Null", "NULL"];
const BOOLEANS = [
  "true",
  "True",
  "TRUE",
  "false",
  "False",
  "FALSE",
  "y",
  "Y",
  "yes",
  "Yes",
  "YES",
  "n",
  "N",
  "no",
  "No",
  "NO",
  "on",
  "On",
  "ON",
  "off",
  "Off",
  "OFF",
];
const PATTERNS = [
  /^(?:[-+]?0b[0-1_]+|[-+]?0[0-7_]+|[-+]?0x[0-9a-fA-F_]+|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+|[-+]?(?:0|[1-9][0-9_]*))$/,
  /^(?:0o[0-7]+|0x[0-9a-fA-F]+|[-+]?[0-9]+)$/,
  /^(?:[-+]?(?:(?:[0-9][0-9_]*)?\.[0-9_]*)(?:[eE][-+][0-9]+)?|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*|[-+]?\.(?:inf|Inf|INF)|\.(?:nan|NaN|NAN))$/,
  /^(?:[-+]?[0-9]+(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\.(?:inf|Inf|INF)|\.(?:nan|NaN|NAN))$/,
  /^[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]$/,
  /^[0-9][0-9][0-9][0-9]-[0-9][0-9]?-[0-9][0-9]?(?:[Tt]|[ \t]+)[0-9][0-9]?:[0-9][0-9]:[0-9][0-9](?:\.[0-9]*)?(?:[ \t]*(?:Z|[-+][0-9][0-9]?(?::[0-9][0-9])?))?$/,
  /^<<$/,
];

/** Whether `text` reads as null, a boolean, a number, a timestamp or a merge key in YAML 1.1 or 1.2. */
export function isImplicitScalar(text: string): boolean {
  return (
    NULLS.includes(text) ||
    BOOLEANS.includes(text) ||
    PATTERNS.some((pattern) => pattern.test(text))
  );
}
