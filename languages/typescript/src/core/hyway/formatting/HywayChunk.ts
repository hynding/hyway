/** A run of lines of a hyway block that says one thing about its item or section. */
export interface HywayChunk {
  readonly kind:
    "logic" | "fields" | "wraps" | "native" | "settings" | "steps" | "scenario" | "unknown";
  readonly text: string;
}
