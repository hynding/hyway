import { getParsedMarkdown } from "../../data-formats/markdown/getParsedMarkdown.js";
import type { MarkdownBlock } from "../../data-formats/markdown/MarkdownBlock.js";
import type { HywayFile } from "../HywayFile.js";
import type { HywayItem } from "../HywayItem.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedFields } from "./getParsedFields.js";
import { getParsedLayout } from "./getParsedLayout.js";
import { getParsedLogic } from "./getParsedLogic.js";
import { getParsedWraps } from "./getParsedWraps.js";

type ItemDraft = { -readonly [Key in keyof HywayItem]: HywayItem[Key] };

/** `phrase (kind)`, with `~` before the kind's symbol for a private item. */
const KIND_HEADING = /^(.+) \((~?)(\S)\)$/;
const BLANK_LINES = /\n{2,}/;
const SCENARIO_START = /^(Scenario|Background|Rule|@)/;
const CONTINUATION = /^\s/;
const LOGIC_START = /^(Where|Providing|Then)\b/;
const LAYOUT = "Layout";
const STEPS = "Steps";
const WRAPS = "Wraps";

/** Reads a hyway file one Markdown block at a time. */
export class HywayReader {
  private readonly text: string;
  private title = "";
  private section = "";
  private item: ItemDraft | null = null;
  /** Whether the chunk before this one, in the same block, was part of a scenario. */
  private isScenarioOpen = false;
  private names: HywayFile["names"] = {};
  private readonly description: string[] = [];
  private readonly items: ItemDraft[] = [];
  private readonly scenarios: string[] = [];

  constructor(text: string) {
    this.text = text;
  }

  readFile(): HywayFile {
    for (const block of getParsedMarkdown(this.text).blocks) this.readBlock(block);
    const { title, description, items, scenarios, names } = this;
    return { title, description, items, scenarios, names };
  }

  private readBlock(block: MarkdownBlock): void {
    if (block.kind === "heading") {
      this.readHeading(block.text, block.level);
    } else if (block.kind === "paragraph") {
      this.readDescription(block.text.split("\n"));
    } else {
      this.isScenarioOpen = false;
      for (const chunk of block.text.split(BLANK_LINES)) this.readChunk(chunk);
    }
  }

  /** A heading with a kind starts an item; any other heading names the section that follows. */
  private readHeading(text: string, level: number): void {
    const [phrase = text, privacy = "", kind = ""] = getCaptures(KIND_HEADING, text) ?? [];
    this.section = phrase;
    if (level === 1) this.title = phrase;
    this.item = null;
    if (kind === "") return;
    this.item = {
      phrase,
      kind,
      isPrivate: privacy !== "",
      description: [],
      inputs: [],
      provides: null,
      sentences: [],
      fields: [],
      wraps: {},
    };
    this.items.push(this.item);
  }

  private readDescription(lines: readonly string[]): void {
    if (this.item !== null) {
      this.item.description = [...this.item.description, ...lines];
    } else if (this.section === this.title) {
      this.description.push(...lines);
    }
  }

  /** One run of indented lines with no blank line in it. */
  private readChunk(chunk: string): void {
    const latest = this.scenarios.length - 1;
    const isScenarioPart = this.isScenarioOpen && CONTINUATION.test(chunk);
    this.isScenarioOpen = isScenarioPart || SCENARIO_START.test(chunk);
    if (isScenarioPart) {
      // An outline's examples follow its steps after a blank line.
      this.scenarios[latest] = `${this.scenarios[latest] ?? ""}\n\n${chunk}`;
    } else if (this.section === LAYOUT) {
      this.names = getParsedLayout(chunk);
    } else if (this.section === STEPS) {
      // Step meanings are not read yet: nothing is written from them so far.
    } else if (this.item === null || SCENARIO_START.test(chunk)) {
      this.scenarios.push(chunk);
    } else {
      this.readItemChunk(this.item, chunk);
    }
  }

  private readItemChunk(item: ItemDraft, chunk: string): void {
    const lines = chunk.split("\n");
    const [label] = lines;
    if (LOGIC_START.test(chunk)) {
      Object.assign(item, getParsedLogic(lines));
    } else if (label === WRAPS) {
      item.wraps = getParsedWraps(lines.slice(1));
    } else if (label !== STEPS) {
      item.fields = getParsedFields(chunk);
    }
  }
}
