/** A number turned into a type that may not hold it. */
const FITTING = /::try_from\(.*\.expect\("the number fits/;
const SECTION = ["# Panics", "", "When a number does not fit in the type it is turned into."];

/**
 * The `# Panics` section of a Rust method's documentation, as doc comment lines that follow
 * its `description`: empty unless one of the method's `lines` turns a number into a type that
 * may not hold it.
 */
export function getRustPanicsSection(
  lines: readonly string[],
  description: readonly string[],
): string[] {
  if (!lines.some((line) => FITTING.test(line))) return [];
  const section = description.length === 0 ? SECTION : ["", ...SECTION];
  return section.map((line) => (line === "" ? "///" : `/// ${line}`));
}
