import type { HywayField } from "../HywayField.js";
import type { HywayItem } from "../HywayItem.js";
import { getFound } from "./getFound.js";

/** What the game's `events` say of the one called `event`. Throws a RangeError for one they do not have. */
export const getEventWord = (events: HywayItem | undefined, event: string): HywayField =>
  getFound(
    events?.fields.find(({ name }) => name === event),
    `the event "${event}"`,
  );
