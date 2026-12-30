import { getSettingFields } from "./getSettingFields.js";

/**
 * What the player has put in the fields of a form, each read by its name. Throws a TypeError for a
 * name that no such field has.
 */
export class SettingsForm {
  constructor(private readonly form: HTMLFormElement) {}

  /** The number in a field; NaN while it holds none. */
  getNumber(name: string): number {
    return this.getField(name, "number").valueAsNumber;
  }

  /** The number in a field, or null while the box beside it, which says there is none, is ticked. */
  findNumber(name: string): number | null {
    return this.getField(name, "checkbox").checked ? null : this.getNumber(name);
  }

  /** Whether a box is ticked. One the player is not shown is not. */
  isTicked(name: string): boolean {
    const box = this.getField(name, "checkbox");
    return box.checked && box.closest("label")?.hidden !== true;
  }

  /** Which of `words` are ticked, each of which has a box of its own. */
  getTicked<Word extends string>(name: string, words: readonly Word[]): Word[] {
    const ticked = getSettingFields(this.form, name)
      .filter(({ checked }) => checked)
      .map(({ value }) => value);
    return words.filter((word) => ticked.includes(word));
  }

  private getField(name: string, type: "number" | "checkbox"): HTMLInputElement {
    const field = getSettingFields(this.form, name).find((input) => input.type === type);
    if (field === undefined) throw new TypeError(`No ${type} of the settings is named "${name}"`);
    return field;
  }
}
