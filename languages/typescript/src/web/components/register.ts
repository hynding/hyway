import { getRequiredItem } from "../../core/data-structures/arrays/getRequiredItem.js";
import { registerTemplate } from "./registerTemplate.js";
import { setLocalName } from "./setLocalName.js";

/** A template file's name without its folders and extension: `components/card.html` is `card`. */
const getFileStem = (path: string): string =>
  getRequiredItem(path.slice(path.lastIndexOf("/") + 1).split("."), 0);

/** The first non-empty id among `ids`, or `fallback`. */
const getFirstId = (ids: (string | undefined)[], fallback: string): string =>
  ids.find((id) => id !== undefined && id !== "") ?? fallback;

/** Runs a template file's script by adding a copy to the document; parsed scripts never run where they are. */
const runScript = (script: HTMLScriptElement): void => {
  const copy = document.createElement("script");
  copy.textContent = script.textContent;
  document.body.append(copy);
};

/**
 * Loads the template file at `path` and registers its template, named by its id or the file name.
 * The file is a `<template>`, optionally holding the element's `<template>` and a `<script>` to run.
 */
export const register = async (path: string, localName?: string): Promise<void> => {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`Failed to load template: ${response.statusText}`);
  }
  const file = new DOMParser()
    .parseFromString(await response.text(), "text/html")
    .querySelector("template");
  if (file === null) {
    throw new TypeError(`${path} has no template`);
  }
  const content = file.content.querySelector("template") ?? file;
  const name = getFirstId([file.id, content.id], getFileStem(path));
  if (localName !== undefined && localName !== "") {
    setLocalName(localName, name);
  }
  registerTemplate(name, content);
  const script = file.content.querySelector("script");
  if (script !== null) {
    runScript(script);
  }
};
