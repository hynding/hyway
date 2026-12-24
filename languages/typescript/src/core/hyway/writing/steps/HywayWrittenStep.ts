/**
 * One step as a language writes it: the lines that open its definition (the sentence and
 * what it takes), and the lines of its body. Only the body is code that names things.
 */
export interface HywayWrittenStep {
  readonly header: readonly string[];
  readonly body: readonly string[];
}
