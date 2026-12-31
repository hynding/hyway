import { parentPort } from "node:worker_threads";
import { getFormattedText } from "./getFormattedText.ts";
import { getPartReport } from "./getPartReport.ts";
import type { ToolchainReply, ToolchainRequest } from "./ToolchainMessage.ts";

/** The toolchain in a thread of its own, so that writing a game out never holds up the extensions. */
const getReply = (request: ToolchainRequest): ToolchainReply => {
  const { id } = request;
  try {
    const answer =
      request.name === "report" ? getPartReport(request.asked) : getFormattedText(request.asked);
    return { id, isFailed: false, answer };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { id, isFailed: true, message };
  }
};

parentPort?.on("message", (request: ToolchainRequest) => {
  parentPort?.postMessage(getReply(request));
});
