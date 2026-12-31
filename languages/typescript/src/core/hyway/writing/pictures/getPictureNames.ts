import type { HywayArtwork } from "../../HywayArtwork.js";
import { getFilledBlanks } from "./getFilledBlanks.js";
import { getPictureRows } from "./getPictureRows.js";
import { isWholePicture } from "./isWholePicture.js";

/** What a game's pictures are called: each one with a size, one per row for a family, and the icons. */
export const getPictureNames = ({ icons, pictures }: HywayArtwork): string[] => [
  ...pictures
    .filter(({ lines }) => isWholePicture(lines))
    .flatMap(({ name, lines }) =>
      getPictureRows(lines).map((values) => getFilledBlanks(name, values)),
    ),
  ...icons.map(({ name }) => `icon ${name}`),
];
