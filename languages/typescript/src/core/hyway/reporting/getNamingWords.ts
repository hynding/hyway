const BLOCK_INDENT = "    ";
const HEADING = "## ";
const STEPS = "## Steps";
/** What stands before a name that a sentence gives a value. */
const NAMED = /(?:^|[ (])(?:let|each|those|any|every) $/;
const RULE = /^ *where /;
const MARK = "_";

/** A name a line gives a value, and the line's index. */
interface NamingWord {
  readonly name: string;
  readonly index: number;
}

/**
 * The names a line under `heading` gives a value: what stands between two marks, after one of the
 * words that name a value or anywhere in a rule.
 */
const getLineNames = (line: string, heading: string): string[] => {
  const parts = line.split(MARK);
  // Under a step, `where _name_ is ...` gives a placeholder's type.
  const isRule = heading !== STEPS && RULE.test(line);
  return parts.slice(0, -1).filter((_part, index) => {
    const isBetweenMarks = index % 2 === 1;
    return isBetweenMarks && (isRule || NAMED.test(parts[index - 1] ?? ""));
  });
};

/**
 * The names the sentences of a hyway file give a value, by a `let`, an `each`, a search or a rule,
 * each with its line. An input is none, since a `Where` line says it, and neither is a placeholder.
 */
export function getNamingWords(text: string): NamingWord[] {
  let heading = "";
  return text.split("\n").flatMap((line, index) => {
    if (line.startsWith(HEADING)) heading = line.trim();
    if (!line.startsWith(BLOCK_INDENT)) return [];
    return getLineNames(line, heading).map((name) => ({ name, index }));
  });
}
