import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

import { createClient, DEFAULT_BASE_URL, DrawOfferError } from "../src/client.js";
import { resolveConfig } from "../src/config.js";
import { createServer } from "../src/server.js";

const KEY = "dok_" + "t".repeat(43);

function fakeFetch(routes) {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url: new URL(url), init });
    const route = routes[`${init.method} ${new URL(url).pathname}`];
    if (!route) return new Response(JSON.stringify({ error: "NOT_FOUND" }), { status: 404 });
    const { status = 200, body, headers } = typeof route === "function" ? route(new URL(url), init) : route;
    if (status === 204) return new Response(null, { status: 204, headers });
    return new Response(JSON.stringify(body), { status, headers });
  };
  return { fetchImpl, calls };
}

async function connect(fetchImpl) {
  const server = createServer(createClient({ apiKey: KEY, baseUrl: "https://example.test/", fetchImpl }));
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: "test", version: "0.0.0" });
  await client.connect(clientTransport);
  return client;
}

const text = (result) => result.content[0].text;

test("exposes all 40 tools with accurate read/write/destructive hints", async () => {
  const client = await connect(fakeFetch({}).fetchImpl);
  const { tools } = await client.listTools();
  assert.equal(tools.length, 40);
  const names = new Set(tools.map((t) => t.name));
  for (const expected of [
    "copy_resume", "set_default_resume", "update_resume_title",
    "update_job", "delete_job", "get_job_match", "get_career_overview",
    "terminate_application", "reopen_application", "undo_application_stage",
    "create_interview", "update_interview", "complete_interview", "cancel_interview",
    "list_dataset_folders", "update_dataset_text",
    "list_interview_notes", "list_favorite_interview_notes", "get_interview_note",
    "get_memory_atlas", "list_memory_constraints", "create_memory_constraint", "delete_memory_constraint",
  ]) {
    assert.ok(names.has(expected), `missing tool ${expected}`);
  }
  const destructive = tools.filter((t) => t.annotations?.destructiveHint === true).map((t) => t.name).sort();
  assert.deepEqual(destructive, ["delete_job", "delete_memory_constraint"]);
});

test("executes newly added resume, job, pipeline, notes, and memory tools", async () => {
  const { fetchImpl, calls } = fakeFetch({
    "POST /api/open/v1/resumes/12/copy": { status: 201, body: { id: "13", title: "副本" } },
    "PUT /api/open/v1/resumes/13/default": { body: { id: "13", is_default: true } },
    "PATCH /api/open/v1/jobs/5": { body: { id: "5", work_city: "上海" } },
    "GET /api/open/v1/jobs/5/match": { body: { job_id: "5", resume_id: "13", match: { score: 88 } } },
    "GET /api/open/v1/overview": { body: { active_count: 3 } },
    "POST /api/open/v1/applications/9/terminate": { body: { id: "9", lifecycle_status: "terminated" } },
    "POST /api/open/v1/applications/9/interviews": { status: 201, body: { id: "21", stage_label: "技术一面" } },
    "PATCH /api/open/v1/interviews/21": { body: { id: "21", preparation_note: "Redis" } },
    "POST /api/open/v1/interviews/21/complete": { body: { id: "21", status: "completed" } },
    "PUT /api/open/v1/datasets/31/text": { body: { id: "31", content_markdown: "# 新内容" } },
    "GET /api/open/v1/interview-notes": { body: { items: [{ id: "77" }], next_cursor: null } },
    "GET /api/open/v1/memory/atlas": { body: { enabled: true, atlas: {} } },
    "POST /api/open/v1/memory/constraints": { status: 201, body: { id: "88", kind: "ignore_issue" } },
    "DELETE /api/open/v1/memory/constraints/88": { status: 204 },
  });
  const client = await connect(fetchImpl);

  assert.equal(JSON.parse(text(await client.callTool({ name: "copy_resume", arguments: { resume_id: "12", title: "副本" } }))).id, "13");
  assert.equal(JSON.parse(text(await client.callTool({ name: "set_default_resume", arguments: { resume_id: "13" } }))).is_default, true);
  assert.equal(JSON.parse(text(await client.callTool({ name: "update_job", arguments: { job_id: "5", work_city: "上海" } }))).work_city, "上海");
  assert.equal(JSON.parse(text(await client.callTool({ name: "get_job_match", arguments: { job_id: "5", resume_id: "13" } }))).match.score, 88);
  assert.equal(JSON.parse(text(await client.callTool({ name: "get_career_overview", arguments: {} }))).active_count, 3);
  assert.equal(JSON.parse(text(await client.callTool({ name: "terminate_application", arguments: { application_id: "9", reason: "user_withdrew" } }))).lifecycle_status, "terminated");
  assert.equal(JSON.parse(text(await client.callTool({
    name: "create_interview",
    arguments: { application_id: "9", stage_label: "技术一面", start_at: "2026-11-10T06:00:00+08:00", end_at: "2026-11-10T07:00:00+08:00" },
  }))).id, "21");
  assert.equal(JSON.parse(text(await client.callTool({ name: "update_interview", arguments: { session_id: "21", preparation_note: "Redis" } }))).preparation_note, "Redis");
  assert.equal(JSON.parse(text(await client.callTool({ name: "complete_interview", arguments: { session_id: "21", round_result: "passed" } }))).status, "completed");
  assert.equal(JSON.parse(text(await client.callTool({ name: "update_dataset_text", arguments: { dataset_id: "31", text: "# 新内容" } }))).content_markdown, "# 新内容");
  assert.equal(JSON.parse(text(await client.callTool({ name: "list_interview_notes", arguments: { company: "字节", round: ["round_1"] } }))).items[0].id, "77");
  assert.equal(JSON.parse(text(await client.callTool({ name: "get_memory_atlas", arguments: {} }))).enabled, true);
  assert.equal(JSON.parse(text(await client.callTool({ name: "create_memory_constraint", arguments: { kind: "ignore_issue", target: { issue_kind: "accuracy_risk", about: "k" } } }))).id, "88");
  assert.equal(JSON.parse(text(await client.callTool({ name: "delete_memory_constraint", arguments: { constraint_id: "88" } }))).ok, true);
  assert.equal(calls.length, 14);
});

test("exposes MCP resources and prompts", async () => {
  const { fetchImpl } = fakeFetch({
    "GET /api/open/v1/resumes": { body: { items: [{ id: "12", title: "后端简历" }] } },
    "GET /api/open/v1/resumes/12": { body: { id: "12", title: "后端简历", content_markdown: "# 简历正文" } },
    "GET /api/open/v1/applications": { body: { items: [], next_cursor: null } },
    "GET /api/open/v1/memory/overview": { body: { enabled: true, overview: {} } },
  });
  const client = await connect(fetchImpl);
  const { resources } = await client.listResources();
  assert.ok(resources.some((r) => r.uri === "drawoffer://resumes/12"));
  const { prompts } = await client.listPrompts();
  assert.equal(prompts.length, 3);
});

test("turns API errors into readable Chinese messages without the key", async () => {
  const { fetchImpl } = fakeFetch({
    "POST /api/open/v1/jobs": { status: 403, body: { error: "API_KEY_SCOPE_DENIED" } },
    "GET /api/open/v1/resumes": { status: 401, body: { error: "API_KEY_INVALID" } },
  });
  const client = await connect(fetchImpl);
  const denied = await client.callTool({ name: "create_job", arguments: { job_title: "x", company_name: "y" } });
  assert.equal(denied.isError, true);
  assert.match(text(denied), /只读/);
  assert.ok(!text(denied).includes(KEY));
});

test("resolves config from env with fallback to shared CLI config file", () => {
  const dir = mkdtempSync(join(tmpdir(), "drawoffer-mcp-test-"));
  const file = join(dir, "config.json");
  try {
    writeFileSync(file, JSON.stringify({ apiKey: KEY, baseUrl: "https://staging.example.test" }));
    assert.deepEqual(resolveConfig({ env: {}, configPath: file }), {
      apiKey: KEY,
      baseUrl: "https://staging.example.test",
    });
    assert.deepEqual(resolveConfig({ env: {}, configPath: join(dir, "missing.json") }), {
      apiKey: "",
      baseUrl: DEFAULT_BASE_URL,
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("refuses to start without a dok_ key", () => {
  assert.throws(() => createClient({ apiKey: "" }), (error) => error instanceof DrawOfferError && error.code === "API_KEY_MISSING");
});
