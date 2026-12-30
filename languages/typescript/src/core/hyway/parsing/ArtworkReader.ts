import type { HywayArtwork } from "../HywayArtwork.js";
import { getPageEntries } from "./getPageEntries.js";

const PICTURE = "&";
const INKS = "Inks";
const ICONS = "Icons";
const SEPARATOR = ", ";

type Artwork = {
  -readonly [Key in keyof HywayArtwork]: HywayArtwork[Key];
};

/** Reads what a file says of the pictures of a game, and says of each block whether it was that. */
export class ArtworkReader {
  private artwork: Artwork | null = null;
  /** The heading the blocks being read stand under. */
  private section = "";
  private isInPicture = false;

  /** What was read; null for a file that says nothing of pictures. */
  getArtwork(): HywayArtwork | null {
    return this.artwork;
  }

  /** Starts what stands under a heading; says whether it is a picture, or a section of them. */
  readHeading(phrase: string, kind: string): boolean {
    this.section = phrase;
    this.isInPicture = kind === PICTURE;
    if (!this.isInPicture) return kind === "" && (phrase === INKS || phrase === ICONS);
    const { pictures, ...rest } = this.getStarted();
    this.artwork = { ...rest, pictures: [...pictures, { name: phrase, lines: [] }] };
    return true;
  }

  /** Reads a block under the latest heading, which `readHeading` said is one of these. */
  readChunk(chunk: string): void {
    const { inks, icons, pictures } = this.getStarted();
    const lines = chunk.split("\n");
    if (this.isInPicture) {
      this.artwork = {
        inks,
        icons,
        pictures: pictures.map((picture, index) =>
          index === pictures.length - 1
            ? { ...picture, lines: [...picture.lines, ...lines] }
            : picture,
        ),
      };
      return;
    }
    const entries = getPageEntries(lines);
    if (this.section === INKS) {
      const read = Object.fromEntries(entries.map(({ key, value }) => [key, value]));
      this.artwork = { inks: { ...inks, ...read }, icons, pictures };
      return;
    }
    const asked = entries.flatMap(({ key, value }) =>
      value.split(SEPARATOR).map((name) => ({ name, colour: key })),
    );
    this.artwork = { inks, icons: [...icons, ...asked], pictures };
  }

  private getStarted(): Artwork {
    return this.artwork ?? { inks: {}, icons: [], pictures: [] };
  }
}
