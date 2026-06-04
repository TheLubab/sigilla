import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";

export function generateKeypair(): { keypair: Ed25519Keypair; privateKeyBytes: Uint8Array } {
	const keypair = Ed25519Keypair.generate();
	// getSecretKey() returns the Bech32-encoded private key ("suiprivkey1…")
	const privateKeyBytes = new TextEncoder().encode(keypair.getSecretKey());
	return { keypair, privateKeyBytes };
}

export function signerFromPrivateKey(privateKeyBytes: Uint8Array): Ed25519Keypair {
	const secretKey = new TextDecoder().decode(privateKeyBytes);
	return Ed25519Keypair.fromSecretKey(secretKey);
}
