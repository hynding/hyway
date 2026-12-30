import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGame } from "../app.ts";
import { loadRustEngine } from "../rust-engine.ts";
import { createElementRenderer } from "./render.ts";

startGame(await loadRustEngine(), createElementRenderer(getRequiredElement("board", HTMLElement)));
