import type { HywayItem } from "../HywayItem.js";

const TYPE = "@";

/**
 * Whether the item wraps a Rust type and lists none of its fields, so that nothing says what
 * it holds: it is then neither copied bit by bit nor taken to be equal to itself. A type
 * written in other words where it is used, such as a borrowed random, is left out.
 */
export const isOpaqueRustType = ({ kind, fields, wraps }: HywayItem): boolean =>
  kind === TYPE && fields.length === 0 && wraps.rust?.writtenAs === null;
