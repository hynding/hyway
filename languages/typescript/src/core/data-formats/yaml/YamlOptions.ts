/** How YAML text is written. The defaults match js-yaml's `dump`. */
export interface YamlOptions {
  /** Spaces per indentation level, at least 1. Default 2. */
  readonly indent?: number;
  /** Sorts mapping keys. Default false: keys keep their order. */
  readonly sortKeys?: boolean;
  /** Preferred line width before long strings are folded, or -1 to never fold. Default 80. */
  readonly lineWidth?: number;
}
