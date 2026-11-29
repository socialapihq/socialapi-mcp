# Installing the SocialAPI MCP Server

SocialAPI is a hosted remote MCP server. There is nothing to clone, build or run: add its URL to the client's configuration.

## Server

- URL: `https://api.socialapi.sh/mcp`
- Transport: Streamable HTTP
- Auth: OAuth in the browser (default), or an API key sent as `Authorization: Bearer sapi_…`

## Cline

Add this to `cline_mcp_settings.json`:

```json
{
  "mcpServers": {
    "socialapi": {
      "type": "streamableHttp",
      "url": "https://api.socialapi.sh/mcp"
    }
  }
}
```

On the first connection a browser window opens. The user signs in to SocialAPI (or creates an account, which starts with 100 free credits), picks a workspace and clicks **Allow**.

### With an API key instead

If the user has a key from **API Keys** at https://app.socialapi.sh, send it as a header and no browser sign-in is needed:

```json
{
  "mcpServers": {
    "socialapi": {
      "type": "streamableHttp",
      "url": "https://api.socialapi.sh/mcp",
      "headers": {
        "Authorization": "Bearer sapi_YOUR_KEY"
      }
    }
  }
}
```

## Check the Connection

Call the `get_credits` tool. If it answers with a balance, the server is connected. Then use `find_endpoints` to find an endpoint in plain words and `call_endpoint` to call it.
