import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import { toPascalCase } from "../../../patterns/naming-conventions/toPascalCase.js";
import type { HywayItem } from "../../HywayItem.js";
import { getFound } from "../getFound.js";
import type { HywayGame } from "../HywayGame.js";
import { getRustPanicsSection } from "../getRustPanicsSection.js";
import type { RustExpressions } from "../RustExpressions.js";
import { isRustDeque } from "../isRustDeque.js";
import { typeNames } from "../typeNames.js";
import { getBoundName } from "./getBoundName.js";
import type { HywayShown } from "./HywayShown.js";
import type { RustFlatValues } from "./RustFlatValues.js";

type Kind = HywayShown["kind"];

const LANGUAGE = "rust";
const EACH = "each";

/** `"a"`, `"b"` or `"c"`: the words as TypeScript spells them, as a sentence lists them. */
const getListed = (words: readonly string[]): string => {
  const quoted = words.map((word) => `\`"${toCamelCase(word)}"\``);
  const last = quoted.pop() ?? "";
  return quoted.length === 0 ? last : `${quoted.join(", ")} or ${last}`;
};

/** Writes what a game's Rust bindings show a host: one method with no input per value. */
export class RustBindingShows {
  private readonly game: HywayGame;
  private readonly expressions: RustExpressions;
  private readonly values: Readonly<Record<Kind, (shown: HywayShown) => string>>;
  private readonly flat: RustFlatValues;
  private readonly notes: Readonly<Record<Kind, (shown: HywayShown) => string>>;

  constructor(game: HywayGame, expressions: RustExpressions, flat: RustFlatValues) {
    this.game = game;
    this.expressions = expressions;
    this.flat = flat;
    this.values = {
      plain: (shown) => this.getPath(shown),
      optionalPlain: (shown) => this.getPath(shown),
      choice: (shown) => this.getWord(shown, this.getPath(shown)),
      optionalChoice: (shown) =>
        `${this.getPath(shown)}.map(|${EACH}| ${this.getWord(shown, EACH)})`,
      flat: (shown) =>
        [
          `let shown = &${this.getPath(shown)};`,
          "let mut numbers = Vec::new();",
          "let flat = &mut numbers;",
          ...flat.getPushLines({ type: shown.type, path: "shown", isBorrowed: true }),
          "numbers",
        ].join("\n"),
    };
    this.notes = {
      plain: () => "",
      optionalPlain: () => "`undefined` when there is none.",
      choice: (shown) => `${this.getWords(shown)}.`,
      optionalChoice: (shown) => `${this.getWords(shown)}, or \`undefined\` when there is none.`,
      flat: () => "As one flat array, each list after its length.",
    };
  }

  /** The method that shows every value of a snapshot at once, so that a host crosses over once for all. */
  getSnapshotLines(shows: readonly HywayShown[]): string[] {
    const names = shows.map(({ name }) => `\`${name}\``).join(", ");
    const description = [
      "All that a renderer reads, as one flat array: a list after its length, a choice as its place",
      "among its words, and what may be nothing after a 1 or as a 0. In order:",
      `${names}.`,
    ];
    const pushed = shows.flatMap((shown) => this.flat.getPushLines(this.getFlatValue(shown)));
    return [
      ...description.map((line) => `/// ${line}`),
      ...getRustPanicsSection(pushed, description),
      "#[must_use]",
      "pub fn snapshot(&self) -> Vec<f64> {",
      "let mut numbers = Vec::new();",
      "let flat = &mut numbers;",
      ...pushed,
      "numbers",
      "}",
    ];
  }

  private getFlatValue(shown: HywayShown): Parameters<RustFlatValues["getPushLines"]>[0] {
    const { numbers, scope } = this.expressions;
    const { source, type } = shown;
    const kept = typeNames.isList(type) ? numbers.getItemType(source) : numbers.getNatural(source);
    return {
      type,
      path: this.getPath(shown),
      isBorrowed: false,
      isDeque: source.kind === "name" && isRustDeque(scope.state, source.name),
      ...(kept === "" ? {} : { kept }),
    };
  }

  /** The method that shows one value, under what a host should know of it. */
  getLines(shown: HywayShown): string[] {
    const [first = "", ...others] = shown.about;
    const note = [this.notes[shown.kind](shown), first].filter((part) => part !== "").join(" ");
    const description = [note, ...others].filter((line) => line !== "");
    const value = this.values[shown.kind](shown);
    return [
      ...description.map((line) => `/// ${line}`),
      ...getRustPanicsSection(value.split("\n"), description),
      "#[must_use]",
      `pub fn ${getBoundName(shown.name, this.game.map)}(&self) -> ${this.getType(shown)} {`,
      value,
      "}",
    ];
  }

  /** The type the method gives. */
  private getType(shown: HywayShown): string {
    const type = this.getPresentType(shown);
    const isWrapped = shown.kind === "optionalPlain" || shown.kind === "optionalChoice";
    return isWrapped ? `Option<${type}>` : type;
  }

  /** What the method gives when there is a value: its own type, a text for a word, numbers for a shape. */
  getPresentType(shown: HywayShown): string {
    if (shown.kind === "flat") return "Vec<f64>";
    if (shown.kind === "choice" || shown.kind === "optionalChoice") return "String";
    const isYesOrNo = typeNames.getPresent(shown.type) === typeNames.yesOrNo;
    return isYesOrNo ? "bool" : this.expressions.numbers.getNatural(shown.source);
  }

  private getItem(phrase: string): HywayItem {
    return getFound(this.game.items.get(phrase), `an item called "${phrase}"`);
  }

  private getPath(shown: HywayShown): string {
    return this.expressions.getValue(shown.source, "");
  }

  private getWords(shown: HywayShown): string {
    const { fields } = this.getItem(typeNames.getPresent(shown.type));
    return getListed(fields.map(({ name }) => name));
  }

  /** The word of the choice `value` is, as a text. */
  private getWord(shown: HywayShown, value: string): string {
    const choice = this.getItem(typeNames.getPresent(shown.type));
    const type = this.expressions.getTypeName(choice.phrase);
    const arms = choice.fields.map(
      (word) =>
        `${type}::${word.keys[LANGUAGE] ?? toPascalCase(word.name)} => "${toCamelCase(word.name)}",`,
    );
    return [`match ${value} {`, ...arms, "}", ".to_string()"].join("\n");
  }
}
