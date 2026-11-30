import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { test } from "node:test";
import { bundledCatalog, createServer, settings } from "../src/server.js";

const catalog = bundledCatalog();

/** A fetch that answers from a table of URLs, recording what it was sent. */
function fakeFetch(answers) {
  const sent = [];
  const fetch = async (url, init = {}) => {
    sent.push({ url: String(url), init });
    const answer = answers[String(url)];
    if (!answer) throw new TypeError("fetch failed");
    return new Response(JSON.stringify(answer.body ?? null), { status: answer.status ?? 200 });
  };
  return { fetch, sent };
}

test("the bundled catalog offers tools, prompts and resources", () => {
  assert.ok(catalog.tools.some((tool) => tool.name === "find_endpoints"));
  assert.ok(catalog.prompts.length > 0);
  assert.ok(catalog.resources.length > 0);
  assert.ok(catalog.capabilities.prompts && catalog.capabilities.resources);
});

test("without a key it lists what the server offers, from the live catalog", async () => {
  const live = { ...catalog, tools: [{ name: "live_tool" }] };
  const { fetch, sent } = fakeFetch({ "https://api.socialapi.sh/mcp/catalog": { body: live } });
  const server = createServer({ fetch });
  const init = await server.handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } });
  assert.equal(init.result.protocolVersion, "2025-06-18");
  assert.match(init.result.instructions, /SOCIALAPI_API_KEY/);
  const tools = await server.handle({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.deepEqual(tools.result.tools, [{ name: "live_tool" }]);
  assert.equal(sent.length, 1, "the catalog is read once");
});

test("without a key and offline it answers from the bundled catalog", async () => {
  const server = createServer({ fetch: fakeFetch({}).fetch });
  const prompts = await server.handle({ jsonrpc: "2.0", id: 1, method: "prompts/list" });
  assert.equal(prompts.result.prompts.length, catalog.prompts.length);
  const resources = await server.handle({ jsonrpc: "2.0", id: 2, method: "resources/list" });
  assert.equal(resources.result.resources.length, catalog.resources.length);
});

test("without a key a call asks for one", async () => {
  const server = createServer({ fetch: fakeFetch({}).fetch });
  const call = await server.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "get_credits" } });
  assert.equal(call.result.isError, true);
  assert.match(call.result.content[0].text, /SOCIALAPI_API_KEY/);
  assert.equal(await server.handle({ jsonrpc: "2.0", method: "notifications/initialized" }), null);
  const unknown = await server.handle({ jsonrpc: "2.0", id: 2, method: "nothing" });
  assert.equal(unknown.error.code, -32601);
});

test("with a key every message goes to the hosted server", async () => {
  const answer = { jsonrpc: "2.0", id: 7, result: { content: [] } };
  const { fetch, sent } = fakeFetch({ "https://api.socialapi.sh/mcp": { body: answer } });
  const server = createServer({ key: "sapi_test", fetch });
  const message = { jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "get_credits" } };
  assert.deepEqual(await server.handle(message), answer);
  assert.equal(sent[0].init.headers.authorization, "Bearer sapi_test");
  assert.deepEqual(JSON.parse(sent[0].init.body), message);
});

test("with a key a server it cannot reach is an error, not a crash", async () => {
  const server = createServer({ key: "sapi_test", fetch: fakeFetch({}).fetch });
  const answer = await server.handle({ jsonrpc: "2.0", id: 3, method: "tools/list" });
  assert.equal(answer.id, 3);
  assert.match(answer.error.message, /could not be reached/);
});

test("the settings read the key and the platforms", () => {
  assert.deepEqual(settings({}), { key: undefined, url: "https://api.socialapi.sh/mcp" });
  assert.deepEqual(settings({ SOCIALAPI_API_KEY: " sapi_x ", SOCIALAPI_PLATFORMS: "tiktok,instagram" }), {
    key: "sapi_x",
    url: "https://api.socialapi.sh/mcp?platforms=tiktok%2Cinstagram",
  });
});

test("the binary speaks MCP over stdio", async () => {
  const child = spawn(process.execPath, ["bin/socialapi-mcp.js"], {
    env: { ...process.env, SOCIALAPI_API_KEY: "", SOCIALAPI_MCP_URL: "http://127.0.0.1:9/mcp" },
  });
  let out = "";
  child.stdout.on("data", (chunk) => (out += chunk));
  child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} })}\n`);
  child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" })}\n`);
  child.stdin.end();
  await new Promise((resolve) => child.on("close", resolve));
  const answers = out.trim().split("\n").map((line) => JSON.parse(line));
  assert.equal(answers.length, 2);
  const list = answers.find((answer) => answer.id === 2);
  assert.ok(list.result.tools.length >= 3);
});
