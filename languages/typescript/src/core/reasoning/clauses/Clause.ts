/**
 * Statements of which at least one holds. A statement is a number from 1, and its opposite is the
 * same number below 0: `[1, -2]` says that 1 holds or 2 does not.
 */
export type Clause = readonly number[];
