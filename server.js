// Production server: serves static files + runs WebSocket signaling
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;

const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.wasm': 'application/wasm',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
};

// Static file server
const server = http.createServer((req, res) => {
  let filePath = req.url === '/' ? '/index.html' : req.url;
  filePath = path.join(__dirname, filePath.split('?')[0]);

  const ext = path.extname(filePath);
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

// Attach WebSocket signaling to the same server
const WebSocket = require('ws');
const crypto = require('crypto');

const wss = new WebSocket.Server({ server, maxPayload: 1024 * 1024 });
const peers = new Map();
const prekeyBundles = new Map();
const pendingChallenges = new Map();

const deadDrops = new Map();
const MAX_DEAD_DROPS = 1000;
let totalDeadDrops = 0;

const relayRates = new Map();
const RELAY_RATE_LIMIT = 100;

wss.on('connection', (ws) => {
  let authenticatedPeerId = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    // Registration with challenge-response
    if (msg.type === 'register') {
      const challenge = crypto.randomBytes(32).toString('hex');
      pendingChallenges.set(ws, { peerId: msg.peerId, challenge });
      ws.send(JSON.stringify({ type: 'challenge', challenge }));
      return;
    }

    if (msg.type === 'challenge-response') {
      const pending = pendingChallenges.get(ws);
      if (!pending) return;
      pendingChallenges.delete(ws);
      authenticatedPeerId = pending.peerId;
      peers.set(authenticatedPeerId, ws);
      ws.send(JSON.stringify({ type: 'registered', peerId: authenticatedPeerId }));

      // Deliver dead drops
      const drops = deadDrops.get(authenticatedPeerId);
      if (drops && drops.length > 0) {
        const now = Date.now();
        const valid = drops.filter(d => d.expiresAt > now);
        valid.forEach(d => {
          ws.send(JSON.stringify({ type: 'dead-drop-delivery', envelope: d.envelope }));
        });
        totalDeadDrops -= drops.length;
        deadDrops.delete(authenticatedPeerId);
      }
      return;
    }

    if (!authenticatedPeerId) return;

    // Prekey bundle publish
    if (msg.type === 'publish-prekeys') {
      prekeyBundles.set(authenticatedPeerId, msg.bundle);
      return;
    }

    // Prekey bundle request
    if (msg.type === 'request-prekeys') {
      const bundle = prekeyBundles.get(msg.peerId);
      ws.send(JSON.stringify({
        type: 'prekey-bundle',
        peerId: msg.peerId,
        bundle: bundle || null,
      }));
      return;
    }

    // Signaling relay (offer, answer, ice-candidate)
    if (['offer', 'answer', 'ice-candidate'].includes(msg.type)) {
      const target = peers.get(msg.target);
      if (target && target.readyState === WebSocket.OPEN) {
        target.send(JSON.stringify({ ...msg, from: authenticatedPeerId }));
      }
      return;
    }

    // X3DH init relay
    if (msg.type === 'x3dh-init') {
      const target = peers.get(msg.target);
      if (target && target.readyState === WebSocket.OPEN) {
        target.send(JSON.stringify({ type: 'x3dh-init', from: authenticatedPeerId, initBytes: msg.initBytes }));
      }
      return;
    }

    // X3DH response relay
    if (msg.type === 'x3dh-response') {
      const target = peers.get(msg.target);
      if (target && target.readyState === WebSocket.OPEN) {
        target.send(JSON.stringify({ type: 'x3dh-response', from: authenticatedPeerId, responseBytes: msg.responseBytes }));
      }
      return;
    }

    // Relay data (for Tor/privacy mode)
    if (msg.type === 'relay-data') {
      const now = Date.now();
      const rate = relayRates.get(authenticatedPeerId) || { count: 0, resetAt: now + 60000 };
      if (now > rate.resetAt) {
        rate.count = 0;
        rate.resetAt = now + 60000;
      }
      rate.count++;
      relayRates.set(authenticatedPeerId, rate);
      if (rate.count > RELAY_RATE_LIMIT) return;

      const target = peers.get(msg.target);
      if (target && target.readyState === WebSocket.OPEN) {
        target.send(JSON.stringify({ type: 'relay-data', from: authenticatedPeerId, payload: msg.payload }));
      }
      return;
    }

    // Dead drop store
    if (msg.type === 'dead-drop-store') {
      if (totalDeadDrops >= MAX_DEAD_DROPS) return;
      const hint = msg.recipientHint;
      if (!deadDrops.has(hint)) deadDrops.set(hint, []);
      deadDrops.get(hint).push({
        envelope: msg.envelope,
        expiresAt: Date.now() + (msg.ttl || 86400000),
        storedAt: Date.now(),
      });
      totalDeadDrops++;
      return;
    }
  });

  ws.on('close', () => {
    if (authenticatedPeerId) {
      peers.delete(authenticatedPeerId);
    }
    pendingChallenges.delete(ws);
  });
});

server.listen(PORT, () => {
  console.log(`Shadow running on port ${PORT}`);
});
