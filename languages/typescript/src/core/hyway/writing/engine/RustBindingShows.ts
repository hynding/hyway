import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import { toPascalCase } from "../../../patterns/naming-conventions/toPascalCase.js";
import type { HywayItem } from "../../HywayItem.js";
import { getFound } from "../getFound.js";
import type { HywayGame } from "../HywayGame.js";
import { getRustPanicsSection } from "../getRustPanicsSection.js";
import type { RustExpressions } from "../RustExpressions.js";
import { typeNames } from "../typeNames.js";
import { getBoundName } from "./getBoundName.js";
import type { HywayShown } from "./HywayShown.js";
import type { RustFlatValues } from "./RustFlatValues.js";

type Kind = HywayShown["kind"];

const LANGUAGE = "rust";
const EACH = "each";

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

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
  private readonly notes: Readonly<Record<Kind, (shown: HywayShown) => string>>;

  constructor(game: HywayGame, expressions: RustExpressions, flat: RustFlatValues) {
    this.game = game;
    this.expressions = expressions;
    this.values = {
      plain: (shown) => this.getPath(shown),
      optionalPlain: (shown) => this.getPath(shown),
      choice: (shown) => this.getWord(shown, this.getPath(shown)),
      optionalChoice: (shown) =>
        `${this.getPath(shown)}.map(|${EACH}| ${this.getWord(shown, EACH)})`,
      shape: (shown) => `vec![${this.getMembers(shown, this.getPath(shown))}]`,
      shapes: (shown) =>
        `${this.getPath(shown)}.iter().flat_map(|${EACH}| [${this.getMembers(shown, EACH)}]).collect()`,
      optionalShape: (shown) =>
        `${this.getPath(shown)}.map_or_else(Vec::new, |${EACH}| vec![${this.getMembers(shown, EACH)}])`,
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
      shape: (shown) => `\`[${this.getNames(shown)}]\`.`,
      shapes: (shown) => `Flat \`[${this.getNames(shown)}, ...]\`.`,
      optionalShape: (shown) => `\`[${this.getNames(shown)}]\`, or empty when there is none.`,
      flat: () => "As one flat array, each list after its length.",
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
    if (shown.shape !== "") return `Vec<${this.getNumberType(shown)}>`;
    if (shown.kind === "choice" || shown.kind === "optionalChoice") return "String";
    const isYesOrNo = typeNames.getPresent(shown.type) === typeNames.yesOrNo;
    return isYesOrNo ? "bool" : this.getNumberType(shown);
  }

  /** The number type the value, or each field of its shape, is kept in. */
  getNumberType(shown: HywayShown): string {
    const { numbers } = this.expressions;
    if (shown.shape === "") return numbers.getNatural(shown.source);
    const shape = this.getItem(shown.shape);
    return numbers.getMember(shape, shape.fields[0]?.name ?? "");
  }

  private getItem(phrase: string): HywayItem {
    return getFound(this.game.items.get(phrase), `an item called "${phrase}"`);
  }

  private getPath(shown: HywayShown): string {
    return this.expressions.getValue(shown.source, "");
  }

  private getNames(shown: HywayShown): string {
    return this.getItem(shown.shape)
      .fields.map(({ name }) => toSnakeCase(name))
      .join(", ");
  }

  /** The fields of the shape of `owner`, in order. */
  private getMembers(shown: HywayShown, owner: string): string {
    return this.getItem(shown.shape)
      .fields.map(({ name }) => `${owner}.${toSnakeCase(name)}`)
      .join(", ");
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
