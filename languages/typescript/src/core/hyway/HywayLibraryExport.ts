import type { HywayLanguage } from "./HywayLanguage.js";

/** Something a library exports: its language, the folder it is in as every language's docs write it (`core/math/ramp`) and its name. */
export interface HywayLibraryExport {
  readonly language: HywayLanguage;
  readonly folder: string;
  readonly name: string;
}
