import type { HywayPicture } from "../HywayPicture.js";
import { getCaptures } from "./getCaptures.js";
import { getPageEntries } from "./getPageEntries.js";
import { getPageRefusal } from "./getPageRefusal.js";
import type { PageEntry } from "./PageEntry.js";

/** `107 wide, 160 high`, which may go on with how many frames the picture has. */
const MEASURES = /^(\d+(?:\.\d+)?) wide, (\d+(?:\.\d+)?) high(?:, (\d+) frames)?$/;
/** `0, 1, 2, every 6 ticks, over and over`, all but the frames being for a pose with several. */
const POSE = /^(\d+(?:, \d+)*?)(?:, every (\d+) ticks?(, over and over)?)?$/;

const getPose = ({ key, value }: PageEntry): HywayPicture["poses"][number] => {
  const [frames = "", ticks = "", loop = ""] = getCaptures(POSE, value) ?? [];
  const shown = frames.split(", ").map(Number);
  const isTimed = ticks !== "" && Number(ticks) > 0;
  // Several frames with nothing to say how fast they go are no pose, and neither is none.
  if (frames === "" || (shown.length > 1 && !isTimed)) throw getPageRefusal(`${key}: ${value}`);
  return {
    name: key,
    frames: shown,
    ticksPerFrame: isTimed ? Number(ticks) : 1,
    isLooping: loop !== "",
  };
};

const getPicture = ({ key, value, inner }: PageEntry): HywayPicture => {
  const [width, height, frames = ""] = getCaptures(MEASURES, value) ?? [];
  if (width === undefined || height === undefined) throw getPageRefusal(`${key}: ${value}`);
  const count = frames === "" ? 1 : Number(frames);
  const poses = getPageEntries(inner).map(getPose);
  const wrong = poses.find((pose) => pose.frames.some((frame) => frame >= count));
  if (wrong !== undefined) {
    throw new RangeError(
      `hyway cannot find every frame of "${wrong.name}": "${key}" has ${count}, and the first is 0`,
    );
  }
  return { name: key, width, height, frames: count, poses };
};

/**
 * Reads a `## Pictures` block: how large each picture is drawn (`player: 107 wide, 160 high, 26
 * frames`) and, indented under it, the frames of each pose (`running: 0, 1, every 6 ticks, over and
 * over`). Throws a RangeError for a line that is neither, and for a pose with a frame the picture
 * does not have.
 */
export const getParsedPictures = (text: string): HywayPicture[] =>
  getPageEntries(text.split("\n")).map(getPicture);
