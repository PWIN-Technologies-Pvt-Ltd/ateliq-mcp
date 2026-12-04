#!/usr/bin/env node
// Ateliq MCP server for agent apps that start servers over stdio.
// It forwards every message to Ateliq's hosted MCP server and writes the
// answers back. No key is needed. https://ateliq.co/docs/mcp/
'use strict';

const { relay } = require('../lib/relay.js');
const pkg = require('../package.json');

const DEFAULT_URL = 'https://ateliq.co/api/mcp';

const HELP = `ateliq-mcp ${pkg.version}

Ateliq's MCP server over stdio: AI for fashion and jewellery brands.
Search ateliq.co, get products, prices and agents, and request a demo.

Usage in an MCP client config:
  { "command": "npx", "args": ["-y", "ateliq-mcp"] }

Options:
  --url <url>   Another endpoint (default ${DEFAULT_URL}, or ATELIQ_MCP_URL)
  --version     Print the version
  --help        Print this help

Docs: https://ateliq.co/docs/mcp/
`;

function main(argv) {
  let url = process.env.ATELIQ_MCP_URL || DEFAULT_URL;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--help' || a === '-h') { process.stdout.write(HELP); return; }
    if (a === '--version' || a === '-v') { process.stdout.write(`${pkg.version}\n`); return; }
    if (a === '--url') { url = argv[++i]; continue; }
    if (a.startsWith('--url=')) { url = a.slice(6); continue; }
    process.stderr.write(`ateliq-mcp: unknown option ${a}\n`);
    process.exitCode = 2;
    return;
  }
  try { new URL(url); } catch { process.stderr.write(`ateliq-mcp: not a URL: ${url}\n`); process.exitCode = 2; return; }
  relay({ url, input: process.stdin, output: process.stdout, log: (m) => process.stderr.write(`ateliq-mcp: ${m}\n`), userAgent: `ateliq-mcp/${pkg.version} node/${process.versions.node}` })
    .catch((e) => { process.stderr.write(`ateliq-mcp: ${e && e.message ? e.message : e}\n`); process.exitCode = 1; });
}

main(process.argv.slice(2));
