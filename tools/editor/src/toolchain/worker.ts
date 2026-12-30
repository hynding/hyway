import { loadProject } from "../project/loadProject.ts";
import { makePlayable } from "../play/makePlayable.ts";
import { ProjectToolchain } from "./ProjectToolchain.ts";
import type { ToolchainReply, ToolchainRequest } from "./ToolchainMessage.ts";

/** The toolchain beside the page, so that writing a game out never holds up typing. */
const toolchain = loadProject().then((project) => new ProjectToolchain(project));

const getAnswer = async (request: ToolchainRequest): Promise<ToolchainReply> => {
  const { id } = request;
  const loaded = await toolchain;
  switch (request.name) {
    case "report":
      return { id, isFailed: false, answer: loaded.report(request.asked) };
    case "format":
      return { id, isFailed: false, answer: loaded.format(request.asked) };
    case "layOut":
      return { id, isFailed: false, answer: await loaded.layOut(request.asked) };
    case "makePlayable":
      return { id, isFailed: false, answer: await makePlayable(request.asked) };
  }
};

addEventListener("message", ({ data }: MessageEvent<ToolchainRequest>) => {
  void getAnswer(data)
    .catch((error: unknown): ToolchainReply => {
      const message = error instanceof Error ? error.message : String(error);
      return { id: data.id, isFailed: true, message };
    })
    .then((reply) => {
      postMessage(reply);
    });
});
