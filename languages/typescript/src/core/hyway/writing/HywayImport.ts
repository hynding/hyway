/**
 * One wrapped export a written file uses: its `name` in its `module`, the `local` name the
 * file calls it by, whether it is a type, and for a type the language writes in its own
 * words, those words (`writtenAs`) with no module to import from.
 */
export interface HywayImport {
  readonly name: string;
  readonly module: string;
  readonly local: string;
  readonly isType: boolean;
  readonly writtenAs: string | null;
}
