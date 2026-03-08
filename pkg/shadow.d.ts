/* tslint:disable */
/* eslint-disable */

export class HandshakeInitResult {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    readonly initBytes: Uint8Array;
    readonly sessionId: string;
}

export class HandshakeResponseResult {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    readonly remotePeerId: string;
    readonly responseBytes: Uint8Array;
}

export class ShadowEngine {
    free(): void;
    [Symbol.dispose](): void;
    assembleFile(file_id: string): Uint8Array;
    collectExpired(): any;
    completeHandshake(session_id: string, response_bytes: Uint8Array): string;
    createDeadDrop(recipient: string, text: string, ttl_hours: number): Uint8Array;
    createGroup(name: string, member_ids: any): any;
    decryptFromPeer(peer_id: string, ciphertext: Uint8Array): Uint8Array;
    encryptForPeer(peer_id: string, plaintext: Uint8Array): Uint8Array;
    exportEncryptedKey(passphrase: string): Uint8Array;
    /**
     * Export prekey state for localStorage persistence.
     */
    exportPrekeyState(): Uint8Array;
    static fromSecretKey(secret: Uint8Array): ShadowEngine;
    /**
     * Generate additional one-time prekeys.
     */
    generateOneTimePrekeys(count: number): void;
    getStoredDeadDrops(recipient_hint: string): any;
    hasSession(peer_id: string): boolean;
    static importEncryptedKey(passphrase: string, data: Uint8Array): ShadowEngine;
    /**
     * Import prekey state from localStorage.
     */
    importPrekeyState(data: Uint8Array): void;
    isKeyChanged(remote_peer_id: string): boolean;
    isMemoryOnly(): boolean;
    isVerified(remote_peer_id: string): boolean;
    listGroups(): any;
    markRead(message_id: bigint): void;
    constructor();
    /**
     * Get remaining one-time prekey count.
     */
    oneTimePrekeyCount(): number;
    panicWipe(): void;
    peerId(): string;
    peerIdShort(): string;
    /**
     * Returns our prekey bundle as bytes for publishing to the signaling server.
     */
    prekeyBundle(): Uint8Array;
    /**
     * Returns our prekey bundle as a JSON-friendly JsValue.
     */
    prekeyBundleJson(): any;
    prepareFileChunk(recipient: string, file_id: string, chunk_index: number, chunk_data: Uint8Array): Uint8Array;
    prepareFileOffer(recipient: string, filename: string, data: Uint8Array, mime_type: string, ephemeral_ttl?: number | null): any;
    processGroupInvite(from_peer: string, invite_bytes: Uint8Array): string;
    purgeExpiredDeadDrops(): void;
    queryDeadDrops(): Uint8Array;
    receiveEnvelope(sender_peer_id: string, envelope_bytes: Uint8Array): any;
    receiveGroupMessage(group_id: string, sender: string, msg_bytes: Uint8Array): any;
    respondToHandshake(init_bytes: Uint8Array): HandshakeResponseResult;
    /**
     * Rotate the signed prekey (call periodically, e.g., weekly).
     */
    rotateSignedPrekey(): void;
    routeEnvelope(envelope_bytes: Uint8Array): any;
    routerStats(): any;
    safetyNumber(remote_peer_id: string): string;
    sendEphemeral(recipient: string, text: string, ttl_seconds: number): Uint8Array;
    sendGroupMessage(group_id: string, text: string): any;
    sendReadReceipt(recipient: string, message_id: string): Uint8Array;
    sendText(recipient: string, text: string): Uint8Array;
    setMemoryOnly(enabled: boolean): void;
    setupDecoy(real_passphrase: string, decoy_passphrase: string): Uint8Array;
    /**
     * Signs a message with this identity's Ed25519 key.
     */
    sign(message: Uint8Array): Uint8Array;
    startHandshake(): HandshakeInitResult;
    storeDeadDrop(envelope_bytes: Uint8Array): void;
    static unlockVault(vault_bytes: Uint8Array, passphrase: string): ShadowEngine;
    verifyPeer(remote_peer_id: string): void;
    /**
     * Initiate X3DH with a remote peer's prekey bundle (they can be offline).
     * Returns JSON with: shared_secret init established, init_message bytes to send, peer_id.
     * Also initializes the Double Ratchet automatically.
     */
    x3dhInitiate(bundle_bytes: Uint8Array): any;
    /**
     * Process an incoming X3DH initial message from a remote peer.
     * Completes the key agreement and initializes the Double Ratchet.
     * Returns the remote peer_id.
     */
    x3dhRespond(init_bytes: Uint8Array): string;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_handshakeinitresult_free: (a: number, b: number) => void;
    readonly __wbg_shadowengine_free: (a: number, b: number) => void;
    readonly handshakeinitresult_initBytes: (a: number, b: number) => void;
    readonly handshakeinitresult_sessionId: (a: number, b: number) => void;
    readonly shadowengine_assembleFile: (a: number, b: number, c: number, d: number) => void;
    readonly shadowengine_collectExpired: (a: number) => number;
    readonly shadowengine_completeHandshake: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly shadowengine_createDeadDrop: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void;
    readonly shadowengine_createGroup: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly shadowengine_decryptFromPeer: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly shadowengine_encryptForPeer: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly shadowengine_exportEncryptedKey: (a: number, b: number, c: number, d: number) => void;
    readonly shadowengine_exportPrekeyState: (a: number, b: number) => void;
    readonly shadowengine_fromSecretKey: (a: number, b: number, c: number) => void;
    readonly shadowengine_generateOneTimePrekeys: (a: number, b: number) => void;
    readonly shadowengine_getStoredDeadDrops: (a: number, b: number, c: number) => number;
    readonly shadowengine_hasSession: (a: number, b: number, c: number) => number;
    readonly shadowengine_importEncryptedKey: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly shadowengine_importPrekeyState: (a: number, b: number, c: number, d: number) => void;
    readonly shadowengine_isKeyChanged: (a: number, b: number, c: number) => number;
    readonly shadowengine_isMemoryOnly: (a: number) => number;
    readonly shadowengine_isVerified: (a: number, b: number, c: number) => number;
    readonly shadowengine_listGroups: (a: number) => number;
    readonly shadowengine_markRead: (a: number, b: bigint) => void;
    readonly shadowengine_new: () => number;
    readonly shadowengine_oneTimePrekeyCount: (a: number) => number;
    readonly shadowengine_panicWipe: (a: number) => void;
    readonly shadowengine_peerId: (a: number, b: number) => void;
    readonly shadowengine_peerIdShort: (a: number, b: number) => void;
    readonly shadowengine_prekeyBundle: (a: number, b: number) => void;
    readonly shadowengine_prekeyBundleJson: (a: number) => number;
    readonly shadowengine_prepareFileChunk: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => void;
    readonly shadowengine_prepareFileOffer: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number, k: number) => void;
    readonly shadowengine_processGroupInvite: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly shadowengine_purgeExpiredDeadDrops: (a: number) => void;
    readonly shadowengine_queryDeadDrops: (a: number, b: number) => void;
    readonly shadowengine_receiveEnvelope: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly shadowengine_receiveGroupMessage: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => void;
    readonly shadowengine_respondToHandshake: (a: number, b: number, c: number, d: number) => void;
    readonly shadowengine_rotateSignedPrekey: (a: number) => void;
    readonly shadowengine_routeEnvelope: (a: number, b: number, c: number, d: number) => void;
    readonly shadowengine_routerStats: (a: number) => number;
    readonly shadowengine_safetyNumber: (a: number, b: number, c: number, d: number) => void;
    readonly shadowengine_sendEphemeral: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => void;
    readonly shadowengine_sendGroupMessage: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly shadowengine_sendReadReceipt: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly shadowengine_sendText: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly shadowengine_setMemoryOnly: (a: number, b: number) => void;
    readonly shadowengine_setupDecoy: (a: number, b: number, c: number, d: number, e: number, f: number) => void;
    readonly shadowengine_sign: (a: number, b: number, c: number, d: number) => void;
    readonly shadowengine_startHandshake: (a: number, b: number) => void;
    readonly shadowengine_storeDeadDrop: (a: number, b: number, c: number, d: number) => void;
    readonly shadowengine_unlockVault: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly shadowengine_verifyPeer: (a: number, b: number, c: number) => void;
    readonly shadowengine_x3dhInitiate: (a: number, b: number, c: number, d: number) => void;
    readonly shadowengine_x3dhRespond: (a: number, b: number, c: number, d: number) => void;
    readonly handshakeresponseresult_remotePeerId: (a: number, b: number) => void;
    readonly handshakeresponseresult_responseBytes: (a: number, b: number) => void;
    readonly __wbg_handshakeresponseresult_free: (a: number, b: number) => void;
    readonly __wbindgen_export: (a: number, b: number) => number;
    readonly __wbindgen_export2: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_export3: (a: number) => void;
    readonly __wbindgen_add_to_stack_pointer: (a: number) => number;
    readonly __wbindgen_export4: (a: number, b: number, c: number) => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
