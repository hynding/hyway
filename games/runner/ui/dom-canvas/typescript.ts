import { getRequiredElement } from "hyway/web/dom-helpers/getRequiredElement";
import { DEFAULT_OPTIONS } from "../../typescript/src/index.ts";
import { startGame } from "../app.ts";
import { capsFromQuery } from "../caps.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { createCanvasRenderer } from "./render.ts";

const options = { ...DEFAULT_OPTIONS, ...capsFromQuery(location.search) };
const engine = createTypeScriptEngine(options, Math.random);
startGame(engine, createCanvasRenderer(getRequiredElement("board", HTMLCanvasElement)));
