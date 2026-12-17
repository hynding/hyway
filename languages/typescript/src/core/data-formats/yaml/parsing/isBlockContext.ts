import type { Context } from "./Context.js";

/** Whether a node in `context` may use block styles: block scalars and block collections. */
export function isBlockContext(context: Context): boolean {
  return context === "block-out" || context === "block-in";
}
