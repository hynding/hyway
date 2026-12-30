import type { MarkdownBlock } from "../data-formats/markdown/MarkdownBlock.js";
import { getMarkdownText } from "../data-formats/markdown/getMarkdownText.js";
import { getParsedMarkdown } from "../data-formats/markdown/getParsedMarkdown.js";
import { getFormattedFrontMatter } from "./formatting/getFormattedFrontMatter.js";
import { getFormattedSection } from "./formatting/getFormattedSection.js";
import { getHywayPlace } from "./formatting/getHywayPlace.js";
import { getHywaySections } from "./formatting/getHywaySections.js";
import { getOrderedSections } from "./formatting/getOrderedSections.js";
import type { HywaySection } from "./formatting/HywaySection.js";

/** Front matter that says the file is written in a version of the format this hyway does not know. */
const OTHER_VERSION = /^hyway:(?! *1 *(?:#.*)?$)/m;
const HAS_KIND = /\([^()]+\)$/;

/** The title with the kind that front matter gave it, unless it has one. */
const getTitled = (blocks: readonly MarkdownBlock[], kind: string): readonly MarkdownBlock[] => {
  const [title, ...rest] = blocks;
  if (kind === "" || title?.kind !== "heading" || HAS_KIND.test(title.text)) return blocks;
  return [{ ...title, text: `${title.text} (${kind})` }, ...rest];
};

const getBlocks = ({ heading, blocks }: HywaySection): readonly MarkdownBlock[] =>
  heading === null ? blocks : [heading, ...blocks];

/**
 * A hyway file as `hyway format` writes it: today's words for the earlier ones, each block in
 * its place and laid out one way. `path` is the file's from the project's root, which says what
 * the file is. What hyway does not know is kept as it is, and so is a whole file written in
 * another version of the format.
 */
export function getFormattedHyway(text: string, path: string): string {
  const document = getParsedMarkdown(text);
  if (OTHER_VERSION.test(document.frontMatter ?? "")) return text;
  const { frontMatter, kind } = getFormattedFrontMatter(document.frontMatter, getHywayPlace(path));
  const sections = getHywaySections(getTitled(document.blocks, kind)).map(getFormattedSection);
  return getMarkdownText({ frontMatter, blocks: getOrderedSections(sections).flatMap(getBlocks) });
}
