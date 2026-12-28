/** The name of the bindings' function that reads a word of the choice `type`. */
export function getWordReaderName(type: string): string {
  return `parse_${type.replaceAll(" ", "_")}`;
}
