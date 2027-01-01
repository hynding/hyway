const PERCENT = 100;

/** A share from 0 to 1 in percent. */
export const getReadableShare = (share: number): string =>
  `${Math.round(share * PERCENT).toString()}%`;
