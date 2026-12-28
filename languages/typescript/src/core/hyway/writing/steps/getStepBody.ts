import { isMentioned } from "./isMentioned.js";

/**
 * One name of the world a step's code may read as a variable: the variable's `name`, how
 * the line that puts a new value in the world starts (`start`), and the `line` that makes
 * the variable from the world.
 */
interface WorldName {
  readonly name: string;
  readonly start: string;
  readonly line: string;
}

const getWith = (body: readonly string[], world: WorldName): string[] => {
  const put = body.findIndex((line) => line.startsWith(world.start));
  // A new value made from the one the world holds reads that one first.
  const made = body[put]?.slice(world.start.length) ?? "";
  if (isMentioned(made, world.name)) {
    return [...body.slice(0, put), world.line, ...body.slice(put)];
  }
  const rest = body.slice(put + 1);
  if (!isMentioned(rest.join("\n"), world.name)) return [...body];
  return [...body.slice(0, put + 1), world.line, ...rest];
};

/**
 * A step's body with a variable for each name of the world its code reads: made first, or
 * right after the line that puts the name's value in the world when the step has one.
 */
export function getStepBody(body: readonly string[], names: readonly WorldName[]): string[] {
  return names.reduce<string[]>(getWith, [...body]);
}
