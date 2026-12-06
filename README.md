# Ateliq MCP server (ateliq-mcp)

[![npm](https://img.shields.io/npm/v/ateliq-mcp)](https://www.npmjs.com/package/ateliq-mcp) [![MCP Registry](https://img.shields.io/badge/MCP%20Registry-co.ateliq%2Fmcp-blue)](https://registry.modelcontextprotocol.io/v0/servers?search=co.ateliq/mcp) [![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

Official MCP server for Ateliq. Remote: `https://ateliq.co/api/mcp` (Streamable HTTP, no key). Local: `npx -y ateliq-mcp`. Documentation: [ateliq.co/docs/mcp](https://ateliq.co/docs/mcp/).

[![Ateliq MCP server](https://mcprush.com/badge/ateliq-mcp/card.svg)](https://mcprush.com/to/ateliq-mcp?ref=badge)

![ChatGPT answering questions about Ateliq with the Ateliq MCP server: what it does for a jewellery store, prices in an interactive card, and today's 22k gold price](media/chatgpt-ateliq-mcp.gif)

*ChatGPT with the Ateliq MCP server added as a connector (2x speed): it explains Ateliq for a jewellery store, shows prices in the server's pricing card, and reads today's gold price.*

<p><img src="media/mcp-inspector.gif" alt="The official MCP Inspector CLI listing the nine Ateliq tools over npx -y ateliq-mcp and calling get_gold_price" width="720"></p>

*`npx -y ateliq-mcp` with the official MCP Inspector: the nine tools, then a live `get_gold_price` call.*

The MCP server for [Ateliq](https://ateliq.co), AI for fashion and jewellery brands: an in-store AI stylist with live try-on (the Ateliq Mirror and Counter) and twelve AI agents for trends, design, shoots and campaigns.

Ask your agent about Ateliq and it can search ateliq.co, read any page, list products and agents, quote current prices, read the gold spot price, and request a demo for you. No key is needed.

This package runs the server over stdio for agent apps that start servers with a command. It forwards to Ateliq's hosted server at `https://ateliq.co/api/mcp`, which you can also add directly as a remote (Streamable HTTP) server.

## Add it to your agent

Claude Desktop, Cursor, Windsurf and other apps that take a command:

```json
{
  "mcpServers": {
    "ateliq": { "command": "npx", "args": ["-y", "ateliq-mcp"] }
  }
}
```

Claude Code:

```sh
claude mcp add ateliq -- npx -y ateliq-mcp
# or, as a remote server:
claude mcp add --transport http ateliq https://ateliq.co/api/mcp
```

VS Code (`.vscode/mcp.json`):

```json
{ "servers": { "ateliq": { "type": "stdio", "command": "npx", "args": ["-y", "ateliq-mcp"] } } }
```

## Tools

| Tool | What it does |
| --- | --- |
| `search_ateliq_site` | Search every page of ateliq.co |
| `get_ateliq_page` | Read one page in full, as Markdown |
| `list_ateliq_products`, `get_ateliq_product` | The Mirror, Counter, Studio and the rest |
| `get_ateliq_pricing` | Current plans, hardware and credit prices in US dollars |
| `list_ateliq_agents` | The twelve AI agents and what each does |
| `get_gold_price` | The international gold spot price |
| `request_ateliq_demo` | Ask for a demo for a person who wants one (the only tool that writes) |
| `get_demo_request_status` | Check a demo request |

## Options

- `--url <url>` or `ATELIQ_MCP_URL`: another endpoint, for example the sandbox.
- `--version`, `--help`.

Needs Node 18 or later. Logs go to stderr; stdout carries only MCP messages.

## The pricing card

`get_ateliq_pricing` also returns an MCP App view, so hosts that render MCP Apps, such as ChatGPT, show the plans as a card:

<p><img src="media/chatgpt-pricing-card.png" alt="Ateliq pricing card rendered by ChatGPT from the get_ateliq_pricing tool: Starter $299, Scale $1,499, Enterprise custom" width="720"></p>

## Links

- MCP docs: https://ateliq.co/docs/mcp/
- REST API and SDK: https://ateliq.co/docs/api/ and the [`ateliq`](https://www.npmjs.com/package/ateliq) package
- Agent plugin for Claude Code, Codex, Cursor and Gemini CLI: https://github.com/PWIN-Technologies-Pvt-Ltd/ateliq-agent-plugin

MIT licence. Made by PWIN Technologies Pvt Ltd.

## Links

- MCP server documentation: https://ateliq.co/docs/mcp/
- Ateliq API documentation: https://ateliq.co/docs/api/
- SDK for JavaScript, TypeScript and Python: https://github.com/PWIN-Technologies-Pvt-Ltd/ateliq-sdk
- Plugins for Claude Code, Codex, Cursor and the Gemini CLI: https://github.com/PWIN-Technologies-Pvt-Ltd/ateliq-agent-plugin
- Official MCP Registry name: `co.ateliq/mcp`

This repository holds the source of the [`ateliq-mcp`](https://www.npmjs.com/package/ateliq-mcp) npm package. Releases are also kept in [ateliq-agent-plugin/packages/ateliq-mcp](https://github.com/PWIN-Technologies-Pvt-Ltd/ateliq-agent-plugin/tree/main/packages/ateliq-mcp).
