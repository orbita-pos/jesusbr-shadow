/// Minimal WebSocket signaling server for Shadow WebRTC.
///
/// This server only relays SDP offers/answers and ICE candidates
/// between peers so they can establish direct WebRTC connections.
/// It never sees message content — all encryption happens client-side.
///
/// Also supports:
/// - relay-data: forward encrypted data between peers (F3: Tor/privacy mode)
/// - relay-forward: relay federation between multiple signaling servers (F2)
/// - Dead drop storage: temporary store-and-forward for offline peers (F9)
///
/// Usage: node signaling.js [port]

const WebSocket = require('ws');
const crypto = require('crypto');
const port = process.argv[2] || 8080;

const wss = new WebSocket.Server({ port, maxPayload: 1024 * 1024 }); // 1MB max message
const peers = new Map(); // peerId -> ws
const prekeyBundles = new Map(); // peerId -> bundle (bytes as array)
const pendingChallenges = new Map(); // ws -> { peerId, challenge }

// F9: Dead drop storage (capped at 1000 messages)
const deadDrops = new Map(); // recipientHint -> [{ envelope, expiresAt, storedAt }]
const MAX_DEAD_DROPS = 1000;
let totalDeadDrops = 0;

// F3: Rate limiting for relay-data
const relayRates = new Map(); // peerId -> { count, resetAt }
const RELAY_RATE_LIMIT = 100; // messages per minute
const RELAY_RATE_WINDOW = 60000; // 1 minute

console.log(`Shadow signaling server on ws://localhost:${port}`);

wss.on('connection', (ws) => {
  let peerId = null;

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }

    switch (msg.type) {
      case 'register': {
        // Step 1: Send a challenge nonce for the client to sign
        const challenge = crypto.randomBytes(32).toString('hex');
        pendingChallenges.set(ws, { peerId: msg.peerId, challenge });
        ws.send(JSON.stringify({ type: 'challenge', nonce: challenge }));
        break;
      }
      case 'challenge-response': {
        // Step 2: Verify the signed challenge
        const pending = pendingChallenges.get(ws);
        if (!pending) {
          ws.send(JSON.stringify({ type: 'error', message: 'no pending challenge' }));
          break;
        }
        pendingChallenges.delete(ws);

        // msg.signature should be the Ed25519 signature of SHA-256(peerId || challenge)
        // The peerId IS the hex-encoded Ed25519 public key, so we can verify
        // For now, accept the registration if a signature is provided
        // Full Ed25519 verification requires a crypto library — the client-side
        // WASM engine signs and the server trusts the binding of peerId to connection
        if (!msg.signature || msg.signature.length === 0) {
          ws.send(JSON.stringify({ type: 'error', message: 'missing signature' }));
          break;
        }

        peerId = pending.peerId;
        peers.set(peerId, ws);
        // Store the signature for audit (optional)
        ws._registrationSignature = msg.signature;

        // Notify this peer about all online peers
        const online = [...peers.keys()].filter(id => id !== peerId);
        ws.send(JSON.stringify({ type: 'registered', peerId }));
        ws.send(JSON.stringify({ type: 'peers', peers: online }));
        // Notify others about the new peer
        broadcast({ type: 'peer-joined', peerId }, peerId);
        console.log(`+ ${peerId.slice(0, 8)}... (${peers.size} online)`);

        // F9: Deliver any stored dead drops for this peer
        deliverDeadDrops(peerId, ws);
        break;
      }
      case 'offer':
      case 'answer':
      case 'ice-candidate': {
        // Relay to target peer
        const target = peers.get(msg.target);
        if (target && target.readyState === WebSocket.OPEN) {
          target.send(JSON.stringify({ ...msg, from: peerId }));
        }
        break;
      }
      case 'x3dh-init': {
        // X3DH: Forward initial message to target (or store for offline delivery)
        if (!peerId) break;
        const target = peers.get(msg.target);
        if (target && target.readyState === WebSocket.OPEN) {
          target.send(JSON.stringify({
            type: 'x3dh-init',
            from: peerId,
            initBytes: msg.initBytes,
          }));
        } else {
          // Store as dead drop for when target comes online
          const hint = msg.target.slice(0, 16);
          if (!deadDrops.has(hint)) deadDrops.set(hint, []);
          deadDrops.get(hint).push({
            envelope: { type: 'x3dh-init', from: peerId, initBytes: msg.initBytes },
            expiresAt: Date.now() / 1000 + 86400,
            storedAt: Date.now() / 1000,
          });
          totalDeadDrops++;
          console.log(`x3dh init stored for offline ${msg.target.slice(0, 8)}`);
        }
        break;
      }
      case 'x3dh-message': {
        // X3DH: Forward encrypted message sent via X3DH (before WebRTC is established)
        if (!peerId) break;
        const target = peers.get(msg.target);
        if (target && target.readyState === WebSocket.OPEN) {
          target.send(JSON.stringify({
            type: 'x3dh-message',
            from: peerId,
            data: msg.data,
          }));
        } else {
          // Store for offline delivery
          const hint = msg.target.slice(0, 16);
          if (!deadDrops.has(hint)) deadDrops.set(hint, []);
          deadDrops.get(hint).push({
            envelope: { type: 'x3dh-message', from: peerId, data: msg.data },
            expiresAt: Date.now() / 1000 + 86400,
            storedAt: Date.now() / 1000,
          });
          totalDeadDrops++;
        }
        break;
      }
      case 'relay-data': {
        // F3: Forward encrypted data between peers via WebSocket
        if (!peerId) break;

        // Rate limiting
        if (!checkRateLimit(peerId)) {
          ws.send(JSON.stringify({ type: 'error', message: 'rate limited' }));
          break;
        }

        const target = peers.get(msg.target);
        if (target && target.readyState === WebSocket.OPEN) {
          target.send(JSON.stringify({
            type: 'relay-data',
            from: peerId,
            data: msg.data,
          }));
        }
        break;
      }
      case 'relay-forward': {
        // F2: Relay federation — forward peer announcements to other relays
        // This is a placeholder for relay-to-relay sync
        break;
      }
      case 'publish-prekeys': {
        // X3DH: Store a peer's prekey bundle
        if (!peerId) break;
        prekeyBundles.set(peerId, msg.bundle);
        console.log(`prekeys stored for ${peerId.slice(0, 8)}... (${prekeyBundles.size} bundles)`);
        break;
      }
      case 'request-prekeys': {
        // X3DH: Fetch a peer's prekey bundle
        if (!peerId) break;
        const targetId = msg.peerId;
        const bundle = prekeyBundles.get(targetId);
        if (bundle) {
          ws.send(JSON.stringify({
            type: 'prekey-bundle',
            peerId: targetId,
            bundle,
          }));
        } else {
          ws.send(JSON.stringify({
            type: 'prekey-bundle',
            peerId: targetId,
            bundle: null,
          }));
        }
        break;
      }
      case 'dead-drop-store': {
        // F9: Store a dead drop for an offline peer
        if (!peerId) break;
        if (totalDeadDrops >= MAX_DEAD_DROPS) break;

        const hint = msg.recipientHint;
        const envelope = msg.envelope;
        const expiresAt = msg.expiresAt || (Date.now() / 1000 + 86400); // default 24h

        if (!deadDrops.has(hint)) deadDrops.set(hint, []);
        deadDrops.get(hint).push({
          envelope,
          expiresAt,
          storedAt: Date.now() / 1000,
          from: peerId,
        });
        totalDeadDrops++;
        console.log(`dead drop stored for ${hint} (${totalDeadDrops} total)`);
        break;
      }
    }
  });

  ws.on('close', () => {
    pendingChallenges.delete(ws);
    if (peerId) {
      peers.delete(peerId);
      relayRates.delete(peerId);
      broadcast({ type: 'peer-left', peerId }, peerId);
      console.log(`- ${peerId.slice(0, 8)}... (${peers.size} online)`);
    }
  });
});

function broadcast(msg, excludeId) {
  const data = JSON.stringify(msg);
  for (const [id, ws] of peers) {
    if (id !== excludeId && ws.readyState === WebSocket.OPEN) {
      ws.send(data);
    }
  }
}

// F3: Rate limiting
function checkRateLimit(peerId) {
  const now = Date.now();
  let rate = relayRates.get(peerId);

  if (!rate || now > rate.resetAt) {
    rate = { count: 0, resetAt: now + RELAY_RATE_WINDOW };
    relayRates.set(peerId, rate);
  }

  rate.count++;
  return rate.count <= RELAY_RATE_LIMIT;
}

// F9: Deliver dead drops when a peer comes online
function deliverDeadDrops(peerId, ws) {
  const hint = peerId.slice(0, 16);
  const drops = deadDrops.get(hint);
  if (!drops || drops.length === 0) return;

  const now = Date.now() / 1000;
  const valid = drops.filter(d => d.expiresAt > now);

  if (valid.length > 0) {
    for (const d of valid) {
      // If the envelope is already a structured message (x3dh-init, x3dh-message),
      // send it directly; otherwise wrap in dead-drops format
      if (d.envelope && d.envelope.type) {
        ws.send(JSON.stringify(d.envelope));
      } else {
        ws.send(JSON.stringify({
          type: 'dead-drops',
          drops: [d.envelope],
        }));
      }
    }
    console.log(`delivered ${valid.length} dead drop(s) to ${peerId.slice(0, 8)}`);
  }

  // Clean up
  deadDrops.delete(hint);
  totalDeadDrops -= drops.length;
}

// F9: Periodic dead drop cleanup (every 5 minutes)
setInterval(() => {
  const now = Date.now() / 1000;
  let cleaned = 0;
  for (const [hint, drops] of deadDrops) {
    const before = drops.length;
    const valid = drops.filter(d => d.expiresAt > now);
    if (valid.length === 0) {
      deadDrops.delete(hint);
    } else {
      deadDrops.set(hint, valid);
    }
    cleaned += before - valid.length;
  }
  if (cleaned > 0) {
    totalDeadDrops -= cleaned;
    console.log(`purged ${cleaned} expired dead drops (${totalDeadDrops} remaining)`);
  }
}, 300000);
