import assert from "assert";
import { Then } from "@cucumber/cucumber";
import { LENGTH_UNITS } from "@/core/constants/units/LENGTH_UNITS";
import type { LengthUnit } from "@/core/constants/units/LengthUnit";
import { MASS_UNITS } from "@/core/constants/units/MASS_UNITS";
import { METERS_PER_LENGTH_UNIT } from "@/core/constants/units/METERS_PER_LENGTH_UNIT";
import { TIME_UNITS } from "@/core/constants/units/TIME_UNITS";

const TOLERANCE = 1e-9;

/** The unit tables by canonical kind. */
const UNITS: Partial<Record<string, Partial<Record<string, string>>>> = {
  length: LENGTH_UNITS,
  mass: MASS_UNITS,
  time: TIME_UNITS,
};

/** Whether `symbol` is a length unit. */
const isLengthUnit = (symbol: string): symbol is LengthUnit => symbol in METERS_PER_LENGTH_UNIT;

Then(
  "the {word} unit {string} should be {string}",
  function (kind: string, name: string, symbol: string) {
    assert.strictEqual(UNITS[kind]?.[name], symbol);
  },
);

Then(
  "{float} {string} should be {float} meters",
  function (amount: number, unit: string, meters: number) {
    assert.ok(isLengthUnit(unit), `"${unit}" is not a length unit`);
    assert.ok(Math.abs(amount * METERS_PER_LENGTH_UNIT[unit] - meters) < TOLERANCE);
  },
);
