import { resolve } from "path";
import type { HywayGameReport } from "@/core/hyway/HywayGameReport";
import type { HywayHeading } from "@/core/hyway/HywayHeading";
import type { HywayLanguage } from "@/core/hyway/HywayLanguage";
import type { HywaySources } from "@/core/hyway/HywaySources";
import type { HywayWrittenFile } from "@/core/hyway/HywayWrittenFile";
import { readHywayMaps } from "@/node/hyway/readHywayMaps";

/** What an editor has open: a game's files, the line a scenario changed, and what it was told. */
interface HywayEditing {
  folder: string;
  files: HywayWrittenFile[];
  changed: { path: string; line: number };
  report: HywayGameReport;
  outline: HywayHeading[];
  /** A file's text up to where it is being written. */
  before: string;
}

/**
 * Scenario state for the hyway language steps: the hyway files a scenario writes code from.
 * `topic` is the topic a scenario gives or names; `topics` are the game's other topics.
 */
export interface HywayState {
  game: string;
  topic: string;
  topics: string[];
  wrappings: string[];
  /** Each language's map: the project's own, unless a scenario changes it. */
  maps: Record<HywayLanguage, string>;
  /** The library files a scenario gives, by their language and the export they declare. */
  exports: Map<string, string>;
  /** What a check of the first wrapping found. */
  problems: string[];
  /** The file a scenario formatted: its path, its text and what came of it. */
  formatting: { path: string; written: string; formatted: string };
  editing: HywayEditing;
}

// The suite runs from languages/typescript.
const MAPS = readHywayMaps(resolve(process.cwd(), "../.."));

/** A scenario's hyway state before any file is given. */
export const getHywayState = (): HywayState => ({
  game: "",
  topic: "",
  topics: [],
  wrappings: [],
  maps: { ...MAPS },
  exports: new Map(),
  problems: [],
  formatting: { path: "", written: "", formatted: "" },
  editing: {
    folder: "",
    files: [],
    changed: { path: "", line: 0 },
    report: { files: [], problems: [], warnings: [] },
    outline: [],
    before: "",
  },
});

/** The state as the sources a writer takes: the scenario's own topic, if it has one, comes first. */
export const getSources = (state: HywayState): HywaySources => ({
  game: state.game,
  topics: [state.topic, ...state.topics].filter((topic) => topic !== ""),
  wrappings: state.wrappings,
  maps: state.maps,
});
