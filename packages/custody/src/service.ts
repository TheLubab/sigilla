import type { Db } from "@sigil/db";
import { agentWallets } from "@sigil/db";
import { decrypt, encrypt } from "./encrypt.js";
import { generateKeypair, signerFromPrivateKey } from "./wallet.js";
import type { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";

export async function createAgentWallet(
  db: Db,
  masterKey: Uint8Array,
  agentNodeId: string,
): Promise<{ walletId: string; suiAddress: string }> {
  const { keypair, privateKeyBytes } = generateKeypair();
  const suiAddress = keypair.getPublicKey().toSuiAddress();
  const encryptedPrivateKey = encrypt(privateKeyBytes, masterKey);

  const rows = await db
    .insert(agentWallets)
    .values({ agentNodeId, suiAddress, encryptedPrivateKey })
    .returning({ id: agentWallets.id, suiAddress: agentWallets.suiAddress });

  const row = rows[0];
  if (!row) throw new Error("Failed to create agent wallet");
  return { walletId: row.id, suiAddress: row.suiAddress };
}

export async function loadAgentSigner(
  db: Db,
  masterKey: Uint8Array,
  walletId: string,
): Promise<Ed25519Keypair> {
  const row = await db.query.agentWallets.findFirst({
    where: { id: walletId },
    columns: { encryptedPrivateKey: true },
  });
  if (!row) throw new Error("Agent wallet not found");
  const privateKeyBytes = decrypt(row.encryptedPrivateKey, masterKey);
  return signerFromPrivateKey(privateKeyBytes);
}
