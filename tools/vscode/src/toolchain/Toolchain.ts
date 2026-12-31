import { Worker } from "node:worker_threads";
import type { ToolchainAnswers, ToolchainName, ToolchainReply } from "./ToolchainMessage.ts";

interface Waiting {
  readonly resolve: (answer: never) => void;
  readonly reject: (error: Error) => void;
}

/** Asks the toolchain in its thread, which starts with the first question and again if it ever ends. */
export class Toolchain {
  private readonly script: string;
  private readonly waiting = new Map<number, Waiting>();
  private worker: Worker | null = null;
  private count = 0;

  constructor(script: string) {
    this.script = script;
  }

  /** Rejects with what went wrong there. */
  ask<Name extends ToolchainName>(
    name: Name,
    asked: ToolchainAnswers[Name]["asked"],
  ): Promise<ToolchainAnswers[Name]["answer"]> {
    this.count += 1;
    const id = this.count;
    return new Promise((resolve, reject) => {
      this.waiting.set(id, { resolve, reject });
      this.worker ??= this.start();
      this.worker.postMessage({ id, name, asked });
    });
  }

  dispose(): void {
    void this.worker?.terminate();
  }

  private start(): Worker {
    const worker = new Worker(this.script);
    let reason = "the toolchain ended";
    worker.on("message", (reply: ToolchainReply) => {
      this.answer(reply);
    });
    worker.on("error", (error) => {
      reason = error instanceof Error ? error.message : String(error);
    });
    // An error ends the thread, so this hears of both.
    worker.on("exit", () => {
      this.worker = null;
      for (const { reject } of this.waiting.values()) reject(new Error(reason));
      this.waiting.clear();
    });
    return worker;
  }

  private answer(reply: ToolchainReply): void {
    const asker = this.waiting.get(reply.id);
    this.waiting.delete(reply.id);
    if (reply.isFailed) asker?.reject(new Error(reply.message));
    // The thread answers a question by its name, so this is the answer its asker waits for.
    else asker?.resolve(reply.answer as never);
  }
}
