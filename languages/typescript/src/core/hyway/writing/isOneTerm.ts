/** What code starts with that takes the first term after it, and not a method called on the whole. */
const PREFIXES = ["-", "!", "{"];

/**
 * Whether code, in either language, is one term, which a method can be called on as it stands: it
 * starts with no such prefix and has no space outside its parentheses, braces and quotes.
 */
export function isOneTerm(code: string): boolean {
  if (PREFIXES.some((prefix) => code.startsWith(prefix))) return false;
  let depth = 0;
  let isQuoted = false;
  for (const character of code) {
    if (character === '"') isQuoted = !isQuoted;
    else if (isQuoted) continue;
    else if ("([{".includes(character)) depth += 1;
    else if (")]}".includes(character)) depth -= 1;
    else if (character === " " && depth === 0) return false;
  }
  return true;
}
