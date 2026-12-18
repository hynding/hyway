const EXPONENT_WITHOUT_POINT = /^[-+]?[0-9]+e/;

/** A number written as YAML: integers as they are, floats so they read back as floats (`.inf`, `-0.0`, `1.e+21`). */
export function getNumberText(value: number): string {
  if (Number.isNaN(value)) return ".nan";
  if (value === Infinity) return ".inf";
  if (value === -Infinity) return "-.inf";
  if (Object.is(value, -0)) return "-0.0";
  const text = String(value);
  return EXPONENT_WITHOUT_POINT.test(text) ? text.replace("e", ".e") : text;
}
