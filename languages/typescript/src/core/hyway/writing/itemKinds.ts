const CREATION = "+";
const TRANSITION = "#";
const FUNCTION = "%";
const PREDICATE = "?";
const CONSTANT = "=";

const WRITTEN: ReadonlySet<string> = new Set([CREATION, TRANSITION, FUNCTION, PREDICATE]);

/** What the symbol of an item's kind says a writer does with the item. */
export const itemKinds = {
  /** Whether the item gives a state where there was none. */
  isCreation: (kind: string): boolean => kind === CREATION,
  /** Whether the item gives a state: a new one, or the next one. */
  isStateful: (kind: string): boolean => kind === CREATION || kind === TRANSITION,
  isPredicate: (kind: string): boolean => kind === PREDICATE,
  /** Whether the item is a name for a number, a shape or a table. */
  isConstant: (kind: string): boolean => kind === CONSTANT,
  /** Whether the item is written as code of its own: it gives a state or a value. */
  isWritten: (kind: string): boolean => WRITTEN.has(kind),
  /** Whether the item is a page file's `## Board`, which draws what an engine shows. */
  isBoard: (kind: string): boolean => kind === itemKinds.board,
  /** The kind of a `## Board`, whose heading has no symbol. */
  board: "board",
} as const;
