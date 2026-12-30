import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname } from "node:path";

const TYPES = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".wasm": "application/wasm",
};
const FOUND = 200;
const NOT_FOUND = 404;

/** Serves the files under `folder` (a URL) on a free port of this computer; gives the server. */
export const serveFolder = async (folder) => {
  const server = createServer(async (request, response) => {
    // Parsing the address first takes any ".." out of it, so nothing outside the folder is served.
    const { pathname } = new URL(request.url, "http://localhost");
    try {
      const file = new URL(`.${pathname}`, folder);
      const content = await readFile(file);
      response.writeHead(FOUND, { "content-type": TYPES[extname(pathname)] ?? "text/plain" });
      response.end(content);
    } catch {
      response.writeHead(NOT_FOUND).end();
    }
  });
  await new Promise((resolve) => {
    server.listen(0, "localhost", resolve);
  });
  return server;
};
