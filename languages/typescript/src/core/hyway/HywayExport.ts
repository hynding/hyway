/**
 * How one language reaches a wrapped export. `calledAs` is its `called as` line, `provides`
 * its `providing` line (what the export really returns, in the language's own words) and
 * `equalBy` the export its `equal by` line names for telling two values of the type alike,
 * if it has them. A type the language writes in its own words and imports nothing for
 * (`In typescript, written as () => number`) has no `name` or `module`, only `writtenAs`, and
 * what its own syntax does (`In rust, called as _items_[_index_]`) only `calledAs`.
 */
export interface HywayExport {
  readonly name: string;
  readonly module: string;
  /** How the type is written where it is used, when that is not its name. */
  readonly writtenAs: string | null;
  readonly calledAs: string | null;
  readonly provides: string | null;
  /** By input: the type the export takes it as, where a `taking` line says one. */
  readonly taking: Readonly<Record<string, string>>;
  readonly equalBy: string | null;
  /** What its `called as` line names beside the export, each from its `also importing` line. */
  readonly alsoImported: readonly { readonly name: string; readonly module: string }[];
}
