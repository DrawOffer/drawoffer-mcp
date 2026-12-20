import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { DrawOfferError } from "./client.js";
import { registerPrompts } from "./prompts.js";
import { registerResources } from "./resources.js";
import { registerKnowledgeTools } from "./tools/knowledge.js";
import { registerPipelineTools } from "./tools/pipeline.js";
import { registerResumeAndJobTools } from "./tools/resumes_jobs.js";

export const SERVER_NAME = "drawoffer";
export const SERVER_VERSION = "1.1.0";

function ok(data) {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

function fail(error) {
  const message = error instanceof DrawOfferError ? error.message : `调用失败：${error?.message ?? "未知错误"}`;
  return { isError: true, content: [{ type: "text", text: message }] };
}

/** Builds the MCP server. `client` is the object returned by createClient. */
export function createServer(client) {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });
  const tool = (name, config, handler) =>
    server.registerTool(name, config, async (args) => {
      try { return ok(await handler(args ?? {})); }
      catch (error) { return fail(error); }
    });

  registerResumeAndJobTools(tool, client);
  registerPipelineTools(tool, client);
  registerKnowledgeTools(tool, client);
  registerResources(server, client);
  registerPrompts(server);
  return server;
}
