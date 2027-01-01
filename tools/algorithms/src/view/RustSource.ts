/** Where a library function is in Rust. */
export interface RustSource {
  /** Its file, from the folder of the crate's code and without its ending. */
  readonly path: string;
  /** What it is called there. */
  readonly name: string;
}
