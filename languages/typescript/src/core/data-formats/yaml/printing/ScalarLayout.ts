/** Where a string is written, which decides how it may be quoted and indented. */
export interface ScalarLayout {
  text: string;
  /** Nesting depth: 0 for the document root, 1 for the entries of the root collection. */
  level: number;
  isKey: boolean;
  indent: number;
  /** Preferred line width, or -1 to never fold. */
  lineWidth: number;
}
