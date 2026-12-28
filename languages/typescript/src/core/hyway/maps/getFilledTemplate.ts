const PLACEHOLDER = /\{(\w+)\}/g;

/**
 * What a map writes for a key, with each `{name}` replaced by the code of that name. Code
 * that holds such a mark itself (`{b}`) is left as it is.
 */
export function getFilledTemplate(
  template: string,
  codes: Readonly<Record<string, string>>,
): string {
  return template.replace(PLACEHOLDER, (placeholder, name: string) => codes[name] ?? placeholder);
}
