import { getParsedHeading } from "../parsing/getParsedHeading.js";
import type { HywaySection } from "./HywaySection.js";

/** The sections that follow a file's items, in their order. */
const LAST_SECTIONS: readonly string[] = ["Layout", "Engine", "Steps", "Scenarios", "Notes"];
const ITEM_LEVEL = 2;

/** Where a section stands in its file: its title, its items, then the last sections; null for any other. */
const findPlace = ({ heading }: HywaySection): number | null => {
  if (heading === null) return -1;
  if (heading.level < ITEM_LEVEL) return -1;
  if (heading.level > ITEM_LEVEL) return null;
  const { phrase, kind } = getParsedHeading(heading.text);
  if (kind !== "") return 0;
  const place = LAST_SECTIONS.indexOf(phrase);
  return place < 0 ? null : place + 1;
};

/**
 * A file's sections with its items first, then its layout, engine, steps, scenarios and notes.
 * A file with a section that has no place among these keeps the order it has.
 */
export function getOrderedSections(sections: readonly HywaySection[]): readonly HywaySection[] {
  const placed = sections.map((section) => ({ section, place: findPlace(section) }));
  if (placed.some(({ place }) => place === null)) return sections;
  return placed
    .sort((one, other) => (one.place ?? 0) - (other.place ?? 0))
    .map(({ section }) => section);
}
