import { toHyphenated } from "../../../patterns/naming-conventions/toHyphenated.js";
import type { HywayDrawing } from "../../HywayDrawing.js";
import type { HywayFile } from "../../HywayFile.js";
import type { HywayPage } from "../../HywayPage.js";
import { getAllSentences } from "../getAllSentences.js";
import { getPictureNames } from "../pictures/getPictureNames.js";

/** A picture a page shows: its name, with a 0 for each number in it, and what says so. */
interface Shown {
  readonly name: string;
  readonly isNumbered: boolean;
  readonly description: string;
}

const NUMBER = /\d+/g;
const HELD = "0";

const getNamed = (name: string, description = `the picture "${name}"`): Shown => ({
  name,
  isNumbered: false,
  description,
});

/** What a `draw` shows; none for a choice's word alone, each of which `## Pictures` has. */
const getDrawn = ({ picture, text }: HywayDrawing & { readonly text: string }): Shown[] => {
  const name = picture.map((part) => (typeof part === "string" ? part : HELD)).join("");
  if (picture.every((part) => typeof part === "string")) return [getNamed(name)];
  const description = `a picture that "${text}" can draw`;
  return picture.length === 1 ? [] : [{ name, isNumbered: true, description }];
};

const getButtonPictures = ({ buttons }: HywayPage): Shown[] =>
  buttons.flatMap(({ name, instead }) => [
    getNamed(`icon ${name}`, `the picture "icon ${name}" of the button "${name}"`),
    ...(instead === null ? [] : [getNamed(instead.picture)]),
  ]);

const getShown = ({ page, board, pictures }: HywayFile): Shown[] => {
  if (page === null) return [];
  const rows = [...(page.overlay?.rows ?? []), ...(page.guide?.cards ?? [])];
  return [
    ...getButtonPictures(page),
    ...rows.filter(({ picture }) => picture !== "").map(({ picture }) => getNamed(picture)),
    ...pictures.map(({ name }) => getNamed(name)),
    ...getAllSentences(board).flatMap((each) => (each.kind === "draw" ? getDrawn(each) : [])),
  ];
};

/**
 * What says that a picture the page `file` shows is none that the game's `topics` draw, once for
 * each. None for a game whose pictures are drawn by hand. A picture with numbers in its name is
 * there when one is called the same but for the numbers.
 */
export function getUnknownPictureMessages(file: HywayFile, topics: readonly HywayFile[]): string[] {
  const artworks = topics.flatMap(({ artwork }) => (artwork === null ? [] : [artwork]));
  if (artworks.length === 0) return [];
  const drawn = new Set(artworks.flatMap(getPictureNames).map(toHyphenated));
  const numbered = new Set([...drawn].map((name) => name.replace(NUMBER, HELD)));
  const unknown = getShown(file).filter(({ name, isNumbered }) => {
    const wanted = toHyphenated(name);
    return isNumbered ? !numbered.has(wanted.replace(NUMBER, HELD)) : !drawn.has(wanted);
  });
  return [...new Set(unknown.map(({ description }) => `hyway cannot find ${description}`))];
}
