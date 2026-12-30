import { toCamelCase } from "../../../patterns/naming-conventions/toCamelCase.js";
import type { HywayPicture } from "../../HywayPicture.js";
import { getPictureUrl } from "../getPictureUrl.js";
import type { HywayPagePlan } from "./HywayPagePlan.js";

/** A name that is an object's key as it is. */
const PLAIN_KEY = /^[a-z]+$/;

const getPoseLine = ({
  name,
  frames,
  ticksPerFrame,
  isLooping,
}: HywayPicture["poses"][number]): string => {
  const key = PLAIN_KEY.test(name) ? name : JSON.stringify(name);
  const pace = `ticksPerFrame: ${String(ticksPerFrame)}, loop: ${String(isLooping)}`;
  return `${key}: { frames: [${frames.join(", ")}], ${pace} },`;
};

const getPictureEntry = ({ name, width, height, frames, poses }: HywayPicture): string[] => [
  `${toCamelCase(name)}: {`,
  `url: "${getPictureUrl(name)}",`,
  `size: { width: ${width}, height: ${height} },`,
  `frames: ${String(frames)},`,
  ...(poses.length === 0 ? ["poses: {},"] : ["poses: {", ...poses.map(getPoseLine), "},"]),
  "},",
];

/** The constant with what a page's `## Pictures` says of each; none for a page without one. */
export function getPictureLines({ file }: HywayPagePlan): string[] {
  if (file.pictures.length === 0) return [];
  return [
    "/** How large each picture is drawn, and which of its frames make each pose. */",
    "const PICTURES = {",
    ...file.pictures.flatMap(getPictureEntry),
    "} satisfies Record<string, PosedPicture>;",
  ];
}
