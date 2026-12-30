/** Prettier's print width in this repository. */
const MAX_LINE_LENGTH = 100;
const INDENT = "  ";

/** `head statement` on one line when that is all there is and it fits; a block for more or longer. */
export function getTypeScriptBlock(
  head: string,
  statements: readonly string[],
  depth: number,
): string[] {
  const indent = INDENT.repeat(depth);
  const [statement = ""] = statements;
  const line = `${indent}${head} ${statement}`;
  if (statements.length === 1 && line.length <= MAX_LINE_LENGTH) return [line];
  return [
    `${indent}${head} {`,
    ...statements.map((inner) => `${indent}${INDENT}${inner}`),
    `${indent}}`,
  ];
}
