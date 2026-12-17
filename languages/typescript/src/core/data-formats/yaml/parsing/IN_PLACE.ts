import type { ComposeOptions } from "./ComposeOptions.js";

/** Options for a node that may not seek past line breaks and may start a compact collection. */
export const IN_PLACE: ComposeOptions = { canSeek: false, canBeCompact: true };
