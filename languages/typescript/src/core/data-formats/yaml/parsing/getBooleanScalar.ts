const TRUE_TEXTS = ["true", "True", "TRUE"];
const FALSE_TEXTS = ["false", "False", "FALSE"];

/** The boolean `text` spells, or undefined. */
export function getBooleanScalar(text: string): boolean | undefined {
  if (TRUE_TEXTS.includes(text)) return true;
  if (FALSE_TEXTS.includes(text)) return false;
  return undefined;
}
