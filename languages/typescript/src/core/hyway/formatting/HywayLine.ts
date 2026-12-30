/** A line of a block without its indent, with the lines indented under it. */
export interface HywayLine {
  readonly text: string;
  readonly inner: readonly HywayLine[];
}
