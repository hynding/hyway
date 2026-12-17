import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { startGame } from "../app.ts";
import { capsFromQuery } from "../caps.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { createElementRenderer } from "./render.ts";

const engine = createTypeScriptEngine(capsFromQuery(location.search));
startGame(engine, createElementRenderer(getRequiredElement("board", HTMLElement)));
