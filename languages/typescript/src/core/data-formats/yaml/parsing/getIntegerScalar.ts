const EXPLICIT_INTEGER = /^(?:[-+]?0b[0-1]+|[-+]?0o[0-7]+|[-+]?0x[0-9a-fA-F]+|[-+]?[0-9]+)$/;
const OCTAL_RADIX = 8;
const DECIMAL_RADIX = 10;
const HEXADECIMAL_RADIX = 16;
const INTEGER_RADIXES: ReadonlyMap<string, number> = new Map([
  ["0b", 2],
  ["0o", OCTAL_RADIX],
  ["0x", HEXADECIMAL_RADIX],
]);
const PREFIX_LENGTH = 2;

/** The finite integer `text` spells in the given pattern (any `!!int` by default), or undefined. */
export function getIntegerScalar(
  text: string,
  pattern: RegExp = EXPLICIT_INTEGER,
): number | undefined {
  if (!pattern.test(text)) return undefined;
  const sign = text.startsWith("-") ? -1 : 1;
  const unsigned = text.startsWith("-") || text.startsWith("+") ? text.slice(1) : text;
  const radix = INTEGER_RADIXES.get(unsigned.slice(0, PREFIX_LENGTH));
  const value =
    radix === undefined
      ? sign * parseInt(unsigned, DECIMAL_RADIX)
      : sign * parseInt(unsigned.slice(PREFIX_LENGTH), radix);
  return Number.isFinite(value) ? value : undefined;
}
