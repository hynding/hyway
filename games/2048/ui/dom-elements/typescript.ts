import { startGame } from "../app.ts";
import { createTypeScriptEngine } from "../engine-typescript.ts";
import { createDomRenderer } from "./render.ts";

startGame(createTypeScriptEngine(), createDomRenderer(document.getElementById("board")!));
