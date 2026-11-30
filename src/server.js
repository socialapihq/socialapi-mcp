// The SocialAPI MCP server, run locally over stdio. It holds no logic of its own: with an
// API key it forwards every message to the hosted server (https://api.socialapi.sh/mcp),
// which finds, calls and charges the endpoints. Without one it answers what the server
// offers (its tools, prompts and resources) from the hosted server's public catalog, or
// the copy of it shipped in this package, and asks for a key when a tool is called.

import { readFileSync } from "node:fs";

export const DEFAULT_URL = "https://api.socialapi.sh/mcp";

/** The protocol versions the hosted server speaks, newest first. */
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];

/** A tool call can take a while (a long comment page, a transcript); give it room. */
const CALL_TIMEOUT_MS = 120_000;
const CATALOG_TIMEOUT_MS = 5_000;

const KEY_HELP =
  "Set SOCIALAPI_API_KEY to an API key from https://app.socialapi.sh (API Keys). " +
  "Every new account starts with 100 free credits.";

/** The catalog shipped with the package: what the server offered when it was built. */
export function bundledCatalog() {
  return JSON.parse(readFileSync(new URL("../catalog.json", import.meta.url), "utf8"));
}

/**
 * The server's settings from the environment: the key, and the hosted server's URL with
 * `SOCIALAPI_PLATFORMS` (such as `tiktok,instagram`) as its direct mode, each endpoint of
 * those platforms a tool of its own.
 */
export function settings(env = process.env) {
  const key = env.SOCIALAPI_API_KEY?.trim() || undefined;
  const url = new URL(env.SOCIALAPI_MCP_URL?.trim() || DEFAULT_URL);
  const platforms = env.SOCIALAPI_PLATFORMS?.trim();
  if (platforms) url.searchParams.set("platforms", platforms);
  return { key, url: url.toString() };
}

function result(id, value) {
  return { jsonrpc: "2.0", id, result: value };
}

function failure(id, code, message) {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

/**
 * Creates the server. `handle(message)` takes one JSON-RPC message (or a batch) and
 * resolves to its answer, or to `null` for a notification.
 */
export function createServer({ key, url = DEFAULT_URL, fetch = globalThis.fetch, catalog } = {}) {
  let offered;

  /** The catalog, read once: the hosted server's, else the bundled copy. */
  async function offers() {
    offered ??= (async () => {
      try {
        const address = new URL(url);
        address.pathname = `${address.pathname.replace(/\/$/, "")}/catalog`;
        const response = await fetch(address, { signal: AbortSignal.timeout(CATALOG_TIMEOUT_MS) });
        if (response.ok) return await response.json();
      } catch {
        // Offline, or the server cannot be reached: the bundled copy says the same.
      }
      return catalog ?? bundledCatalog();
    })();
    return offered;
  }

  /** Forwards a message (or a batch) to the hosted server with the key. */
  async function forward(message) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        authorization: `Bearer ${key}`,
        "user-agent": "socialapi-mcp",
      },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
    });
    if (response.status === 202) return null;
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(`SocialAPI answered ${response.status}`);
    }
  }

  /** One message's answer without a key. */
  async function answerAlone(message) {
    if (!message || typeof message !== "object" || Array.isArray(message)) {
      return failure(null, -32600, "Invalid request: send a JSON-RPC object.");
    }
    const { id, method, params } = message;
    if (id === undefined || id === null) return null;
    switch (method) {
      case "initialize": {
        const offer = await offers();
        const asked = params?.protocolVersion;
        return result(id, {
          protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
          capabilities: offer.capabilities,
          serverInfo: offer.serverInfo,
          instructions: `${offer.instructions}\n\n${KEY_HELP}`,
        });
      }
      case "ping":
        return result(id, {});
      case "tools/list":
        return result(id, { tools: (await offers()).tools });
      case "prompts/list":
        return result(id, { prompts: (await offers()).prompts });
      case "resources/list":
        return result(id, { resources: (await offers()).resources });
      case "resources/templates/list":
        return result(id, { resourceTemplates: [] });
      case "tools/call":
        // A tool's failure the model reads, not a protocol error.
        return result(id, { content: [{ type: "text", text: KEY_HELP }], isError: true });
      case "prompts/get":
      case "resources/read":
        return failure(id, -32001, KEY_HELP);
      default:
        return failure(id, -32601, `Method not found: ${method}`);
    }
  }

  async function handle(message) {
    if (key) {
      try {
        return await forward(message);
      } catch (error) {
        const reason = error?.name === "TimeoutError" ? "did not answer in time" : "could not be reached";
        const id = Array.isArray(message) ? null : (message?.id ?? null);
        if (!Array.isArray(message) && (message?.id === undefined || message?.id === null)) return null;
        return failure(id, -32603, `SocialAPI ${reason}. Try again shortly.`);
      }
    }
    if (Array.isArray(message)) {
      const answers = (await Promise.all(message.map(answerAlone))).filter(Boolean);
      return answers.length ? answers : null;
    }
    return answerAlone(message);
  }

  return { handle };
}
