import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import { toPascalCase } from "../../../patterns/naming-conventions/toPascalCase.js";
import { getFound } from "../getFound.js";
import type { HywayGame } from "../HywayGame.js";
import type { RustExpressions } from "../RustExpressions.js";
import { getBoundName } from "./getBoundName.js";
import { getHostInputs } from "./getHostInputs.js";
import type { HywayDone } from "./HywayDone.js";

const LANGUAGE = "rust";
/** What a word the host gave is called once it is read. */
const READ = "read";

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
      `fn ${this.getReaderName(type)}(name: &str) -> Option<${name}> {`,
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
   * The lines that start a new game from `owner`'s options and random: `owner` is "self."
   * for a game there is, which is given the new state, and "" where the state is a local.
   */
  getStartLines(start: HywayDone, owner: string): string[] {
    const values = start.inputs.map((input) =>
      input.kind === "random" ? `&mut ${owner}rng` : `${owner}options`,
    );
    const state = this.expressions.getTypeName(this.game.state.phrase);
    const call = `${state}::${this.expressions.getItemName(start.item)}(${values.join(", ")})`;
    if (!start.isEventful) return [owner === "" ? `let state = ${call};` : `self.state = ${call};`];
    if (owner === "") return [`let (state, _) = ${call};`];
    if (!start.isReporting) return [`let (state, _) = ${call};`, "self.state = state;"];
    return [`let (state, events) = ${call};`, "self.state = state;", "flat_events(&events)"];
  }

  /** The method for one thing the engine does, under the item's description. */
  getLines(done: HywayDone): string[] {
    const name = getBoundName(done.name, this.game.map);
    const answer = done.isAnswering ? " -> bool" : "";
    const given = done.isReporting ? " -> Vec<f64>" : answer;
    if (done.isStarting) {
      return [`pub fn ${name}(&mut self)${given} {`, ...this.getStartLines(done, "self."), "}"];
    }
    const { numbers } = this.expressions;
    const taken = getHostInputs(done).map((input) => {
      const type = input.kind === "number" ? numbers.getKept(input.type, undefined) : "&str";
      return `${toSnakeCase(input.name)}: ${type}`;
    });
    return [
      ...done.item.description.map((line) => `/// ${line}`),
      `pub fn ${name}(${["&mut self", ...taken].join(", ")})${given} {`,
      ...this.getBody(done),
      "}",
    ];
  }

  private getReaderName(type: string): string {
    return `parse_${toSnakeCase(type)}`;
  }

  private getBody(done: HywayDone): string[] {
    const values = done.inputs.map((input) => {
      if (input.kind === "number") return toSnakeCase(input.name);
      return input.kind === "random" ? "&mut self.rng" : READ;
    });
    const transition = `self.state.${this.expressions.getItemName(done.item)}(${values.join(", ")})`;
    const call = done.isReporting ? `flat_events(&${transition})` : transition;
    const word = done.inputs.find((input) => input.kind === "choice");
    if (word === undefined) return [done.isAnswering || done.isReporting ? call : `${call};`];
    const reading = `${this.getReaderName(word.type)}(${toSnakeCase(word.name)})`;
    if (done.isReporting) return [`${reading}.map_or_else(Vec::new, |${READ}| ${call})`];
    if (done.isAnswering) return [`${reading}.is_some_and(|${READ}| ${call})`];
    return [`if let Some(${READ}) = ${reading} {`, `${call};`, "}"];
  }
}
