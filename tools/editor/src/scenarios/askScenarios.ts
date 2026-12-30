import type { ScenarioResult } from "./ScenarioResult.ts";

/** Longer than any game's scenarios take; a game that never ends its turn is stopped then. */
const LIMIT_MS = 10_000;

/** Runs the scenarios that the script at `address` holds, away from the page; rejects when they cannot. */
export async function askScenarios(address: URL): Promise<readonly ScenarioResult[]> {
  const worker = new Worker(address, { type: "module" });
  try {
    return await new Promise((resolve, reject) => {
      setTimeout(() => {
        reject(new Error(`its scenarios did not end within ${LIMIT_MS} ms`));
      }, LIMIT_MS);
      worker.addEventListener("message", ({ data }: MessageEvent<readonly ScenarioResult[]>) => {
        resolve(data);
      });
      worker.addEventListener("error", ({ message }) => {
        reject(new Error(message));
      });
    });
  } finally {
    worker.terminate();
  }
}
