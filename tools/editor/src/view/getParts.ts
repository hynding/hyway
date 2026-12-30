import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";

const findParts = () => ({
  editor: getRequiredElement("editor", HTMLElement),
  game: getRequiredElement("game", HTMLSelectElement),
  format: getRequiredElement("format", HTMLButtonElement),
  changes: getRequiredElement("changes", HTMLButtonElement),
  changesCount: getRequiredElement("changes-count", HTMLElement),
  changesPanel: getRequiredElement("changes-panel", HTMLElement),
  changesList: getRequiredElement("changes-list", HTMLElement),
  buildCommand: getRequiredElement("build-command", HTMLElement),
  status: getRequiredElement("status", HTMLElement),
  files: getRequiredElement("files", HTMLElement),
  newTopic: getRequiredElement("new-topic", HTMLFormElement),
  topicName: getRequiredElement("topic-name", HTMLInputElement),
  outline: getRequiredElement("outline", HTMLElement),
  path: getRequiredElement("path", HTMLElement),
  outdated: getRequiredElement("outdated", HTMLElement),
  writing: getRequiredElement("writing", HTMLElement),
  problems: getRequiredElement("problems", HTMLElement),
  problemsTitle: getRequiredElement("problems-title", HTMLElement),
  problemsList: getRequiredElement("problems-list", HTMLElement),
  results: getRequiredElement("results", HTMLElement),
  play: getRequiredElement("play", HTMLElement),
  playNote: getRequiredElement("play-note", HTMLElement),
  playFrame: getRequiredElement("play-frame", HTMLIFrameElement),
  playAgain: getRequiredElement("play-again", HTMLButtonElement),
  scenariosCount: getRequiredElement("scenarios-count", HTMLElement),
  scenariosNote: getRequiredElement("scenarios-note", HTMLElement),
  scenariosList: getRequiredElement("scenarios-list", HTMLElement),
  written: getRequiredElement("written", HTMLSelectElement),
  writtenNote: getRequiredElement("written-note", HTMLElement),
  writtenPicture: getRequiredElement("written-picture", HTMLImageElement),
  writtenCode: getRequiredElement("written-code", HTMLElement),
});

/** The parts of the page. */
export type Parts = ReturnType<typeof findParts>;

/** The parts of the page, each found by its id in page.html. */
export const getParts = (): Parts => findParts();
