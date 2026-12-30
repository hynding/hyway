import type { Rect } from "../../core/index.js";
import type { BoardSprite } from "./BoardSprite.js";
import { getPictureBox } from "./getPictureBox.js";

const isSameBox = (one: Rect, other: Rect): boolean =>
  one.x === other.x &&
  one.y === other.y &&
  one.width === other.width &&
  one.height === other.height;

/** Whether two sprites show the same part of their pictures. */
const isSamePart = (one: BoardSprite, other: BoardSprite): boolean =>
  one.scrolledBy === other.scrolledBy &&
  one.frame?.index === other.frame?.index &&
  one.frame?.count === other.frame?.count;

/** Whether two sprites look the same once nothing about them moves. */
export const isSameSprite = (one: BoardSprite, other: BoardSprite): boolean =>
  one.url === other.url &&
  one.turn === other.turn &&
  one.name === other.name &&
  isSamePart(one, other) &&
  JSON.stringify(one.blanks) === JSON.stringify(other.blanks) &&
  isSameBox(getPictureBox(one, one.at), getPictureBox(other, other.at));
