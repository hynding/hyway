const PERCENT_PER_WHOLE = 100;

/** Formats a share of a whole (0.25) as a CSS percentage ("25%"). */
export const toPercent = (share: number): string => `${share * PERCENT_PER_WHOLE}%`;
