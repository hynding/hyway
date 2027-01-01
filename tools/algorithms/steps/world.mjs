import {
  After,
  AfterAll,
  BeforeAll,
  setDefaultTimeout,
  setWorldConstructor,
} from "@cucumber/cucumber";
import { chromium } from "playwright";
import { serveFolder } from "../../parity/src/serveFolder.mjs";

const TIMEOUT = 60_000;
const VIEWPORT = { width: 1280, height: 900 };
const DIST_URL = new URL("../dist/", import.meta.url);

setDefaultTimeout(TIMEOUT);

/** What the scenarios of one process share: a server of the built page, and a browser. */
const shared = { server: null, browser: null };

class AlgorithmsWorld {
  page = null;
  errors = [];

  /** Opens the page at an address, such as `paths?method=a-star`. */
  async open(address) {
    const context = await shared.browser.newContext({ viewport: VIEWPORT });
    this.page = await context.newPage();
    this.page.on("pageerror", (error) => this.errors.push(error.message));
    const { port } = shared.server.address();
    await this.page.goto(`http://localhost:${port}/index.html#${address}`);
    await this.page.locator("#algorithms[aria-busy=false]").waitFor();
  }
}

setWorldConstructor(AlgorithmsWorld);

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
