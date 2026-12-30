import type { HywayAction } from "../HywayAction.js";
import type { HywayItem } from "../HywayItem.js";
import type { HywayPicture } from "../HywayPicture.js";
import type { HywayMap } from "../maps/HywayMap.js";

/**
 * What a writer needs to write one item: the item, the game's state and options, every
 * item it may call or name (by phrase), the names its language's layout sets, the language's
 * map, and the type of each name the item's sentences have introduced so far (`locals`, which
 * a writer fills as it goes).
 */
export interface HywayScope {
  readonly item: HywayItem;
  readonly state: HywayItem;
  readonly options: HywayItem;
  readonly items: ReadonlyMap<string, HywayItem>;
  readonly names: Readonly<Record<string, string>>;
  readonly map: HywayMap;
  /** The types the libraries keep values in: the map's, whatever the game's layout changes. */
  readonly libraryTypes: HywayMap["types"];
  readonly locals: Map<string, string>;
  /** Whether no function may change a list it is handed or gives, as on a page, which shows the game's. */
  readonly hasReadonlyLists?: boolean;
  /** What a page's `## Pictures` says of each, by name; only a page has any. */
  readonly pictures?: ReadonlyMap<string, HywayPicture>;
  /** Writes what a press of a picture does; only a game's board has one. */
  readonly getPress?: (action: HywayAction) => string;
}
