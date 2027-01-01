import { toCamelCase } from "@/core/patterns/naming-conventions/toCamelCase";
import { parseNumbers } from "../machine-learning/parsing";

const PLACES = 1e6;

/** A number rounded to 6 places, without a sign on 0. */
export const getRoundedText = (value: number): string =>
  String(Math.round(value * PLACES) / PLACES + 0);

/** Numbers rounded to 6 places, written "1,2.5,3". */
export const getNumbersText = (values: readonly number[]): string =>
  values.map(getRoundedText).join(",");

/** Points written "1,2 3,4", or parted by another text. */
export const getRowsText = (rows: readonly (readonly number[])[], separator = " "): string =>
  rows.map(getNumbersText).join(separator);

/** Rows of numbers written "1,2 3,4", or parted by another text. */
export const parseRows = (text: string, separator = " "): number[][] =>
  text === "" ? [] : text.split(separator).map(parseNumbers);

/** Options from a two-column table of canonical option names and numbers. */
export const parseNumberOptions = (rows: readonly (readonly string[])[]): Record<string, number> =>
  Object.fromEntries(rows.map(([name = "", value = ""]) => [toCamelCase(name), Number(value)]));
