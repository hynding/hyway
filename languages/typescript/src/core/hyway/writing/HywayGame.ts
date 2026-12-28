import type { HywayFile } from "../HywayFile.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywayLanguage } from "../HywayLanguage.js";
import type { HywayMap } from "../maps/HywayMap.js";

/**
 * A game as one language writes it: the language's map, its game file, its topics in the
 * order given, every item of the game and of the wrappings (by phrase), its state and
 * options, the names the language spells its own way (its map's reserved words and what its
 * layout gives) and its layout's feature modules.
 */
export interface HywayGame {
  readonly language: HywayLanguage;
  /** The language's map, with the types the game's layout keeps its numbers in. */
  readonly map: HywayMap;
  /** The types the libraries keep values in: the map's, whatever the game's layout changes. */
  readonly libraryTypes: HywayMap["types"];
  readonly file: HywayFile;
  readonly topics: readonly HywayFile[];
  readonly items: ReadonlyMap<string, HywayItem>;
  readonly state: HywayItem;
  readonly options: HywayItem;
  readonly names: Readonly<Record<string, string>>;
  readonly features: Readonly<Record<string, string>>;
}
