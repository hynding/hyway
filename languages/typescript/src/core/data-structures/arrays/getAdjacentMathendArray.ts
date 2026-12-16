import { getRequiredItem } from "./getRequiredItem.js";

export const getAdjacentMathendArray = (
  array: number[],
  isEnd = false,
  equation = (value: number) => value * 2,
  skipValue = 0,
  matchCount = 2,
): number[] => {
  const values = array.filter((value) => value !== skipValue);
  if (isEnd) {
    values.reverse();
  }
  const mathendValues: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const value = getRequiredItem(values, i);
    let currentMatchCount = 1;
    for (let j = 1; j < matchCount; j++) {
      if (value === values[i + j]) {
        currentMatchCount++;
      } else {
        break;
      }
    }
    if (currentMatchCount === matchCount) {
      mathendValues.push(equation(value));
    } else {
      mathendValues.push(value);
    }
    i += currentMatchCount - 1;
  }
  while (mathendValues.length < array.length) {
    mathendValues.push(skipValue);
  }
  return !isEnd ? mathendValues : mathendValues.reverse();
};
