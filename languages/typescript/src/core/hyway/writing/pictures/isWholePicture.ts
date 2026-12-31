import { isTableRow } from "./isTableRow.js";
import { PICTURE_SIZE } from "./PICTURE_SIZE.js";

/** Whether a picture's lines say how large it is; one that does not is a part of others. */
export const isWholePicture = (lines: readonly string[]): boolean =>
  PICTURE_SIZE.test(lines.find((line) => !isTableRow(line)) ?? "");
