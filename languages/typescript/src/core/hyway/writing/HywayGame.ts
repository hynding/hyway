import type { HywayFile } from "../HywayFile.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywayLanguage } from "../HywayLanguage.js";

/**
 * A game as one language writes it: its game file, its topics in the order given, every
 * item of the game and of the wrappings (by phrase), its state and options, and what the
 * language's layout gives: the names it spells its own way and its feature modules.
 */
export interface HywayGame {
  readonly language: HywayLanguage;
  readonly file: HywayFile;
  readonly topics: readonly HywayFile[];
  readonly items: ReadonlyMap<string, HywayItem>;
  readonly state: HywayItem;
  readonly options: HywayItem;
  readonly names: Readonly<Record<string, string>>;
  readonly features: Readonly<Record<string, string>>;
}
