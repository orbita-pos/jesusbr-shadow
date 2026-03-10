# Shadow

**Peer-to-peer encrypted communication with zero server-side message storage.**

Shadow is a P2P encrypted messaging platform where all communication flows directly between peers. The cryptographic core is written in Rust and compiled to WebAssembly, running entirely in the browser. A lightweight Node.js signaling server handles peer discovery only -- no messages ever touch or are stored on any server.

---

## Features

- **End-to-end encrypted messaging** -- every message is encrypted using the Signal protocol (X3DH + Double Ratchet) before leaving your device.
- **P2P file sharing** -- send files of any size directly to peers over encrypted WebRTC data channels.
- **Voice and video calls** -- encrypted real-time media streams via WebRTC, peer-to-peer with no intermediary.
- **Group messaging** -- multi-party conversations secured with pairwise encrypted channels between each participant.
- **Disappearing messages** -- configurable self-destruct timers ensure messages are deleted after a set duration.
- **Offline message queuing** -- messages are queued locally and delivered automatically when the recipient comes online.
- **No server-side storage** -- the signaling server facilitates peer discovery and prekey exchange only. Messages never exist on any server.
- **Browser-native** -- the entire cryptographic stack runs in the browser via Rust compiled to WebAssembly.

## Architecture

### Why P2P?

Traditional messaging platforms route all messages through central servers, creating a single point of trust, failure, and surveillance. Shadow eliminates this by establishing direct connections between peers:

1. **Peer A** publishes prekeys to the signaling server.
2. **Peer B** fetches Peer A's prekeys and performs X3DH key agreement locally.
3. A WebRTC data channel is established directly between the two peers.
4. All subsequent messages flow peer-to-peer, encrypted with the Double Ratchet protocol.
5. The signaling server is no longer involved once the connection is established.

### Cryptographic Protocol

Shadow implements the Signal protocol, the same cryptographic foundation used by Signal, WhatsApp, and other secure messengers.

#### X3DH (Extended Triple Diffie-Hellman) -- Session Establishment

Each user generates and publishes a bundle of cryptographic keys:

| Key Type         | Purpose                                               |
|------------------|-------------------------------------------------------|
| Identity Key     | Long-term key pair that represents the user           |
| Signed Prekey    | Medium-term key pair, signed by the identity key      |
| One-Time Prekeys | Ephemeral keys consumed once per session establishment|

When initiating a session, the sender performs three (or four) Diffie-Hellman computations against these keys to derive a shared secret -- without requiring the recipient to be online.

#### Double Ratchet -- Message Encryption

Once a session is established, every message is encrypted with a unique key derived from the Double Ratchet algorithm:

| Property         | Guarantee                                                              |
|------------------|------------------------------------------------------------------------|
| Forward Secrecy  | Compromising a current key does not expose past messages               |
| Future Secrecy   | The ratchet advances with each message, recovering from key compromise |
| AES-256-GCM      | Authenticated encryption for every message payload                     |
| Per-Message Keys | Each message uses a distinct encryption key                            |

The ratchet advances with every message exchange, ensuring that even if a single message key is compromised, no other messages -- past or future -- can be decrypted.

### Data Flow

```
[Peer A: Browser + WASM]           [Signaling Server]           [Peer B: Browser + WASM]
         |                                |                                |
         |--- publish prekey bundle ----->|                                |
         |                                |<--- fetch prekey bundle ------|
         |                                |                                |
         |<============ WebRTC P2P Connection (encrypted) ===============>|
         |                                                                 |
         |--- X3DH key agreement (local) -----> shared secret             |
         |--- Double Ratchet message ------------------------------------>|
         |<--- Double Ratchet message ------------------------------------|
         |                                                                 |
         |  [all data: messages, files, voice, video -- direct P2P]       |
```

## Tech Stack

### Cryptographic Core

| Technology     | Role                                          |
|----------------|-----------------------------------------------|
| Rust           | Cryptographic primitives and protocol logic   |
| WebAssembly    | Browser runtime for the compiled Rust core    |
| X3DH           | Asynchronous key agreement for session setup  |
| Double Ratchet | Forward-secure message encryption             |
| AES-256-GCM    | Authenticated symmetric encryption            |

### Communication Layer

| Technology | Role                                              |
|------------|---------------------------------------------------|
| WebRTC     | P2P data channels (messaging, file transfer)      |
| WebRTC     | P2P media streams (voice and video calls)         |
| Node.js    | Signaling server for peer discovery and prekeys   |

### Frontend

| Technology              | Role                                 |
|-------------------------|--------------------------------------|
| TypeScript / JavaScript | User interface and application logic |
| WebAssembly             | In-browser cryptographic runtime     |

## Getting Started

### Prerequisites

- Rust (stable toolchain) with `wasm-pack`
- Node.js (v18 or later)
- npm

### Building the WASM Module

```bash
cd crypto
wasm-pack build --target web
```

### Running the Signaling Server

```bash
cd signaling-server
npm install
npm start
```

The signaling server will start and listen for peer discovery requests.

### Running the Frontend

```bash
cd frontend
npm install
npm run dev
```

The application will be available at `http://localhost:3000`.

## Security Properties

| Property                  | Description                                                         |
|---------------------------|---------------------------------------------------------------------|
| End-to-End Encryption     | Only the communicating peers can read message contents               |
| Forward Secrecy           | Past messages remain secure even if long-term keys are compromised  |
| Future Secrecy            | Key ratcheting ensures recovery from temporary key compromise       |
| No Server-Side Storage    | Messages are never stored on, or routed through, any server         |
| Deniable Authentication   | X3DH provides cryptographic deniability for both parties            |
| Per-Message Keys          | Each message is encrypted with a unique, independently derived key  |

## License

This project is licensed under the [MIT License](LICENSE).
