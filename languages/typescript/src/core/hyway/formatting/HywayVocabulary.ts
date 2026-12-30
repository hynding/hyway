/** What the names of a game stand for, as far as `hyway format` shortens a line by them. */
export interface HywayVocabulary {
  /** Every item's phrase and every field of the state: what a bare name may already mean. */
  readonly names: ReadonlySet<string>;
  /** The fields of the options. */
  readonly options: ReadonlySet<string>;
  /** The fields of the state that hold a list. */
  readonly lists: ReadonlySet<string>;
  /** The words of every choice. */
  readonly words: ReadonlySet<string>;
  /** The fields of each type, by its name. */
  readonly fields: ReadonlyMap<string, ReadonlySet<string>>;
  /** The types of the state's fields. */
  readonly stateTypes: readonly string[];
  /** Whether anything holds a text, which a word in quotes could then be. */
  readonly hasTexts: boolean;
}
