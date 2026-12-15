import { startGame } from "../app.ts";
import { capsFromQuery } from "../caps.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { createCanvasRenderer } from "./render.ts";

const engine = createTypeScriptEngine(capsFromQuery(location.search));
startGame(engine, createCanvasRenderer(document.getElementById("board") as HTMLCanvasElement));
