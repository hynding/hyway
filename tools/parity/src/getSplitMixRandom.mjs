/**
 * The numbers `hyway-core`'s `SeededRng` gives for `seed`, so that the TypeScript engine draws what
 * the Rust one draws. The page runs this function from its source, so it uses nothing around it.
 */
export const getSplitMixRandom = (seed) => {
  const mask = (1n << 64n) - 1n;
  let state = BigInt(seed);
  return () => {
    state = (state + 0x9e3779b97f4a7c15n) & mask;
    let mixed = state;
    mixed = ((mixed ^ (mixed >> 30n)) * 0xbf58476d1ce4e5b9n) & mask;
    mixed = ((mixed ^ (mixed >> 27n)) * 0x94d049bb133111ebn) & mask;
    mixed ^= mixed >> 31n;
    return Number(mixed >> 11n) / 2 ** 53;
  };
};
