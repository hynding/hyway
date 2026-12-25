import type { HywayItem } from "../HywayItem.js";

const DEQUE = "VecDeque";

/** Whether Rust keeps the state's field in a collection that grows and shrinks at both ends. */
export function isRustDeque(state: HywayItem, field: string): boolean {
  const written = state.fields.find(({ name }) => name === field)?.keys.rust ?? "";
  return written.startsWith(DEQUE);
}
