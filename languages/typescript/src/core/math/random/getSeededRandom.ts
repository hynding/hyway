/** mulberry32's constants: the state's step, its three xor-shift amounts and the odd multiplier mask. */
const STATE_INCREMENT = 0x6d2b79f5;
const FIRST_SHIFT = 15;
const SECOND_SHIFT = 7;
const FINAL_SHIFT = 14;
const SECOND_MULTIPLIER_MASK = 61;
/** 2^32: dividing an unsigned 32-bit integer by it gives a number in [0, 1). */
const UINT32_RANGE = 0x1_0000_0000;

/** Deterministic seedable generator (mulberry32) returning numbers in [0, 1). Useful for tests and replays. */
export const getSeededRandom = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + STATE_INCREMENT) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> FIRST_SHIFT), t | 1);
    t ^= t + Math.imul(t ^ (t >>> SECOND_SHIFT), t | SECOND_MULTIPLIER_MASK);
    return ((t ^ (t >>> FINAL_SHIFT)) >>> 0) / UINT32_RANGE;
  };
};
