import type { MarkdownBlock } from "../../data-formats/markdown/MarkdownBlock.js";
import { getMarkdownText } from "../../data-formats/markdown/getMarkdownText.js";
import { getParsedMarkdown } from "../../data-formats/markdown/getParsedMarkdown.js";
import { getParsedHeading } from "../parsing/getParsedHeading.js";
import { getBareOptionLines } from "./getBareOptionLines.js";
import { getHywayChunks } from "./getHywayChunks.js";
import { getShortenedLines } from "./getShortenedLines.js";
import type { HywayChunk } from "./HywayChunk.js";
import type { HywayVocabulary } from "./HywayVocabulary.js";

const getChunkText = ({ kind, text }: HywayChunk, vocabulary: HywayVocabulary): string => {
  if (kind !== "logic" && kind !== "steps") return text;
  const lines = getShortenedLines(text.split("\n"), vocabulary);
  // A step may run before there is a state whose options a bare name could read.
  return (kind === "logic" ? getBareOptionLines(lines, vocabulary) : lines).join("\n");
};

/**
 * A formatted file of a game with its logic and its steps shortened by what the game's
 * vocabulary says is safe (see `getShortenedLines` and `getBareOptionLines`).
 */
export function getShortenedHyway(text: string, vocabulary: HywayVocabulary): string {
  const { frontMatter, blocks } = getParsedMarkdown(text);
  let context = { itemKind: "", section: "" };
  const getBlock = (block: MarkdownBlock): MarkdownBlock => {
    if (block.kind === "heading") {
      const { kind, phrase } = getParsedHeading(block.text);
      context = { itemKind: kind, section: phrase };
    }
    if (block.kind !== "code" || block.fence !== null) return block;
    const chunks = getHywayChunks(block.text, context).map((chunk) =>
      getChunkText(chunk, vocabulary),
    );
    return { ...block, text: chunks.join("\n\n") };
  };
  return getMarkdownText({ frontMatter, blocks: blocks.map(getBlock) });
}
