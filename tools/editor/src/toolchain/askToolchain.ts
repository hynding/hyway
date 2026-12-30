import type { ToolchainAnswers, ToolchainName, ToolchainReply } from "./ToolchainMessage.ts";

interface Waiting {
  readonly resolve: (answer: never) => void;
  readonly reject: (error: Error) => void;
}

const waiting = new Map<number, Waiting>();
let count = 0;

const startWorker = (): Worker => {
  const worker = new Worker(new URL("worker.js", import.meta.url), { type: "module" });
  worker.addEventListener("message", ({ data }: MessageEvent<ToolchainReply>) => {
    const asker = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.isFailed) asker?.reject(new Error(data.message));
    // The worker answers a question by its name, so this is the answer its asker waits for.
    else asker?.resolve(data.answer as never);
  });
  return worker;
};

const worker = startWorker();

/** Asks the toolchain in the worker, and gives its answer; rejects with what went wrong there. */
export function askToolchain<Name extends ToolchainName>(
  name: Name,
  asked: ToolchainAnswers[Name]["asked"],
): Promise<ToolchainAnswers[Name]["answer"]> {
  count += 1;
  const id = count;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    worker.postMessage({ id, name, asked });
  });
}
