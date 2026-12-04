'use strict';
// Relays newline-delimited JSON-RPC from a stdio MCP client to a
// Streamable HTTP MCP server, one message at a time, in order.

const readline = require('node:readline');

const PROTOCOL_HEADER = 'mcp-protocol-version';
const SESSION_HEADER = 'mcp-session-id';

/** The JSON-RPC messages in a server-sent events body. */
function parseSse(text) {
  const out = [];
  for (const block of String(text).split(/\r?\n\r?\n/)) {
    const data = block.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).replace(/^ /, '')).join('\n');
    if (!data) continue;
    try { out.push(JSON.parse(data)); } catch { /* not JSON: skip */ }
  }
  return out;
}

function errorFor(msg, message, code = -32000) {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg) || msg.id === undefined || msg.id === null || !msg.method) return null;
  return { jsonrpc: '2.0', id: msg.id, error: { code, message } };
}

/**
 * Starts relaying. Resolves when the input ends and every message is answered.
 * opts: { url, input, output, log, userAgent, fetch }
 */
function relay(opts) {
  const doFetch = opts.fetch || globalThis.fetch;
  if (typeof doFetch !== 'function') return Promise.reject(new Error('needs Node 18 or later (no fetch)'));
  const log = opts.log || (() => {});
  const state = { session: null, protocol: null };
  const write = (m) => opts.output.write(`${JSON.stringify(m)}\n`);

  async function send(line) {
    let msg;
    try { msg = JSON.parse(line); } catch {
      write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
      return;
    }
    const headers = {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    };
    if (opts.userAgent) headers['user-agent'] = opts.userAgent;
    if (state.session) headers[SESSION_HEADER] = state.session;
    if (state.protocol) headers[PROTOCOL_HEADER] = state.protocol;

    let res;
    try {
      res = await doFetch(opts.url, { method: 'POST', headers, body: line });
    } catch (e) {
      log(`could not reach ${opts.url}: ${e && e.message ? e.message : e}`);
      const err = errorFor(msg, `Could not reach the Ateliq MCP server at ${opts.url}`);
      if (err) write(err);
      return;
    }

    const sid = res.headers.get(SESSION_HEADER);
    if (sid) state.session = sid;
    if (msg && msg.method === 'initialize') state.protocol = null;

    const type = (res.headers.get('content-type') || '').toLowerCase();
    const body = res.status === 202 || res.status === 204 ? '' : await res.text();

    let replies = [];
    if (type.includes('text/event-stream')) replies = parseSse(body);
    else if (body.trim()) {
      try {
        const parsed = JSON.parse(body);
        replies = Array.isArray(parsed) ? parsed : [parsed];
      } catch { replies = []; }
    }

    // Keep only JSON-RPC answers; a problem+json error body is not one.
    replies = replies.filter((r) => r && typeof r === 'object' && r.jsonrpc === '2.0');

    if (!replies.length && !res.ok) {
      log(`HTTP ${res.status} from ${opts.url}`);
      const err = errorFor(msg, `The Ateliq MCP server answered HTTP ${res.status}`);
      if (err) write(err);
      return;
    }

    for (const r of replies) {
      if (msg && msg.method === 'initialize' && r.id === msg.id && r.result && r.result.protocolVersion) state.protocol = r.result.protocolVersion;
      write(r);
    }
  }

  return new Promise((resolve) => {
    let chain = Promise.resolve();
    const rl = readline.createInterface({ input: opts.input, crlfDelay: Infinity });
    rl.on('line', (line) => {
      if (!line.trim()) return;
      chain = chain.then(() => send(line)).catch((e) => log(`unexpected: ${e && e.message ? e.message : e}`));
    });
    rl.on('close', () => { chain.then(resolve); });
  });
}

module.exports = { relay, parseSse };
