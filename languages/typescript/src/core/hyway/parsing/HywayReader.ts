import { getParsedMarkdown } from "../../data-formats/markdown/getParsedMarkdown.js";
import type { MarkdownBlock } from "../../data-formats/markdown/MarkdownBlock.js";
import type { HywayFile } from "../HywayFile.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywayPicture } from "../HywayPicture.js";
import type { HywaySentence } from "../HywaySentence.js";
import type { HywayStep } from "../HywayStep.js";
import { ArtworkReader } from "./ArtworkReader.js";
import { getCaptures } from "./getCaptures.js";
import { getParsedEngine } from "./getParsedEngine.js";
import { getParsedFields } from "./getParsedFields.js";
import { getParsedHeading } from "./getParsedHeading.js";
import { getParsedLayout } from "./getParsedLayout.js";
import { getParsedLogic } from "./getParsedLogic.js";
import { getParsedLook } from "./getParsedLook.js";
import { getParsedPage } from "./getParsedPage.js";
import { getParsedPictures } from "./getParsedPictures.js";
import { getParsedRows } from "./getParsedRows.js";
import { getParsedSteps } from "./getParsedSteps.js";
import { getParsedWraps } from "./getParsedWraps.js";

type ItemDraft = { -readonly [Key in keyof HywayItem]: HywayItem[Key] };
type Layout = ReturnType<typeof getParsedLayout>;

const BLANK_LINES = /\n{2,}/;
const SCENARIO_START = /^(Scenario|Background|Rule|@)/;
const CONTINUATION = /^\s/;
/** A language's name in bold, alone on a line: what follows is that language's code. */
const NATIVE_START = /^\*\*(\w+)\*\*$/;
const LOGIC_START = /^(Where|Providing|But|Then)\b/;
const LAYOUT = "Layout";
const ENGINE = "Engine";
const PAGE = "Page";
const BOARD = "Board";
const PICTURES = "Pictures";
const STEPS = "Steps";
const LOOK = "Look";
const PAGE_SECTIONS = [PAGE, BOARD, PICTURES, LOOK];
const SECTIONS: ReadonlySet<string> = new Set([LAYOUT, ENGINE, STEPS, ...PAGE_SECTIONS]);
const WRAPS = "Wraps";
/** The kind of an item whose block is a table: the rows of a constant list. */
const CONSTANT = "=";

/** Reads a hyway file one Markdown block at a time. */
export class HywayReader {
  private readonly text: string;
  private title = "";
  private section = "";
  private item: ItemDraft | null = null;
  /** Whether the chunk before this one, in the same block, was part of a scenario. */
  private isScenarioOpen = false;
  /** The language whose code the block being read holds from here on; "" when it holds hyway. */
  private nativeLanguage = "";
  /** Whether no block has followed the latest heading yet: prose there is a description. */
  private isDescribing = true;
  private layout: Layout = { topics: [], names: {}, features: {}, types: {} };
  private engine: HywayFile["engine"] = null;
  private page: HywayFile["page"] = null;
  private look: HywayFile["look"] = null;
  private readonly artwork = new ArtworkReader();
  /** Whether what is being read draws a picture of the game's. */
  private isInArtwork = false;
  private readonly board: HywaySentence[] = [];
  private readonly pictures: HywayPicture[] = [];
  private readonly description: string[] = [];
  private readonly items: ItemDraft[] = [];
  private readonly scenarios: string[] = [];
  private readonly steps: HywayStep[] = [];

  constructor(text: string) {
    this.text = text;
  }

  readFile(): HywayFile {
    for (const block of getParsedMarkdown(this.text).blocks) this.readBlock(block);
    const { title, description, items, scenarios, steps, layout } = this;
    const { engine, page, board, pictures, look } = this;
    const artwork = this.artwork.getArtwork();
    const sections = { ...layout, engine, page, board, pictures, look, artwork };
    return { title, description, items, scenarios, steps, ...sections };
  }

  private readBlock(block: MarkdownBlock): void {
    if (block.kind === "heading") {
      this.readHeading(block.text, block.level);
    } else if (block.kind === "paragraph") {
      this.readDescription(block.text.split("\n"));
    } else {
      this.isScenarioOpen = false;
      this.isDescribing = false;
      this.nativeLanguage = "";
      for (const chunk of block.text.split(BLANK_LINES)) {
        if (!this.readNative(chunk)) this.readChunk(chunk);
      }
    }
  }

  /**
   * Keeps a chunk that starts with a language's name in bold as the item in that language,
   * and with it the chunks that follow in the same block, which its blank lines parted from
   * it. Says whether the chunk was kept.
   */
  private readNative(chunk: string): boolean {
    const lines = chunk.split("\n");
    const [language = ""] = getCaptures(NATIVE_START, lines[0] ?? "") ?? [];
    if (this.item === null) return false;
    if (language !== "") {
      this.nativeLanguage = language;
      this.item.native = { ...this.item.native, [language]: lines.slice(1) };
      return true;
    }
    const open = this.item.native[this.nativeLanguage];
    if (open === undefined) return false;
    this.item.native = { ...this.item.native, [this.nativeLanguage]: [...open, "", ...lines] };
    return true;
  }

  /** A heading with a kind starts an item; any other heading names the section that follows. */
  private readHeading(text: string, level: number): void {
    const heading = getParsedHeading(text);
    this.section = heading.phrase;
    if (level === 1) this.title = heading.phrase;
    this.item = null;
    this.isDescribing = true;
    this.isInArtwork = this.artwork.readHeading(heading.phrase, heading.kind);
    if (heading.kind === "" || this.isInArtwork) return;
    this.item = {
      ...heading,
      description: [],
      inputs: [],
      providedAs: {},
      sentences: [],
      fields: [],
      rows: [],
      wraps: {},
      native: {},
    };
    this.items.push(this.item);
  }

  private readDescription(lines: readonly string[]): void {
    if (this.item !== null) {
      // Prose after an item's first block is documentation only.
      if (this.isDescribing) this.item.description = [...this.item.description, ...lines];
    } else if (this.section === this.title) {
      this.description.push(...lines);
    }
  }

  /** One run of indented lines with no blank line in it. */
  private readChunk(chunk: string): void {
    if (this.isInArtwork) {
      this.artwork.readChunk(chunk);
      return;
    }
    const latest = this.scenarios.length - 1;
    const isScenarioPart = this.isScenarioOpen && CONTINUATION.test(chunk);
    this.isScenarioOpen = isScenarioPart || SCENARIO_START.test(chunk);
    if (isScenarioPart) {
      // An outline's examples follow its steps after a blank line.
      this.scenarios[latest] = `${this.scenarios[latest] ?? ""}\n\n${chunk}`;
    } else if (SECTIONS.has(this.section)) {
      this.readSection(chunk);
    } else if (this.item === null || SCENARIO_START.test(chunk)) {
      this.scenarios.push(chunk);
    } else {
      this.readItemChunk(this.item, chunk);
    }
  }

  /** A chunk under one of the headings that have a block of their own. */
  private readSection(chunk: string): void {
    if (this.section === LAYOUT) {
      this.layout = getParsedLayout(chunk);
    } else if (this.section === ENGINE) {
      this.engine = getParsedEngine(chunk);
    } else if (this.section === PAGE) {
      this.page = getParsedPage(chunk);
    } else if (this.section === BOARD) {
      this.board.push(...getParsedLogic(chunk.split("\n")).sentences);
    } else if (this.section === PICTURES) {
      this.pictures.push(...getParsedPictures(chunk));
    } else if (this.section === LOOK) {
      this.look = getParsedLook(chunk);
    } else {
      this.steps.push(...getParsedSteps(chunk));
    }
  }

  private readItemChunk(item: ItemDraft, chunk: string): void {
    const lines = chunk.split("\n");
    const [label] = lines;
    if (LOGIC_START.test(chunk)) {
      Object.assign(item, getParsedLogic(lines));
    } else if (label === WRAPS) {
      item.wraps = getParsedWraps(lines.slice(1));
    } else if (item.kind === CONSTANT) {
      item.rows = getParsedRows(lines);
    } else if (label !== STEPS) {
      item.fields = getParsedFields(chunk);
    }
  }
}
