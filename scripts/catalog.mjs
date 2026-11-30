// Refreshes catalog.json, the copy of the hosted server's catalog the package answers
// from when it has no key and cannot reach the server. `SOCIALAPI_MCP_URL` points it at
// another server (a local one in development).

import { writeFileSync } from "node:fs";

const base = (process.env.SOCIALAPI_MCP_URL || "https://api.socialapi.sh/mcp").replace(/\/$/, "");
const response = await fetch(`${base}/catalog`);
if (!response.ok) throw new Error(`${base}/catalog answered ${response.status}`);
const catalog = await response.json();
for (const field of ["tools", "prompts", "resources", "instructions", "serverInfo", "capabilities"]) {
  if (!catalog[field]) throw new Error(`the catalog has no ${field}`);
}
writeFileSync(new URL("../src/catalog.json", import.meta.url), `${JSON.stringify(catalog, null, 2)}\n`);
console.log(
  `catalog.json: ${catalog.tools.length} tools, ${catalog.prompts.length} prompts, ${catalog.resources.length} resources`,
);
