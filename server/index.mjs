import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const port = Number(process.env.PORT ?? 8787);
const root = process.cwd();
const distDir = path.join(root, 'dist');
const statePath = process.env.CONTROL_STATE_PATH
  ? path.resolve(root, process.env.CONTROL_STATE_PATH)
  : path.join(root, 'server', 'control-state.json');

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.map': 'application/json; charset=utf-8'
};

function blankState() {
  return { users: [], groups: [], messages: [], logs: [], voice: [], theme: 'classic', notice: '', updatedAt: new Date().toISOString() };
}

function readState() {
  try {
    const parsed = JSON.parse(fs.readFileSync(statePath, 'utf8'));
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      groups: Array.isArray(parsed.groups) ? parsed.groups : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      logs: Array.isArray(parsed.logs) ? parsed.logs : [],
      voice: Array.isArray(parsed.voice) ? parsed.voice : [],
      theme: ['classic', 'night', 'ledger'].includes(parsed.theme) ? parsed.theme : 'classic',
      notice: typeof parsed.notice === 'string' ? parsed.notice : '',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString()
    };
  } catch {
    return blankState();
  }
}

function writeState(state) {
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`);
}

function sendJson(response, status, payload) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(payload));
}

function sendFile(response, filePath) {
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
    const fallback = path.join(distDir, 'index.html');
    if (fs.existsSync(fallback)) {
      response.writeHead(200, { 'Content-Type': mimeTypes['.html'] });
      fs.createReadStream(fallback).pipe(response);
      return;
    }
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Not found');
    return;
  }
  const extension = path.extname(filePath).toLowerCase();
  response.writeHead(200, { 'Content-Type': mimeTypes[extension] ?? 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(response);
}

const server = http.createServer((request, response) => {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }

  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);

  if (url.pathname === '/api/health') {
    sendJson(response, 200, { ok: true, service: 'bhashakatha-control', time: new Date().toISOString() });
    return;
  }

  if (url.pathname === '/api/control' && request.method === 'GET') {
    sendJson(response, 200, readState());
    return;
  }

  if (url.pathname === '/api/control' && request.method === 'POST') {
    const chunks = [];
    request.on('data', (chunk) => {
      chunks.push(chunk);
      if (chunks.reduce((total, item) => total + item.length, 0) > 8000000) {
        request.destroy();
      }
    });
    request.on('end', () => {
      try {
        const payload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        const state = {
          users: Array.isArray(payload.users) ? payload.users : [],
          groups: Array.isArray(payload.groups) ? payload.groups : [],
          messages: Array.isArray(payload.messages) ? payload.messages : [],
          logs: Array.isArray(payload.logs) ? payload.logs : [],
          voice: Array.isArray(payload.voice) ? payload.voice : [],
          theme: ['classic', 'night', 'ledger'].includes(payload.theme) ? payload.theme : 'classic',
          notice: typeof payload.notice === 'string' ? payload.notice : '',
          updatedAt: new Date().toISOString()
        };
        writeState(state);
        sendJson(response, 200, state);
      } catch {
        sendJson(response, 400, { ok: false, error: 'Invalid control payload' });
      }
    });
    return;
  }

  if (url.pathname.startsWith('/api/')) {
    sendJson(response, 404, { ok: false, error: 'Unknown endpoint' });
    return;
  }

  const requested = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  const filePath = path.resolve(distDir, `.${requested}`);
  if (!filePath.startsWith(distDir)) {
    response.writeHead(403);
    response.end();
    return;
  }
  sendFile(response, filePath);
});

server.listen(port, () => {
  process.stdout.write(`BhashaKatha control server listening on http://localhost:${port}\n`);
});
