import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { LABS } from "./labs/LABS.ts";
import { AlgorithmsPage } from "./view/AlgorithmsPage.ts";

const page = new AlgorithmsPage(LABS);
window.addEventListener("hashchange", () => {
  page.open(location.hash);
});
page.open(location.hash);
getRequiredElement("algorithms", HTMLElement).ariaBusy = "false";
