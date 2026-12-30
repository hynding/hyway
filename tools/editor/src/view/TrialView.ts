import type { HywayProblem, HywayWrittenFile } from "hyway/core";
import { PAGE_LEAVE_MESSAGE } from "hyway/web/input/PAGE_LEAVE_MESSAGE";
import { startPlayWorker } from "../play/startPlayWorker.ts";
import { askScenarios } from "../scenarios/askScenarios.ts";
import { getScenarioProblem } from "../scenarios/getScenarioProblem.ts";
import type { ScenarioResult } from "../scenarios/ScenarioResult.ts";
import { askToolchain } from "../toolchain/askToolchain.ts";
import { bindResultChoice } from "./bindResultChoice.ts";
import type { Parts } from "./getParts.ts";
import { showScenarios } from "./showScenarios.ts";

const PAGE = "ui/dom-elements/index.html";
const OUTDATED = "As last written: fix the problems to try your changes.";
const PLAY_URL = new URL("play/", import.meta.url);

/** What is tried: the open game, its hyway files, and what they write. */
interface Trial {
  readonly folder: string;
  readonly hywayFiles: readonly HywayWrittenFile[];
  readonly files: readonly HywayWrittenFile[];
}

const getMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** Plays the open game as it is written here, and runs its scenarios. */
export class TrialView {
  private readonly parts: Parts;
  private readonly goTo: (problem: HywayProblem) => void;
  private worker: Promise<void> | null = null;
  /** What was tried last, to leave a game being played alone when nothing of it changed. */
  private tried = "";
  private problems: readonly HywayProblem[] = [];
  private address: string | null = null;
  /** Counts the trials, so that a late one does not replace a newer one. */
  private turn = 0;

  constructor(parts: Parts, goTo: (problem: HywayProblem) => void) {
    this.parts = parts;
    this.goTo = goTo;
    bindResultChoice(parts.results, (id) => {
      if (id === parts.play.id) this.turnToPlay();
      else this.leave();
    });
    parts.playAgain.addEventListener("click", () => {
      parts.playFrame.contentWindow?.location.reload();
    });
    addEventListener("message", ({ source, data }: MessageEvent<unknown>) => {
      const isGame = source === parts.playFrame.contentWindow;
      if (!isGame || typeof data !== "object" || data === null || !("gameError" in data)) return;
      parts.playNote.textContent = `The game stopped: ${String(data.gameError)}`;
    });
  }

  /** Tries the game, and gives its failed scenarios as problems; null when a newer trial began. */
  async update(trial: Trial): Promise<readonly HywayProblem[] | null> {
    this.turn += 1;
    const { turn } = this;
    const written = JSON.stringify(trial.files);
    this.say("");
    if (written === this.tried) return this.problems;
    this.tried = "";
    try {
      this.worker ??= startPlayWorker();
      await this.worker;
      await askToolchain("makePlayable", trial);
      if (turn !== this.turn) return null;
      this.address = new URL(`${trial.folder}/${PAGE}`, PLAY_URL).href;
      this.playWhenShown();
      const results = await askScenarios(new URL(`${trial.folder}/scenarios.js`, PLAY_URL));
      if (turn !== this.turn) return null;
      this.show(results, trial.hywayFiles);
      this.tried = written;
    } catch (error) {
      if (turn !== this.turn) return null;
      this.showFailure(getMessage(error));
    }
    return this.problems;
  }

  /** Puts away what came of another game. */
  clear(): void {
    this.turn += 1;
    this.tried = "";
    this.address = null;
    this.problems = [];
    this.parts.scenariosCount.textContent = "";
    this.parts.scenariosList.replaceChildren();
    this.parts.playFrame.contentWindow?.location.replace("about:blank");
    this.say("");
  }

  /** Says that what is shown is older than the hyway files, which cannot be written out. */
  markOutdated(): void {
    this.turn += 1;
    this.say(OUTDATED);
  }

  /** Shows the game with the keys going to it; a change that starts it again leaves them where they are. */
  private turnToPlay(): void {
    this.playWhenShown();
    this.parts.playFrame.focus();
  }

  /** Begins the game that waits for its player; one that already plays is left alone. */
  private playWhenShown(): void {
    const { play, playFrame } = this.parts;
    if (play.hasAttribute("hidden") || this.address === null) return;
    // Another way in would add every change to the browser's history.
    playFrame.contentWindow?.location.replace(this.address);
    this.address = null;
  }

  /** Tells the game that its player looks away, as the site does. */
  private leave(): void {
    this.parts.playFrame.contentWindow?.postMessage(PAGE_LEAVE_MESSAGE, location.origin);
  }

  private show(results: readonly ScenarioResult[], files: readonly HywayWrittenFile[]): void {
    const placed = results.map((result) => ({
      ...result,
      problem: getScenarioProblem(result, files),
    }));
    showScenarios(this.parts, placed, this.goTo);
    this.problems = placed.filter(({ failure }) => failure !== null).map(({ problem }) => problem);
    const passedCount = results.length - this.problems.length;
    this.parts.scenariosCount.textContent = `${passedCount} of ${results.length}`;
  }

  private showFailure(message: string): void {
    this.clear();
    this.parts.scenariosCount.textContent = "not run";
    this.say(`The game cannot be tried: ${message}`);
  }

  private say(note: string): void {
    this.parts.playNote.textContent = note;
    this.parts.scenariosNote.textContent = note;
  }
}
