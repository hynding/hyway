import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import { toPascalCase } from "../../../patterns/naming-conventions/toPascalCase.js";
import { getFound } from "../getFound.js";
import type { HywayGame } from "../HywayGame.js";
import type { RustExpressions } from "../RustExpressions.js";
import { typeNames } from "../typeNames.js";
import { getBoundName } from "./getBoundName.js";
import { getFlatInputs } from "./getFlatInputs.js";
import { getWordReaderName } from "./getWordReaderName.js";
import type { HywayDone } from "./HywayDone.js";

const LANGUAGE = "rust";
/** What a word the host gave is called once it is read. */
const READ = "read";

type Input = HywayDone["inputs"][number];

/** Whose options and random a start takes: `path` leads to them, and `isKeeping` says they are used again. */
interface Owner {
  readonly path: "" | "self.";
  readonly isKeeping: boolean;
}

const SELF: Owner = { path: "self.", isKeeping: true };

const toSnakeCase = (phrase: string): string => phrase.replaceAll(" ", "_");

/** Writes what a game's Rust bindings do for a host: one method per transition. */
export class RustBindingDoes {
  private readonly game: HywayGame;
  private readonly expressions: RustExpressions;

  constructor(game: HywayGame, expressions: RustExpressions) {
    this.game = game;
    this.expressions = expressions;
  }

  /** The function that reads a word of the choice `type`, as TypeScript spells it, for the methods that take one. */
  getReaderLines(type: string): string[] {
    const choice = getFound(this.game.items.get(type), `an item called "${type}"`);
    const name = this.expressions.getTypeName(type);
    return [
      `fn ${getWordReaderName(type)}(name: &str) -> Option<${name}> {`,
      "match name {",
      ...choice.fields.map(
        (word) =>
          `"${toCamelCase(word.name)}" => Some(${name}::${word.keys[LANGUAGE] ?? toPascalCase(word.name)}),`,
      ),
      "_ => None,",
      "}",
      "}",
    ];
  }

  /**
   * The lines that start a new game from `owner`'s options and random. A game there is gets
   * the new state; where there is none yet, the state is a local.
   */
  getStartLines(start: HywayDone, owner: Owner): string[] {
    const { path } = owner;
    const values = start.inputs.map((input) =>
      input.kind === "random" ? `&mut ${path}rng` : this.getStartOptions(start, input, owner),
    );
    const state = this.expressions.getTypeName(this.game.state.phrase);
    const call = `${state}::${this.expressions.getItemName(start.item)}(${values.join(", ")})`;
    if (!start.isEventful) return [path === "" ? `let state = ${call};` : `self.state = ${call};`];
    if (path === "") return [`let (state, _) = ${call};`];
    if (!start.isReporting) return [`let (state, _) = ${call};`, "self.state = state;"];
    return [`let (state, events) = ${call};`, "self.state = state;", "flat_events(&events)"];
  }

  /** The method for one thing the engine does, under the item's description. */
  getLines(done: HywayDone): string[] {
    const name = getBoundName(done.name, this.game.map);
    const answer = done.isAnswering ? " -> bool" : "";
    const given = done.isReporting ? " -> Vec<f64>" : answer;
    if (done.isStarting) {
      return [`pub fn ${name}(&mut self)${given} {`, ...this.getStartLines(done, SELF), "}"];
    }
    const taken = getFlatInputs(done).map(
      (flat) => `${toSnakeCase(flat.name)}: ${this.getTakenType(flat)}`,
    );
    return [
      ...done.item.description.map((line) => `/// ${line}`),
      `pub fn ${name}(${["&mut self", ...taken].join(", ")})${given} {`,
      ...this.getBody(done),
      "}",
    ];
  }

  /** The options a start takes: its own where it keeps them, which `owner` or a later line still needs. */
  private getStartOptions(start: HywayDone, input: Input, owner: Owner): string {
    const { ownership } = this.expressions;
    if (ownership.isLent(start.item, input)) return `&${owner.path}options`;
    const isMoved = !owner.isKeeping || ownership.isCopied(input.type);
    return `${owner.path}options${isMoved ? "" : ".clone()"}`;
  }

  /** The type of one flat value: the number's own, or a text for a word. */
  private getTakenType({ input, number }: ReturnType<typeof getFlatInputs>[number]): string {
    const { numbers } = this.expressions;
    if (number !== null) {
      return numbers.getMember(this.game.items.get(number.owner), number.path.at(-1) ?? "");
    }
    return input.kind === "number" ? numbers.getKept(input.type, undefined) : "&str";
  }

  /** What the transition is handed for one input, a shape made again from its numbers. */
  private getHanded(done: HywayDone, input: Input): string {
    if (input.kind === "random") return "&mut self.rng";
    if (input.kind === "number") return toSnakeCase(input.name);
    if (input.kind !== "shape") return READ;
    const borrow = this.expressions.ownership.isLent(done.item, input) ? "&" : "";
    return `${borrow}${this.getMade(input.type, input.name)}`;
  }

  /** A shape made of the numbers whose names start with `name`, inner shapes and all. */
  private getMade(type: string, name: string): string {
    const pairs = (this.game.items.get(type)?.fields ?? []).map((field) => {
      const flat = `${name} ${field.name}`;
      const value = typeNames.isNumber(field.type)
        ? toSnakeCase(flat)
        : this.getMade(field.type, flat);
      return `${toSnakeCase(field.name)}: ${value}`;
    });
    return `${this.expressions.getTypeName(type)} { ${pairs.join(", ")} }`;
  }

  private getBody(done: HywayDone): string[] {
    const values = done.inputs.map((input) => this.getHanded(done, input));
    const transition = `self.state.${this.expressions.getItemName(done.item)}(${values.join(", ")})`;
    const call = done.isReporting ? `flat_events(&${transition})` : transition;
    const word = done.inputs.find((input) => input.kind === "choice");
    if (word === undefined) return [done.isAnswering || done.isReporting ? call : `${call};`];
    const reading = `${getWordReaderName(word.type)}(${toSnakeCase(word.name)})`;
    if (done.isReporting) return [`${reading}.map_or_else(Vec::new, |${READ}| ${call})`];
    if (done.isAnswering) return [`${reading}.is_some_and(|${READ}| ${call})`];
    return [`if let Some(${READ}) = ${reading} {`, `${call};`, "}"];
  }
}
