This tiny package is agents keychain: it owns the lifecycle of per-agent Sui hot wallets and the encryption of their private keys at rest.

Three layers, low to high:

### encrypt.ts - crypto primitive

- **encrypt(plaintext, masterKey)**: AES-256-GCM. Generates a random 16-byte IV per call, encrypts, and returns a colon-joined string "iv:ciphertext:authTag" (all hex). GCM gives both confidentiality and
  authentication (the authTag detects tampering).

- **decrypt(encoded, masterKey)**: reverse: splits the string, verifies the authTag (throws if tampered), returns plaintext bytes.

> masterKey must be exactly 32 bytes. Supplied via the CUSTODY_MASTER_KEY env var (64-hex-char string).

### encrypt.ts - Sui keypairs

- **generateKeypair()**: fresh Ed25519 keypair via Mysten's SDK. Returns the live Ed25519Keypair and the private key serialized as UTF-8-encoded bytes of the bech32 "suiprivkey1…" string.

- **signerFromPrivateKey(bytes)**: reverse: decodes the bytes as UTF-8 bech32, reconstructs the Ed25519Keypair.

### service.ts - DB operations

- **createAgentWallet(db, masterKey, agentNodeId)**: the "provision" path. Generates a keypair, encrypts the private key, inserts a row into agent_wallets linking it to the agent node. Returns { walletId, suiAddress }.

- **loadAgentSigner(db, masterKey, walletId)**: the "use" path. Looks up the encrypted blob by wallet id, decrypts, reconstructs the keypair. The worker handlers call this every tick to sign PTBs. Returns a live Ed25519Keypair the SuiClient can sign with.
