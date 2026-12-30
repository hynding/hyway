/**
 * One line of a picture as read: what kind of shape it is, or `part` for another picture of the
 * file, what that kind takes (a path's curves, a line's points, a text's words, a part's name), its
 * numbers by the word that follows them (`across`, `round`, `thick`), and what else is said of it.
 */
export interface PictureShape {
  readonly kind: "box" | "circle" | "oval" | "line" | "path" | "text" | "together" | "part";
  readonly subject: string;
  readonly measures: Readonly<Record<string, string>>;
  readonly says: readonly string[];
  /** The line it was read from, for what has to be said about it. */
  readonly line: string;
}
