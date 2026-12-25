import type { HywayItem } from "../HywayItem.js";

const ITERATOR = "impl IntoIterator<";

/** Whether the Rust export the item wraps goes through its input at `index` once, uncollected. */
export function isTakingRustIterator(item: HywayItem | undefined, index: number): boolean {
  const name = item?.inputs[index]?.name ?? "";
  return item?.wraps.rust?.taking[name]?.startsWith(ITERATOR) === true;
}
