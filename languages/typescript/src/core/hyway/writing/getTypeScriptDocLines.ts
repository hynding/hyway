/** Prettier's print width in this repository. */
const MAX_LINE_LENGTH = 100;

/**
 * A description as a TypeScript doc comment, each line after `indent`: nothing for no
 * description, one line when it is one line that fits, and a block otherwise.
 */
export function getTypeScriptDocLines(description: readonly string[], indent: string): string[] {
  const [line = ""] = description;
  const short = `${indent}/** ${line} */`;
  if (description.length === 0) return [];
  if (description.length === 1 && short.length <= MAX_LINE_LENGTH) return [short];
  return [`${indent}/**`, ...description.map((text) => `${indent} * ${text}`), `${indent} */`];
}
