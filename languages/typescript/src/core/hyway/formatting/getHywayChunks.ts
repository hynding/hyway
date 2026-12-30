import { hywayKinds } from "./hywayKinds.js";
import type { HywayChunk } from "./HywayChunk.js";

type ChunkKind = HywayChunk["kind"];

/** Where a block stands: the kind of its item, or the section that is not an item. */
interface Context {
  readonly itemKind: string;
  readonly section: string;
}

const BLANK_LINES = /(\n{2,})/;
const NATIVE = /^\*\*\w+\*\*(?:\n|$)/;
const SCENARIO = /^(?:Scenario|Background|Rule|@)/;
const LOGIC = /^(?:Where |Given _|Providing\b|Gives\b|But |How\b|Then\b)/;
const SENTENCE =
  /^(?:And|let|give|set|add|take|remove|emit|do|stop|refuse|each|when|otherwise)(?=\s|$)/i;
const WRAPS = /^Wraps(?:\n|$)/;
const STEPS = /^(?:Steps|Sentences)(?:\n|$)/;
const INDENTED = /^\s/;
const TEXT_MARK = /^ *"""/gm;
/** The sections that hold nothing but one kind of block. */
const SECTIONS: Readonly<Record<string, ChunkKind>> = {
  Steps: "steps",
  Layout: "settings",
  Engine: "settings",
  Page: "settings",
  Pictures: "settings",
  Look: "settings",
  Icons: "settings",
  Inks: "settings",
  Board: "logic",
};
/** The kinds in which a blank line before deeper lines says nothing, and is left out. */
const JOINED: ReadonlySet<ChunkKind> = new Set<ChunkKind>(["logic", "settings"]);

const getItemChunkKind = (text: string, itemKind: string): ChunkKind => {
  if (WRAPS.test(text)) return "wraps";
  if (STEPS.test(text)) return "steps";
  if (hywayKinds.isLogic(itemKind)) {
    return LOGIC.test(text) || SENTENCE.test(text) ? "logic" : "unknown";
  }
  return hywayKinds.isFields(itemKind) ? "fields" : "unknown";
};

const getChunkKind = (text: string, { itemKind, section }: Context): ChunkKind => {
  const known = SECTIONS[section];
  if (known !== undefined) return known;
  if (itemKind === hywayKinds.picture) return "settings";
  if (itemKind !== "" && NATIVE.test(text)) return "native";
  if (SCENARIO.test(text)) return "scenario";
  return itemKind === "" ? "unknown" : getItemChunkKind(text, itemKind);
};

/** Whether `text` goes on with the chunk before it, whatever it would be alone. */
const isContinued = (latest: HywayChunk, text: string): boolean => {
  if (latest.kind === "native") return true;
  if (latest.kind !== "scenario") return JOINED.has(latest.kind) && INDENTED.test(text);
  const isTextOpen = (latest.text.match(TEXT_MARK) ?? []).length % 2 === 1;
  return isTextOpen || INDENTED.test(text);
};

/**
 * The chunks of a hyway block: what its blank lines part, but for native code and scenarios,
 * which run on across them, and an item's logic, which is one chunk however many blank lines
 * are in it.
 */
export function getHywayChunks(block: string, context: Context): HywayChunk[] {
  const chunks: HywayChunk[] = [];
  let gap = "";
  for (const text of block.split(BLANK_LINES)) {
    if (text.trim() === "") {
      gap = text;
      continue;
    }
    const latest = chunks.at(-1);
    const kind = getChunkKind(text, context);
    if (latest !== undefined && isContinued(latest, text)) {
      const joint = JOINED.has(latest.kind) ? "\n" : gap;
      chunks[chunks.length - 1] = { ...latest, text: `${latest.text}${joint}${text}` };
    } else if (latest?.kind === "logic" && kind === "logic") {
      chunks[chunks.length - 1] = { kind, text: `${latest.text}\n${text}` };
    } else {
      chunks.push({ kind, text });
    }
  }
  return chunks;
}
