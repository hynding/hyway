import { toCamelCase } from "../../patterns/naming-conventions/toCamelCase.js";

/** How a page's code reaches what its `## Pictures` says of one, by the picture's name. */
export const getPicturePath = (name: string): string => `PICTURES.${toCamelCase(name)}`;
