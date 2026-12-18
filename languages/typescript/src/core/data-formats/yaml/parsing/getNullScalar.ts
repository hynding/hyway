const NULL_TEXTS = ["", "~", "null", "Null", "NULL"];

/** null when `text` is a YAML null, otherwise undefined. */
export function getNullScalar(text: string): null | undefined {
  return NULL_TEXTS.includes(text) ? null : undefined;
}
