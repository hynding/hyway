/**
 * One function a parsing module may hold, with what it needs above it: the `name` step code
 * calls it by, and its lines, which are made only when asked for: a module holds an entry
 * only when the steps name it, and one that cannot be written fails only then.
 */
export interface HywayParsingEntry {
  readonly name: string;
  readonly getLines: () => readonly string[];
}
