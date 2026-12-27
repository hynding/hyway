import type { hywayMapKeys } from "./hywayMapKeys.js";

type Keys = typeof hywayMapKeys;
type Texts<Section extends keyof Keys> = Readonly<Record<Keys[Section][number], string>>;

/**
 * How one language spells what every game says: the name it gives a phrase, by what the
 * phrase stands for; its types, values and simplest operations; and the phrases that it
 * cannot use as names, with the names to use for them.
 */
export interface HywayMap {
  readonly naming: Readonly<Record<Keys["naming"][number], (phrase: string) => string>>;
  readonly types: Texts<"types">;
  readonly values: Texts<"values">;
  readonly operations: Texts<"operations">;
  readonly reserved: Readonly<Record<string, string>>;
}
