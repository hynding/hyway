/** Whether a node may start after line breaks, and whether it may start a compact collection. */
export interface ComposeOptions {
  readonly canSeek: boolean;
  readonly canBeCompact: boolean;
}
