import { getTitleName } from "../getTitleName.js";

const GAME = "Game";

/** What the class JavaScript sees of a game's Rust is called: `SnakeGame`, or `Game2048`. */
export function getGameClassName(title: string): string {
  const name = getTitleName(title);
  return name.startsWith(GAME) ? name : `${name}${GAME}`;
}
