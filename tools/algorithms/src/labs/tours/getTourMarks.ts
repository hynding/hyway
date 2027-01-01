import { getRequiredItem, type Vector } from "hyway/core";
import type { Mark } from "../../lab/Mark.ts";
import { PLACE_RADIUS } from "./constants.ts";
import type { FoundTour } from "./FoundTour.ts";

/** A trail weaker than this share of the strongest is not drawn. */
const LEAST_TRAIL = 0.04;

const getTrailMarks = (places: readonly Vector[], trails: FoundTour["trails"] = []): Mark[] => {
  const strongest = Math.max(...trails.flat());
  return trails.flatMap((row, from) =>
    row.slice(0, from).flatMap((trail, to): Mark[] => {
      const strength = trail / strongest;
      if (strength < LEAST_TRAIL) return [];
      const points = [getRequiredItem(places, from), getRequiredItem(places, to)];
      return [{ kind: "line", points, tone: "third", stroke: "thick", strength }];
    }),
  );
};

/** The places, the way round them, and the ants' trails. */
export const getTourMarks = (places: readonly Vector[], { tour, trails }: FoundTour): Mark[] => {
  const way = tour.map((place) => getRequiredItem(places, place));
  const isWhole = way.length === places.length;
  const line: Mark = {
    kind: "line",
    points: isWhole ? [...way, ...way.slice(0, 1)] : way,
    tone: "second",
  };
  return [
    ...getTrailMarks(places, trails),
    line,
    ...places.map((place): Mark => ({
      kind: "dot",
      ...place,
      radius: PLACE_RADIUS,
      tone: "strong",
    })),
  ];
};
