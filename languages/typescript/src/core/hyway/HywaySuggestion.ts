/**
 * Something an editor may offer to write next: its words, what they are, and a line about it:
 * what an item takes and gives, or a field's own `about`. A `step` is a step's sentence with its
 * placeholders as `_name_`, a `word` one that begins a sentence and a `name` one that the item
 * being written introduced.
 */
export interface HywaySuggestion {
  readonly text: string;
  readonly kind:
    | "type"
    | "item"
    | "transition"
    | "event"
    | "field"
    | "choice word"
    | "picture"
    | "step"
    | "word"
    | "name";
  readonly about: string;
}
