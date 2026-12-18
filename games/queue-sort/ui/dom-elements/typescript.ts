import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGame } from "../app.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { createDomRenderer } from "./render.ts";

startGame(createTypeScriptEngine(), createDomRenderer(getRequiredElement("board", HTMLElement)));
