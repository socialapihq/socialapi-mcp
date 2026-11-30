#!/usr/bin/env node
// stdio transport: one JSON-RPC message per line in, one per line out. Only protocol
// messages go to stdout; anything else goes to stderr.

import { createInterface } from "node:readline";
import { createServer, settings } from "../src/server.js";

const server = createServer(settings());
const pending = new Set();

function send(message) {
  if (message !== null && message !== undefined) process.stdout.write(`${JSON.stringify(message)}\n`);
}

const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });

lines.on("line", (line) => {
  if (!line.trim()) return;
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error: the line is not JSON." } });
    return;
  }
  // Messages are answered as they finish, so a slow call does not hold up a quick one.
  const work = server
    .handle(message)
    .then(send, (error) => process.stderr.write(`socialapi-mcp: ${error?.message ?? error}\n`))
    .finally(() => pending.delete(work));
  pending.add(work);
});

// When the client closes stdin, the answers still running are finished and the process
// ends on its own once nothing is left to do. Never `process.exit()` here: on Windows it
// aborts (libuv's "UV_HANDLE_CLOSING" assertion) while fetch's sockets are closing.
lines.on("close", () => {
  process.exitCode = 0;
});
