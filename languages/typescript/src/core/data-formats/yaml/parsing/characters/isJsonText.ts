const TAB_CODE = 0x09;
const FIRST_PRINTABLE_CODE = 0x20;

/** Whether every character of `text` is allowed in a quoted (JSON-compatible) scalar. */
export function isJsonText(text: string): boolean {
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    if (code !== TAB_CODE && code < FIRST_PRINTABLE_CODE) {
      return false;
    }
  }
  return true;
}
