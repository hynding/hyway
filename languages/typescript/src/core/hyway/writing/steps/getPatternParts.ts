const NAME = /[a-z][a-z ]*/gi;

/**
 * The field names of a written pattern and what stands between them: `x,y` is `x` and `y`
 * parted by a comma. Throws a RangeError for a pattern whose fields are not all parted by
 * the same text, or that has only one.
 */
export function getPatternParts(pattern: string): { names: string[]; separator: string } {
  const names = pattern.match(NAME) ?? [];
  const separators = new Set(pattern.split(NAME).slice(1, -1));
  const [separator = ""] = separators;
  if (separators.size !== 1 || separator === "") {
    throw new RangeError(`hyway cannot read values written "${pattern}" yet`);
  }
  return { names, separator };
}
