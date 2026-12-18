/** A YAML document that cannot be read, with the 1-based line and column where reading stopped. */
export class YamlError extends SyntaxError {
  readonly reason: string;
  readonly line: number;
  readonly column: number;

  constructor(reason: string, line: number, column: number) {
    super(`${reason} (${line}:${column})`);
    this.name = "YamlError";
    this.reason = reason;
    this.line = line;
    this.column = column;
  }
}
