/**
 * Whether Rust code is one term, which a method can be called on as it stands: it does not
 * start with a minus and has no space outside its parentheses and braces.
 */
export function isOneRustTerm(code: string): boolean {
  if (code.startsWith("-")) return false;
  let depth = 0;
  for (const character of code) {
    if ("([{".includes(character)) depth += 1;
    else if (")]}".includes(character)) depth -= 1;
    else if (character === " " && depth === 0) return false;
  }
  return true;
}
