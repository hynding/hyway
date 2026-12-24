/**
 * One `use` line for `names` of a module, in the order rustfmt keeps them; no line for no
 * names, and no braces around one.
 */
export function getRustUseLine(module: string, names: readonly string[]): string[] {
  const sorted = [...new Set(names)].sort();
  const [only = ""] = sorted;
  if (sorted.length === 0) return [];
  return [`use ${module}::${sorted.length === 1 ? only : `{${sorted.join(", ")}}`};`];
}
