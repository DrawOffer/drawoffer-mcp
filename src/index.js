#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { createClient, DrawOfferError } from "./client.js";
import { resolveConfig } from "./config.js";
import { createServer } from "./server.js";

try {
  const { apiKey, baseUrl } = resolveConfig();
  const client = createClient({ apiKey, baseUrl });
  await createServer(client).connect(new StdioServerTransport());
} catch (error) {
  // stdout carries the MCP protocol; diagnostics go to stderr only.
  console.error(error instanceof DrawOfferError ? error.message : error);
  process.exit(1);
}
