import { toHyphenated } from "../../patterns/naming-conventions/toHyphenated.js";

/** Where a page, which is a folder below `ui`, loads a picture from: `snake head` is `snake-head.svg`. */
export const getPictureUrl = (picture: string): string => `../svg/${toHyphenated(picture)}.svg`;
