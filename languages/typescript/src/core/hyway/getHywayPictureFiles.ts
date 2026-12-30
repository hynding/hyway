import { toHyphenated } from "../patterns/naming-conventions/toHyphenated.js";
import type { HywayArtwork } from "./HywayArtwork.js";
import type { HywaySources } from "./HywaySources.js";
import type { HywayWrittenFile } from "./HywayWrittenFile.js";
import { getParsedHyway } from "./getParsedHyway.js";
import { getParsedRows } from "./parsing/getParsedRows.js";
import { getFilledBlanks } from "./writing/pictures/getFilledBlanks.js";
import { getPictureSvg } from "./writing/pictures/getPictureSvg.js";
import { ICONS } from "./writing/pictures/ICONS.js";
import { PICTURE_SIZE } from "./writing/pictures/PICTURE_SIZE.js";

const ICON_SIZE = "24 wide, 24 high";

const getFile = (name: string, text: string): HywayWrittenFile => {
  if (name.includes("{")) throw new RangeError(`hyway cannot name the picture "${name}"`);
  return { path: `ui/svg/${toHyphenated(name)}.svg`, text };
};

/** The values of each row of the table a family of pictures starts with; one with none without. */
const getRows = (lines: readonly string[]): Record<string, string>[] => {
  const [names, ...rows] = getParsedRows(lines.filter((line) => line.startsWith("|")));
  if (names === undefined) return [{}];
  return rows.map((cells) =>
    Object.fromEntries(names.map((name, index) => [name, cells[index] ?? ""])),
  );
};

const getPictureFiles = (artwork: HywayArtwork): HywayWrittenFile[] =>
  artwork.pictures.flatMap(({ name, lines }) => {
    const drawn = lines.filter((line) => !line.startsWith("|"));
    // One that says no size is a part of others.
    if (!PICTURE_SIZE.test(drawn[0] ?? "")) return [];
    return getRows(lines).map((values) =>
      getFile(getFilledBlanks(name, values), getPictureSvg(artwork, drawn, values)),
    );
  });

const getIconFiles = (artwork: HywayArtwork): HywayWrittenFile[] =>
  artwork.icons.map(({ name, colour }) => {
    const lines = ICONS[name];
    if (lines === undefined) throw new RangeError(`hyway has no icon "${name}"`);
    return getFile(`icon ${name}`, getPictureSvg(artwork, [ICON_SIZE, ...lines], { colour }));
  });

/**
 * The pictures of a game's `ui/svg`, from the file whose items are pictures (`## snake head (&)`):
 * one for each that says how large it is, one per row for a family with a table, and the icons that
 * its `## Icons` asks for. None for a game with no such file. The paths are from the game's folder.
 * Throws a RangeError for a line hyway cannot draw, an icon it does not have, and two pictures of
 * one name.
 */
export function getHywayPictureFiles({ topics }: Pick<HywaySources, "topics">): HywayWrittenFile[] {
  const files = topics.flatMap((text) => {
    const { artwork } = getParsedHyway(text);
    return artwork === null ? [] : [...getPictureFiles(artwork), ...getIconFiles(artwork)];
  });
  const paths = files.map(({ path }) => path);
  const twice = paths.find((path, index) => paths.indexOf(path) !== index);
  if (twice !== undefined) throw new RangeError(`hyway cannot write ${twice} from two pictures`);
  return files;
}
