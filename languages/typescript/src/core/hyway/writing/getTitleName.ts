import { toPascalCase } from "../../patterns/naming-conventions/toPascalCase.js";

const DIGIT = /^\d/;

/**
 * A game's title as the start of a type's name: `IceSlide`, and `Game2048` for one that
 * starts with a digit, which no type's name can.
 */
export function getTitleName(title: string): string {
  const name = toPascalCase(title);
  return DIGIT.test(name) ? `Game${name}` : name;
}
