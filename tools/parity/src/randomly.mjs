/** Choices made with an injected source of numbers in [0, 1). */
export const randomly = {
  integer: (random, least, most) => least + Math.floor(random() * (most - least + 1)),
  item: (random, items) => items[Math.floor(random() * items.length)],
  isLikely: (random, chance) => random() < chance,
};
