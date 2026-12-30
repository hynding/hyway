import type { MarkdownBlock } from "../../data-formats/markdown/MarkdownBlock.js";
import type { HywaySection } from "./HywaySection.js";

/** The blocks of a hyway file by the heading they stand under. */
export function getHywaySections(blocks: readonly MarkdownBlock[]): HywaySection[] {
  const sections: HywaySection[] = [];
  for (const block of blocks) {
    const latest = sections.at(-1);
    if (block.kind === "heading") sections.push({ heading: block, blocks: [] });
    else if (latest === undefined) sections.push({ heading: null, blocks: [block] });
    else sections[sections.length - 1] = { ...latest, blocks: [...latest.blocks, block] };
  }
  return sections;
}
