import type { HywayScope } from "./HywayScope.js";

/**
 * What `name` refers to in the scope and its type: a name a sentence introduced first, then
 * an input, then a field of the state, then a field of the options. Null when it is none of them.
 */
export function findReference(
  scope: HywayScope,
  name: string,
): { readonly owner: "local" | "input" | "state" | "options"; readonly type: string } | null {
  const isNamed = (candidate: { readonly name: string }): boolean => candidate.name === name;
  const local = scope.locals.get(name);
  if (local !== undefined) return { owner: "local", type: local };
  const input = scope.item.inputs.find(isNamed);
  if (input !== undefined) return { owner: "input", type: input.type };
  const stateField = scope.state.fields.find(isNamed);
  if (stateField !== undefined) return { owner: "state", type: stateField.type };
  const option = scope.options.fields.find(isNamed);
  return option === undefined ? null : { owner: "options", type: option.type };
}
