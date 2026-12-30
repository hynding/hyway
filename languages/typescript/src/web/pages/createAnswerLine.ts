import type { GamePage } from "./GamePage.js";
import { showText } from "./showText.js";

const ANSWER = "answer";

/** The line of a page that answers what the player asked and otherwise says how the game stands. */
interface AnswerLine<Snapshot> {
  /** Keeps an answer that was just given, to be shown until the game changes. */
  keep(text: string): void;
  /** Shows what the line says of a snapshot. */
  show(snapshot: Snapshot): void;
}

/** The element `answer` of a page. A page that never says anything there does not need one. */
export const createAnswerLine = <Snapshot>(page: GamePage<Snapshot>): AnswerLine<Snapshot> => {
  let answer: { readonly text: string; readonly game: string } | null = null;
  const isAnswering = page.questions !== undefined || page.plays !== undefined;
  const isUsed = isAnswering || page.getMessage !== undefined;

  return {
    keep(text) {
      answer = { text, game: JSON.stringify(page.getSnapshot()) };
    },
    show(snapshot) {
      if (!isUsed) return;
      if (answer !== null && answer.game !== JSON.stringify(snapshot)) answer = null;
      showText(ANSWER, answer?.text ?? page.getMessage?.(snapshot) ?? "");
    },
  };
};
