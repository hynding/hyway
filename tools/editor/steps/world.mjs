import {
  After,
  AfterAll,
  BeforeAll,
  setDefaultTimeout,
  setWorldConstructor,
} from "@cucumber/cucumber";
import { chromium } from "playwright";
import { serveFolder } from "../../parity/src/serveFolder.mjs";

const TIMEOUT = 30_000;
const VIEWPORT = { width: 1440, height: 1000 };
const DIST_URL = new URL("../dist/", import.meta.url);

setDefaultTimeout(TIMEOUT);

/** What the scenarios of one process share: a server of the built editor, and a browser. */
const shared = { server: null, browser: null };

class EditorWorld {
  page = null;
  errors = [];

  /** Opens the editor at a file, in a browser that has not seen it before. */
  async open(path) {
    const context = await shared.browser.newContext({ viewport: VIEWPORT });
    this.page = await context.newPage();
    this.page.on("pageerror", (error) => this.errors.push(error.message));
    const { port } = shared.server.address();
    await this.page.goto(`http://localhost:${port}/index.html#${path}`);
    await this.page.locator("#editor[aria-busy=false]").waitFor();
  }
}

setWorldConstructor(EditorWorld);

BeforeAll(async () => {
  shared.server = await serveFolder(DIST_URL);
  shared.browser = await chromium.launch();
});

After(async function () {
  await this.page?.context().close();
  if (this.errors.length > 0) throw new Error(`the page failed: ${this.errors.join("; ")}`);
});

AfterAll(async () => {
  await shared.browser.close();
  shared.server.close();
});
