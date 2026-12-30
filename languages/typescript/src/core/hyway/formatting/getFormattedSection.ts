import type { MarkdownBlock } from "../../data-formats/markdown/MarkdownBlock.js";
import { getCaptures } from "../parsing/getCaptures.js";
import { getParsedHeading } from "../parsing/getParsedHeading.js";
import { getFormattedChunk } from "./getFormattedChunk.js";
import { getFormattedHeading } from "./getFormattedHeading.js";
import { getHywayChunks } from "./getHywayChunks.js";
import type { HywayChunk } from "./HywayChunk.js";
import { hywayKinds } from "./hywayKinds.js";
import type { HywaySection } from "./HywaySection.js";

/** The order of what an item's block holds. Native code runs to the end of its block, so it stays last. */
const ORDER: readonly HywayChunk["kind"][] = ["logic", "fields", "wraps", "steps", "scenario"];
const INDENT = /^ */;
const VALUE = /^Value: (.+)$/;

const getValue = (block: MarkdownBlock): string =>
  block.kind === "code" ? (getCaptures(VALUE, block.text)?.[0] ?? "") : "";

/** A block without the indent that all its lines share. */
const getUnindented = (text: string): string => {
  const lines = text.split("\n");
  const depths = lines.flatMap((line) => (line === "" ? [] : [INDENT.exec(line)?.[0].length ?? 0]));
  const shared = Math.min(...depths);
  return lines.map((line) => line.slice(shared)).join("\n");
};

/** A constant whose value stood in a block of its own, with the value in its heading. */
const getValuedSection = (section: HywaySection): HywaySection => {
  const { heading, blocks } = section;
  if (heading === null) return section;
  const { phrase, kind, value } = getParsedHeading(heading.text);
  const said = blocks.map(getValue).find((found) => found !== "");
  if (kind !== hywayKinds.constant || value !== null || said === undefined) return section;
  return {
    heading: { ...heading, text: `${phrase} = ${said}` },
    blocks: blocks.filter((block) => getValue(block) === ""),
  };
};

/** The chunks in the order of `ORDER`, or as they are when one of them has no place in it. */
const getOrderedChunks = (chunks: readonly HywayChunk[]): readonly HywayChunk[] =>
  chunks.every(({ kind }) => ORDER.includes(kind))
    ? [...chunks].sort((one, other) => ORDER.indexOf(one.kind) - ORDER.indexOf(other.kind))
    : chunks;

/** A heading and the blocks under it as `hyway format` writes them. Prose and fenced code are kept. */
export function getFormattedSection(section: HywaySection): HywaySection {
  const { heading, blocks } = getValuedSection(
    section.heading === null
      ? section
      : {
          ...section,
          heading: { ...section.heading, text: getFormattedHeading(section.heading.text) },
        },
  );
  const { kind: itemKind, phrase } = getParsedHeading(heading?.text ?? "");
  const getBlock = (block: MarkdownBlock): MarkdownBlock => {
    if (block.kind !== "code" || block.fence !== null) return block;
    const text = getUnindented(block.text);
    const chunks = getHywayChunks(text, { itemKind, section: phrase });
    if (chunks.every(({ kind }) => kind === "unknown")) return block;
    const ordered = itemKind === "" ? chunks : getOrderedChunks(chunks);
    return {
      ...block,
      text: ordered.map((chunk) => getFormattedChunk(chunk, itemKind)).join("\n\n"),
    };
  };
  return { heading, blocks: blocks.map(getBlock) };
}
