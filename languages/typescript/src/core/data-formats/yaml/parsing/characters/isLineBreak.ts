/** Whether `ch` is a line feed or carriage return. */
export function isLineBreak(ch: string): boolean {
  return ch === "\n" || ch === "\r";
}
