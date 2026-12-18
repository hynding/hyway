import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGame } from "../app.ts";
import { loadRustEngine } from "../rust-engine.ts";
import { createDomRenderer } from "./render.ts";

startGame(await loadRustEngine(), createDomRenderer(getRequiredElement("field", HTMLElement)));
