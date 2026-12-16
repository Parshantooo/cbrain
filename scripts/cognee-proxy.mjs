// Token-checking reverse proxy in front of the local Cognee MCP server, for the Vercel deploy.
// Cognee MCP has no caller auth, so only requests carrying x-cbrain-token reach it.
// Usage: node scripts/cognee-proxy.mjs   (reads the token from .cognee-proxy-token; never prints it)
import http from 'node:http';
import fs from 'node:fs';
import crypto from 'node:crypto';

const token = fs.readFileSync(new URL('../.cognee-proxy-token', import.meta.url), 'utf8').trim();
if (token.length < 32) throw new Error('token too short');
const want = Buffer.from(token);
const PORT = 8100, TARGET = { host: '127.0.0.1', port: 8000 };

http.createServer((req, res) => {
  const got = Buffer.from(String(req.headers['x-cbrain-token'] ?? ''));
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) {
    res.writeHead(401, { 'content-type': 'text/plain' }).end('unauthorized');
    return;
  }
  const headers = { ...req.headers };
  delete headers['x-cbrain-token'];
  headers.host = `${TARGET.host}:${TARGET.port}`;
  const up = http.request({ ...TARGET, method: req.method, path: req.url, headers }, (r) => {
    res.writeHead(r.statusCode ?? 502, r.headers);
    r.pipe(res);
  });
  up.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end('upstream error'); });
  req.pipe(up);
}).listen(PORT, '127.0.0.1', () => console.log(`cognee proxy on 127.0.0.1:${PORT} -> ${TARGET.host}:${TARGET.port}`));
