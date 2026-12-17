const FLOAT =
  /^(?:[-+]?[0-9]+(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?|[-+]?\.[0-9]+(?:[eE][-+]?[0-9]+)?|[-+]?\.(?:inf|Inf|INF)|\.(?:nan|NaN|NAN))$/;

/** The number `text` spells as a float (including .inf and .nan), or undefined when it overflows. */
export function getFloatScalar(text: string): number | undefined {
  if (!FLOAT.test(text)) return undefined;
  const lower = text.toLowerCase();
  const sign = lower.startsWith("-") ? -1 : 1;
  const unsigned = lower.startsWith("-") || lower.startsWith("+") ? lower.slice(1) : lower;
  if (unsigned === ".inf") return sign * Infinity;
  if (unsigned === ".nan") return NaN;
  const value = sign * parseFloat(unsigned);
  return Number.isFinite(value) ? value : undefined;
}
