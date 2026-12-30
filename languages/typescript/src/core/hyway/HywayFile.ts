import type { HywayArtwork } from "./HywayArtwork.js";
import type { HywayEngine } from "./HywayEngine.js";
import type { HywayItem } from "./HywayItem.js";
import type { HywayLook } from "./HywayLook.js";
import type { HywayPage } from "./HywayPage.js";
import type { HywayPicture } from "./HywayPicture.js";
import type { HywaySentence } from "./HywaySentence.js";
import type { HywayStep } from "./HywayStep.js";

/**
 * A hyway file as read: its title and description, its items in order, its scenario blocks
 * as written, the steps under its `## Steps`, and what its layout gives: the order its
 * topics are written in, and by language the names it spells its own way
 * (`names.rust["grid point"]`), the modules it builds only with a feature, by feature
 * (`features.rust.wasm`), and what it keeps hyway's own types in where that is not what its
 * map says (`types.rust.integer`). `engine` is what its `## Engine` says a host reads and does, or
 * null when it has none. `page` is what its `## Page` says a player sees and does, null when it
 * has none, `board` the sentences of its `## Board`, which draw the game, `pictures` what its
 * `## Pictures` says of the pictures they draw, and `look` what its `## Look` says of the page's
 * styles, null when it has none. `artwork` is what draws the pictures themselves, null for a file
 * that draws none.
 */
export interface HywayFile {
  readonly title: string;
  readonly description: readonly string[];
  readonly items: readonly HywayItem[];
  readonly scenarios: readonly string[];
  readonly steps: readonly HywayStep[];
  readonly topics: readonly string[];
  readonly names: Readonly<Record<string, Readonly<Record<string, string>>>>;
  readonly features: Readonly<Record<string, Readonly<Record<string, string>>>>;
  readonly types: Readonly<Record<string, Readonly<Record<string, string>>>>;
  readonly engine: HywayEngine | null;
  readonly page: HywayPage | null;
  readonly board: readonly HywaySentence[];
  readonly pictures: readonly HywayPicture[];
  readonly look: HywayLook | null;
  readonly artwork: HywayArtwork | null;
}
