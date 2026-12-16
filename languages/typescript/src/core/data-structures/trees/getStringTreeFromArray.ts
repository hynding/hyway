import { getStringSplitArray } from "../arrays/getStringSplitArray.js";
import type { StringTree } from "./StringTree.js";
import type { StringTreeFromArrayOptions } from "./StringTreeFromArrayOptions.js";

const defaultOptions = {
  maxKeyLength: 1,
  getEndKey: (wordArray: string[]) => wordArray.length,
  getEndValue: () => 1,
};

/** A tree of `array`'s words, split into keys of `maxKeyLength` characters. */
export const getStringTreeFromArray = (
  array: string[],
  options: StringTreeFromArrayOptions = defaultOptions,
): StringTree => {
  // A key length of 0 can't split a word, so it falls back to the default like a missing one.
  const maxKeyLength =
    options.maxKeyLength === undefined || options.maxKeyLength === 0
      ? defaultOptions.maxKeyLength
      : options.maxKeyLength;
  const getEndKey = options.getEndKey ?? defaultOptions.getEndKey;
  const getEndValue = options.getEndValue ?? defaultOptions.getEndValue;
  const wordCharacterMap: StringTree = {};
  array.forEach((word) => {
    let currentMap: StringTree = wordCharacterMap;
    getStringSplitArray(word, maxKeyLength).forEach((splitString, index, splitArray) => {
      currentMap[splitString] ??= {};
      currentMap = currentMap[splitString] as StringTree;
      if (index === splitArray.length - 1) {
        const key = getEndKey(splitArray);
        currentMap[key] = getEndValue(splitArray);
      }
    });
  });
  return wordCharacterMap;
};
