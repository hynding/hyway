import {
  getMatrixProduct,
  getNonnegativeFactors,
  getPrincipalComponents,
  getProjectedSample,
  type Matrix,
} from "hyway/core";
import { getNumberValue } from "../../lab/getNumberValue.ts";
import { getValuesRandom } from "../../lab/getValuesRandom.ts";
import type { LabMethod } from "../../lab/LabMethod.ts";
import type { LabValues } from "../../lab/LabValues.ts";

/** Parts of pictures, and the pictures put together from them. */
interface FoundParts {
  readonly parts: Matrix;
  readonly rebuilt: Matrix;
}

interface PartMethod extends LabMethod {
  readonly note: string;
  readonly getFound: (pictures: Matrix, partCount: number, values: LabValues) => FoundParts;
}

/** The methods that take pictures apart. */
export const PART_METHODS: Readonly<Record<string, PartMethod>> = {
  factors: {
    label: "Non-negative factors",
    sources: ["machine-learning/components/getNonnegativeFactors"],
    note: "Parts can only be added, never taken away, so they come out as strokes that digits share.",
    getFound: (pictures, partCount, values) => {
      const roundCount = getNumberValue(values, "rounds");
      const options = { partCount, roundCount };
      const { weights, parts } = getNonnegativeFactors(pictures, options, getValuesRandom(values));
      return { parts, rebuilt: getMatrixProduct(weights, parts) };
    },
  },
  components: {
    label: "Principal components",
    sources: [
      "machine-learning/components/getPrincipalComponents",
      "machine-learning/components/getProjectedSample",
    ],
    note: "Each part is the direction in which the digits still differ most: blue is added to the mean digit, orange taken away.",
    getFound: (pictures, partCount) => {
      const principal = getPrincipalComponents(pictures, partCount);
      const projected = pictures.map((picture) => getProjectedSample(principal, picture));
      const differences = getMatrixProduct(projected, principal.components);
      const rebuilt = differences.map((row) =>
        row.map((value, pixel) => value + (principal.means[pixel] ?? 0)),
      );
      return { parts: principal.components, rebuilt };
    },
  },
};
