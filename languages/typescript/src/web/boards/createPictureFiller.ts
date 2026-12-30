import type { BoardSprite } from "./BoardSprite.js";

const ENTITIES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

const getEscaped = (text: string): string =>
  text.replace(/[&<>"]/g, (character) => ENTITIES[character] ?? character);

/** The SVG `text` with each `{name}` that `blanks` names filled, as a URL that holds all of it. */
const getFilledUrl = (text: string, blanks: NonNullable<BoardSprite["blanks"]>): string => {
  const filled = Object.entries(blanks).reduce(
    (written, [name, value]) => written.replaceAll(`{${name}}`, () => getEscaped(String(value))),
    text,
  );
  return `data:image/svg+xml,${encodeURIComponent(filled)}`;
};

/**
 * What gives where a sprite's picture is loaded from: its own URL, or one that holds the picture
 * with its blanks filled. Null while a picture with blanks is being read, which happens once for
 * each; `onRead` runs when it has been.
 */
export const createPictureFiller = (
  onRead: () => void,
): ((sprite: BoardSprite) => string | null) => {
  const texts = new Map<string, string | null>();
  const urls = new WeakMap<BoardSprite, string>();

  const read = async (url: string): Promise<void> => {
    texts.set(url, null);
    const response = await fetch(url);
    if (!response.ok) throw new Error(`The picture ${url} cannot be read: ${response.status}`);
    texts.set(url, await response.text());
    onRead();
  };

  return (sprite) => {
    const { url, blanks } = sprite;
    if (blanks === undefined) return url;
    const known = urls.get(sprite);
    if (known !== undefined) return known;
    const text = texts.get(url);
    if (text === undefined) void read(url);
    if (text === undefined || text === null) return null;
    const filled = getFilledUrl(text, blanks);
    urls.set(sprite, filled);
    return filled;
  };
};
