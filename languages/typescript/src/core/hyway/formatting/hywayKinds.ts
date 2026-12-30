/** The symbol of each kind of item, by every word that is accepted for it. */
const SYMBOLS: Readonly<Record<string, string>> = {
  function: "%",
  f: "%",
  fn: "%",
  predicate: "?",
  transition: "#",
  t: "#",
  trans: "#",
  creation: "+",
  type: "@",
  choice: "|",
  constant: "=",
  options: "*",
  state: "$",
  events: "!",
};

const LOGIC_KINDS = "%?#+";
const FIELD_KINDS = "@*$!|";

/** What the kinds of items are called, and what an item of one holds. */
export const hywayKinds = {
  /** The symbol a kind's word or symbol stands for; null when it is neither. */
  findSymbol: (kind: string): string | null =>
    Object.values(SYMBOLS).includes(kind) ? kind : (SYMBOLS[kind] ?? null),
  /** Whether an item of the kind holds sentences. */
  isLogic: (kind: string): boolean => kind !== "" && LOGIC_KINDS.includes(kind),
  /** Whether an item of the kind holds fields or choice words. */
  isFields: (kind: string): boolean => kind !== "" && FIELD_KINDS.includes(kind),
  constant: "=",
  events: "!",
  choice: "|",
  picture: "&",
} as const;
