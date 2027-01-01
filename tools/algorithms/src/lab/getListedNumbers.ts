/** The numbers of a drawing, which puts spaces between them. */
export const getListedNumbers = (list = ""): number[] =>
  list
    .split(" ")
    .filter((text) => text !== "")
    .map(Number);
