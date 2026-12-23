/**
 * How one language reaches a wrapped export. `calledAs` is its `called as` line and `equalBy`
 * the export its `equal by` line names for telling two values of the type alike, if it has them.
 */
export interface HywayExport {
  readonly name: string;
  readonly module: string;
  readonly calledAs: string | null;
  readonly equalBy: string | null;
}
