/** The `%YAML` and `%TAG` directives before a document. */
export interface Directives {
  count: number;
  /** `%TAG` handles and the prefixes they stand for. */
  handles: Map<string, string>;
}
