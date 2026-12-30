import { getCaptures } from "../parsing/getCaptures.js";
import { hywayKinds } from "./hywayKinds.js";
import type { HywayPlace } from "./HywayPlace.js";

const KIND = /^kind: *([^#]*?) *(?:#.*)?$/;
const VERSION = /^hyway: *1 *(?:#.*)?$/;

const getKind = (line: string): string => getCaptures(KIND, line)?.[0] ?? "";

/**
 * Front matter without the lines that say what the project or the file's place says already,
 * null when nothing is left, and the kind of export it gave a wrapping, which belongs in the
 * wrapping's title.
 */
export function getFormattedFrontMatter(
  frontMatter: string | null,
  place: HywayPlace,
): { readonly frontMatter: string | null; readonly kind: string } {
  const lines = frontMatter?.split("\n") ?? [];
  const kind =
    place === "wrapping"
      ? (lines.map(getKind).find((said) => hywayKinds.findSymbol(said) !== null) ?? "")
      : "";
  const kept = lines.filter((line) => {
    const said = getKind(line);
    return (
      line.trim() !== "" && !VERSION.test(line) && (said === "" || ![place, kind].includes(said))
    );
  });
  return { frontMatter: kept.length === 0 ? null : kept.join("\n"), kind };
}
