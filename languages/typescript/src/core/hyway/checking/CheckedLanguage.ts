import type { HywayItem } from "../HywayItem.js";
import type { HywayLanguage } from "../HywayLanguage.js";
import type { HywayDialect } from "./HywayDialect.js";

/** What a wrapping is checked with: a language, how it declares things, and every wrapping by its phrase. */
export interface CheckedLanguage {
  readonly language: HywayLanguage;
  readonly dialect: HywayDialect;
  readonly items: ReadonlyMap<string, HywayItem>;
}
