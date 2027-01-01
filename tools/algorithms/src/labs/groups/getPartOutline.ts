import { type GaussianPart, getCholeskyFactor, getDotProduct, type Vector } from "hyway/core";
import { PLOT } from "../samples/constants.ts";

const POINT_COUNT = 48;
/** About seven samples of eight are within two deviations. */
const DEVIATIONS = 2;

/** The line around most of what a part of a Gaussian mixture stands for. */
export const getPartOutline = ({ mean, covariance }: GaussianPart): Vector[] => {
  const factor = getCholeskyFactor(covariance);
  if (factor === null) return [];
  const [across = 0, up = 0] = mean;
  return Array.from({ length: POINT_COUNT + 1 }, (_, index) => {
    const angle = (2 * Math.PI * index) / POINT_COUNT;
    const round = [DEVIATIONS * Math.cos(angle), DEVIATIONS * Math.sin(angle)];
    // A row of the factor ends at its diagonal.
    const [x = 0, y = 0] = factor.map((row) => getDotProduct(row, round.slice(0, row.length)));
    return PLOT.getPlace([across + x, up + y]);
  });
};
