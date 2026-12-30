import type { HywayPicture } from "../HywayPicture.js";
import type { HywayScope } from "./HywayScope.js";

/** A page's picture by its name. Throws a RangeError for one its `## Pictures` does not have. */
export function getSizedPicture({ pictures }: HywayScope, name: string): HywayPicture {
  const picture = pictures?.get(name);
  if (picture !== undefined) return picture;
  throw new RangeError(`hyway cannot find "${name}" under "## Pictures"`);
}
