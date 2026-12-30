import { getParsedYaml } from "../data-formats/yaml/getParsedYaml.js";
import { getParsedHyway } from "./getParsedHyway.js";
import type { HywayLibraryExport } from "./HywayLibraryExport.js";
import { isJsonMap } from "./isJsonMap.js";

const getPath = ({ folder, name }: HywayLibraryExport): string => `${folder}/${name}`;

/** Whether `place` is the export itself or a folder it is in. */
const isAt = (place: string, exported: HywayLibraryExport): boolean =>
  `${getPath(exported)}/`.startsWith(`${place}/`);

/** The exports that the wrappings name on any line, each as its language and its name. */
const getWrappedNames = (wrappings: readonly string[]): ReadonlySet<string> =>
  new Set(
    wrappings
      .flatMap((text) => getParsedHyway(text).items)
      .flatMap(({ wraps }) => Object.entries(wraps))
      .flatMap(([language, { name, equalBy, alsoImported }]) =>
        [name, equalBy, ...alsoImported.map((also) => also.name)].map(
          (named) => `${language} ${named ?? ""}`,
        ),
      ),
  );

const getReasons = (unwrapped: string): [string, unknown][] => {
  const reasons = getParsedYaml(unwrapped);
  if (reasons === null) return [];
  if (!isJsonMap(reasons)) throw new RangeError("the exports left out must be a map of reasons");
  return Object.entries(reasons);
};

/**
 * What is wrong between the libraries' `exports`, the `wrappings` (the texts of all a project
 * has) and `unwrapped`, the YAML that gives the reason for each export or folder left out: an
 * export with neither a wrapping nor a reason, and an entry that says no reason or leaves
 * nothing out. Throws a YamlError when `unwrapped` is not YAML, and a RangeError when it is
 * no map.
 */
export function getHywayUnwrappedProblems(
  wrappings: readonly string[],
  unwrapped: string,
  exports: readonly HywayLibraryExport[],
): string[] {
  const wrapped = getWrappedNames(wrappings);
  const reasons = getReasons(unwrapped);
  const left = exports.filter(({ language, name }) => !wrapped.has(`${language} ${name}`));
  const missing = left
    .filter((exported) => !reasons.some(([place]) => isAt(place, exported)))
    .map(
      (exported) => `${getPath(exported)} in ${exported.language} has no wrapping and no reason`,
    );
  const unsaid = reasons
    .filter(([, reason]) => typeof reason !== "string" || reason === "")
    .map(([place]) => `${place} is left out with no reason`);
  const needless = reasons
    .filter(([place]) => !left.some((exported) => isAt(place, exported)))
    .map(([place]) => `${place} leaves out nothing: it is wrapped, or no library exports it`);
  return [...missing, ...unsaid, ...needless];
}
