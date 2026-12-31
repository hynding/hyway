/** What a cucumber expression takes in the place of each of its parameters. */
const PARAMETERS: Readonly<Record<string, string>> = {
  "{int}": String.raw`-?\d+`,
  "{float}": String.raw`[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?`,
  "{string}": String.raw`(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')`,
};
/** A parameter, a text that may be left out (`tile(s)`), words to choose from (`is/are`), or a character. */
const PART = /\{\w+\}|\(([^()]+)\)|[^\s(){}/]+(?:\/[^\s(){}/]+)+|./g;
const SPECIAL = /[\\^$.*+?()[\]{}|/]/g;
const CHOICE = "/";

const getEscaped = (text: string): string => text.replace(SPECIAL, String.raw`\$&`);

/** The pattern of the sentences that a cucumber expression fits, from their start to their end. */
export function getExpressionPattern(expression: string): RegExp {
  const pattern = expression.replace(PART, (part: string, optional: string | undefined) => {
    if (optional !== undefined) return `(?:${getEscaped(optional)})?`;
    const words = part.split(CHOICE);
    const isChoice = words.length > 1 && part !== CHOICE;
    return isChoice
      ? `(?:${words.map(getEscaped).join("|")})`
      : (PARAMETERS[part] ?? getEscaped(part));
  });
  return new RegExp(`^${pattern}$`);
}
