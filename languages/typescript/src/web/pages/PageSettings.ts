import type { SettingsForm } from "./SettingsForm.js";

/** How the row of a setting is shown, by what the player has put in the others. */
interface SettingRow {
  /** Whether the player may set it; true when left out. */
  readonly isShown?: boolean;
  /** The most its number may be. One that is more is brought down to it. */
  readonly max?: number;
  readonly label?: string;
}

/**
 * The settings a player starts another game with, in the form `settings` of a page. A field has the
 * name of what it sets.
 */
export interface PageSettings {
  /** Starts a game with what the form says. A RangeError it throws is shown under the form. */
  apply(form: SettingsForm): void;
  /** The rows that depend on others, by the names of their fields, each after those it depends on. */
  readonly rows?: Readonly<Record<string, (form: SettingsForm) => SettingRow>>;
  /** Whether the page's address has the settings too, so that it brings the same game back. */
  readonly isInAddress?: boolean;
}
