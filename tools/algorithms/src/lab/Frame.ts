import type { Mark } from "./Mark.ts";
import type { Table } from "./Table.ts";

/** What a lab shows at one step. It is plain data: the view draws it, and nothing else does. */
export interface Frame {
  /** In one sentence, what the scene shows. */
  readonly note: string;
  /** The later marks over the earlier ones. */
  readonly marks: readonly Mark[];
  /** Names and what they come to. */
  readonly facts: readonly (readonly [name: string, value: string])[];
  readonly table?: Table;
}
