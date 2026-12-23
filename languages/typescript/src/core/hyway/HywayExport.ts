/** How one language reaches a wrapped export; `calledAs` is its `called as` line, if it has one. */
export interface HywayExport {
  readonly name: string;
  readonly module: string;
  readonly calledAs: string | null;
}
