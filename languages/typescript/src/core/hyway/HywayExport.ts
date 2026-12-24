/**
 * How one language reaches a wrapped export. `calledAs` is its `called as` line, `provides`
 * its `providing` line (what the export really returns, in the language's own words) and
 * `equalBy` the export its `equal by` line names for telling two values of the type alike,
 * if it has them.
 */
export interface HywayExport {
  readonly name: string;
  readonly module: string;
  readonly calledAs: string | null;
  readonly provides: string | null;
  /** By input: the type the export takes it as, where a `taking` line says one. */
  readonly taking: Readonly<Record<string, string>>;
  readonly equalBy: string | null;
}
