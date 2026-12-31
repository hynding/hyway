/** Each way a method's code may panic, and what its documentation says of it. */
const PANICS: readonly (readonly [RegExp, string])[] = [
  [/^\s*(assert|panic)!\(/, "When its input is refused, with the message that says why."],
  [
    /::try_from\(.*\.expect\("the number fits/,
    "When a number does not fit in the type it is turned into.",
  ],
  [/\.expect\("the list has an item"\)/, "When a list whose last item it reads is empty."],
];
const HEADING = ["# Panics", ""];

/**
 * The `# Panics` section of a Rust method's documentation, as doc comment lines that follow
 * its `description`: empty unless one of the method's `lines` refuses an input turns a
 * number into a type that may not hold it, or reads the last item of a list it makes.
 */
export function getRustPanicsSection(
  lines: readonly string[],
  description: readonly string[],
): string[] {
  const reasons = PANICS.filter(([code]) => lines.some((line) => code.test(line)));
  if (reasons.length === 0) return [];
  const section = [...HEADING, ...reasons.map(([, reason]) => reason)];
  const separated = description.length === 0 ? section : ["", ...section];
  return separated.map((line) => (line === "" ? "///" : `/// ${line}`));
}
