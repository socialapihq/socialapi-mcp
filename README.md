<p align="center">
  <a href="https://socialapi.sh"><img src="https://socialapi.sh/images/socialapi-appicon-512.png" alt="SocialAPI" width="72" height="72"></a>
</p>

<h1 align="center">SocialAPI MCP Server</h1>

<p align="center">
  Read public social media data from Claude, ChatGPT, Cursor and any other MCP app.
</p>

<p align="center">
  <a href="https://socialapi.sh">Website</a> ·
  <a href="https://socialapi.sh/docs/mcp">Docs</a> ·
  <a href="https://socialapi.sh/pricing">Pricing</a>
</p>

<p align="center">
  <a href="https://glama.ai/mcp/connectors/sh.socialapi/socialapi"><img src="https://glama.ai/mcp/connectors/sh.socialapi/socialapi/badges/score.svg" alt="SocialAPI MCP connector"></a>
</p>

---

SocialAPI is the social media API for apps and AI agents. Its hosted MCP server lets an assistant read public profiles, posts, comments, searches and trends from TikTok, Instagram, YouTube, X, Reddit, LinkedIn, Facebook, Threads, Pinterest, Bluesky, Twitch and more, in one schema.

There is nothing to install or run. The server is hosted at:

```
https://api.socialapi.sh/mcp
```

It uses Streamable HTTP and signs in with OAuth in your browser, so there is no key to copy. Every account starts with 100 free credits, no card needed.

## What You Can Ask

- "How many followers does Nike have on TikTok and on Instagram?"
- "Summarize the top comments on this YouTube video."
- "What are people on Reddit saying about the new iPhone this week?"
- "Compare the last ten posts of these two accounts."
- "List the products mentioned in this TikTok's transcript."

## Tools

Every endpoint of the API is reachable through three tools, so the assistant's context stays small however many endpoints there are.

| Tool | What it does |
| --- | --- |
| `find_endpoints` | Finds the endpoint for a task, in plain words, such as "tiktok comments" |
| `call_endpoint` | Calls an endpoint by name with its arguments |
| `get_credits` | Tells how many credits are left, for free |

See [Tools](https://socialapi.sh/docs/mcp/tools) for what each one takes and answers.

## Setup

Add the server to your app, start the connection, sign in to SocialAPI in the browser, pick a workspace and click **Allow**.

<details open>
<summary><b>Claude</b></summary>

Open **Settings → Connectors → Add custom connector**, name it SocialAPI and enter `https://api.socialapi.sh/mcp`. Click **Connect** and allow it in the browser. This works in claude.ai and Claude Desktop alike.

</details>

<details>
<summary><b>ChatGPT</b></summary>

Open **Settings → Apps → Advanced settings** and turn on **Developer mode**. Click **Create app**, name it SocialAPI, enter `https://api.socialapi.sh/mcp` and leave the authentication on **OAuth**.

</details>

<details>
<summary><b>Claude Code</b></summary>

```bash
claude mcp add --transport http socialapi https://api.socialapi.sh/mcp
```

Then run `/mcp`, select **socialapi** and sign in in the browser.

</details>

<details>
<summary><b>Cursor</b></summary>

Add to `~/.cursor/mcp.json`, or `.cursor/mcp.json` in a project:

```json
{
  "mcpServers": {
    "socialapi": {
      "url": "https://api.socialapi.sh/mcp"
    }
  }
}
```

Then open **Cursor Settings → MCP** and click **Needs authentication** under **socialapi**.

</details>

<details>
<summary><b>VS Code</b></summary>

Add to `.vscode/mcp.json`:

```json
{
  "servers": {
    "socialapi": {
      "type": "http",
      "url": "https://api.socialapi.sh/mcp"
    }
  }
}
```

Start it from the file or with **MCP: List Servers**, and allow it when VS Code asks you to sign in.

</details>

<details>
<summary><b>Codex</b></summary>

```bash
codex mcp add socialapi --url https://api.socialapi.sh/mcp
codex mcp login socialapi
```

</details>

<details>
<summary><b>Apps that only run local servers</b></summary>

Bridge the server with [`mcp-remote`](https://www.npmjs.com/package/mcp-remote):

```json
{
  "mcpServers": {
    "socialapi": {
      "command": "npx",
      "args": ["-y", "mcp-remote@latest", "https://api.socialapi.sh/mcp"]
    }
  }
}
```

</details>

### With an API Key

For a script or a server that cannot open a browser, send a key from **API Keys** in the dashboard instead:

```bash
claude mcp add --transport http socialapi https://api.socialapi.sh/mcp \
  --header "Authorization: Bearer $SOCIALAPI_API_KEY"
```

## Credits

Most calls cost 1 credit, transcripts and a few heavier endpoints more. Finding an endpoint, checking credits, cached answers and failed calls are free. Credit packs never expire. See [Pricing](https://socialapi.sh/pricing).

## More

- [Documentation](https://socialapi.sh/docs)
- [TypeScript SDK](https://github.com/socialapihq/socialapi-node) · [Python SDK](https://github.com/socialapihq/socialapi-python)
- Official MCP Registry: `sh.socialapi/socialapi`
- Support: [support@socialapi.sh](mailto:support@socialapi.sh)

## License

This repository holds the server's listing and setup guide, under the [MIT License](LICENSE). The server itself is hosted by SocialAPI and covered by its [Terms of Service](https://socialapi.sh/terms).
