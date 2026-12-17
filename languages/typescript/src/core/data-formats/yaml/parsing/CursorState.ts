/** A cursor's place in the text, saved by `YamlCursor.save` for `YamlCursor.restore`. */
export interface CursorState {
  readonly position: number;
  readonly line: number;
  readonly lineStart: number;
  readonly lineIndent: number;
  readonly firstTabInLine: number;
}
