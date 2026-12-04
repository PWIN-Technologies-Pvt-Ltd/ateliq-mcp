'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { PassThrough } = require('node:stream');
const { relay, parseSse } = require('../lib/relay.js');

function res(status, body, headers = {}) {
  const h = new Map(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  return { status, ok: status >= 200 && status < 300, headers: { get: (k) => h.get(k.toLowerCase()) ?? null }, text: async () => body };
}

async function run(lines, fetchImpl) {
  const input = new PassThrough();
  const output = new PassThrough();
  let out = '';
  output.on('data', (c) => { out += c; });
  const calls = [];
  const fetch = async (url, init) => { calls.push({ url, init }); return fetchImpl(JSON.parse(init.body), calls.length); };
  const done = relay({ url: 'https://example.test/mcp', input, output, fetch });
  for (const l of lines) input.write(`${l}\n`);
  input.end();
  await done;
  return { messages: out.trim() ? out.trim().split('\n').map((l) => JSON.parse(l)) : [], calls };
}

test('parseSse reads data lines', () => {
  assert.deepStrictEqual(parseSse('event: message\ndata: {"jsonrpc":"2.0","id":1,"result":{}}\n\n'), [{ jsonrpc: '2.0', id: 1, result: {} }]);
});

test('relays in order, keeps session and protocol headers', async () => {
  const { messages, calls } = await run([
    JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
    JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
    JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }),
  ], (msg) => {
    if (msg.method === 'initialize') return res(200, JSON.stringify({ jsonrpc: '2.0', id: 1, result: { protocolVersion: '2025-06-18' } }), { 'content-type': 'application/json', 'mcp-session-id': 's1' });
    if (msg.method === 'notifications/initialized') return res(202, '');
    return res(200, `data: ${JSON.stringify({ jsonrpc: '2.0', id: 2, result: { tools: [] } })}\n\n`, { 'content-type': 'text/event-stream' });
  });
  assert.deepStrictEqual(messages.map((m) => m.id), [1, 2]);
  assert.strictEqual(calls[2].init.headers['mcp-session-id'], 's1');
  assert.strictEqual(calls[2].init.headers['mcp-protocol-version'], '2025-06-18');
  assert.strictEqual(calls[0].init.headers['mcp-protocol-version'], undefined);
});

test('answers a request with a JSON-RPC error when the server fails', async () => {
  const { messages } = await run([JSON.stringify({ jsonrpc: '2.0', id: 7, method: 'tools/list' })], () => res(502, 'bad gateway', { 'content-type': 'text/plain' }));
  assert.strictEqual(messages[0].id, 7);
  assert.match(messages[0].error.message, /502/);
});

test('answers a request when the network fails, stays silent for notifications', async () => {
  const { messages } = await run([
    JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
    JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'ping' }),
  ], () => { throw new Error('offline'); });
  assert.strictEqual(messages.length, 1);
  assert.strictEqual(messages[0].id, 3);
});

test('bad JSON gets a parse error', async () => {
  const { messages } = await run(['{nope'], () => res(200, '{}'));
  assert.strictEqual(messages[0].error.code, -32700);
});
