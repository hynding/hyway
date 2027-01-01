import type { NodeChild } from "hyway/web/renderers/NodeChild";
import type { NodeTemplate } from "hyway/web/renderers/NodeTemplate";
import type { Mark } from "../lab/Mark.ts";

/** What an attribute holds for a place or length; a tenth of a scene's unit is as fine as it shows. */
const getLength = (value: number): string => value.toFixed(1);

/** What every kind of mark has: its look, and what is said of it. */
const getLook = ({ kind, tone, strength }: Mark): Record<string, unknown> => ({
  className: `mark-${kind} tone-${tone}`,
  opacity: strength === undefined ? null : strength.toFixed(2),
});

const getSaid = ({ label }: Mark): NodeChild => (label === undefined ? null : ["title", label]);

/** The SVG element of a mark. */
export const getMarkTemplate = (mark: Mark): NodeTemplate => {
  const look = getLook(mark);
  switch (mark.kind) {
    case "cell": {
      const { x, y, width, height } = mark;
      const box = {
        x: getLength(x),
        y: getLength(y),
        width: getLength(width),
        height: getLength(height),
      };
      return ["rect", { ...look, ...box }, getSaid(mark)];
    }
    case "dot": {
      const circle = { cx: getLength(mark.x), cy: getLength(mark.y), r: getLength(mark.radius) };
      return ["circle", { ...look, ...circle }, getSaid(mark)];
    }
    case "line": {
      const points = mark.points.map(({ x, y }) => `${getLength(x)},${getLength(y)}`).join(" ");
      const className = `${String(look.className)} stroke-${mark.stroke ?? "thin"}`;
      return ["polyline", { ...look, className, points }, getSaid(mark)];
    }
    case "text": {
      const { x, y, text, anchor = "middle", size = "normal" } = mark;
      const className = `${String(look.className)} text-${size} anchor-${anchor}`;
      return ["text", { ...look, className, x: getLength(x), y: getLength(y) }, text];
    }
  }
};
