import type { HywaySources } from "./HywaySources.js";
import type { HywayWrittenFile } from "./HywayWrittenFile.js";
import { getGame } from "./writing/getGame.js";
import { getPageStyles } from "./writing/look/getPageStyles.js";
import { getPageCode } from "./writing/page/getPageCode.js";
import { getPageHtml } from "./writing/page/getPageHtml.js";
import { getPagePlan } from "./writing/page/getPagePlan.js";
import { getPageStartCode } from "./writing/page/getPageStartCode.js";
import { getUnknownPictureMessages } from "./writing/page/getUnknownPictureMessages.js";
import { PAGE_BOARDS } from "./writing/page/PAGE_BOARDS.js";

/**
 * The files of a game's page, from the file with its `## Page` and `## Board`: `ui/page.ts`, and
 * for each board (`ui/dom-elements`, `ui/dom-canvas`) its HTML and a file that starts the game of
 * each language, and `ui/styles.css` when it has a `## Look`. None for a game with no such file. `name` is the game's folder (`ice-slide`),
 * and the paths are from there. Throws a RangeError when the page shows or does what the game's
 * `## Engine` does not, when it shows a picture that the game's files, which draw others, do not, and for whatever `getHywayEngineCode` throws one for.
 */
export function getHywayPageFiles(sources: HywaySources, name: string): HywayWrittenFile[] {
  const plan = getPagePlan(getGame(sources, "typescript"));
  if (plan === null) return [];
  const [unknown] = getUnknownPictureMessages(plan.file, plan.game.topics);
  if (unknown !== undefined) throw new RangeError(unknown);
  const module = `game_${name.replaceAll("-", "_")}`;
  const boards = PAGE_BOARDS.flatMap((board) => [
    { path: `ui/${board.folder}/index.html`, text: getPageHtml(plan, board) },
    ...(["typescript", "rust"] as const).map((language) => ({
      path: `ui/${board.folder}/${language}.ts`,
      text: getPageStartCode(plan, language, { board, module }),
    })),
  ]);
  const { look } = plan.file;
  const styles = look === null ? [] : [{ path: "ui/styles.css", text: getPageStyles(plan, look) }];
  return [{ path: "ui/page.ts", text: getPageCode(plan) }, ...styles, ...boards];
}
