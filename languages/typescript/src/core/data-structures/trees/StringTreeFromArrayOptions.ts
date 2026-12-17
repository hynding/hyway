/** How `getStringTreeFromArray` splits words and marks where each one ends. */
export interface StringTreeFromArrayOptions {
  /** Characters per key; 0 or missing means 1. */
  maxKeyLength?: number;
  getEndKey?: (wordArray: string[]) => number | string;
  getEndValue?: (wordArray?: string[]) => boolean | number | string;
}
