import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_BYTES = 16;
const KEY_BYTES = 32;

// Returns "{iv_hex}:{ciphertext_hex}:{authTag_hex}"
export function encrypt(plaintext: Uint8Array, masterKey: Uint8Array): string {
  if (masterKey.length !== KEY_BYTES) {
    throw new Error(`Master key must be exactly ${KEY_BYTES} bytes`);
  }
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, masterKey, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${ciphertext.toString("hex")}:${authTag.toString("hex")}`;
}

export function decrypt(encoded: string, masterKey: Uint8Array): Uint8Array {
  if (masterKey.length !== KEY_BYTES) {
    throw new Error(`Master key must be exactly ${KEY_BYTES} bytes`);
  }
  const parts = encoded.split(":");
  if (parts.length !== 3) {
    throw new Error("Malformed encrypted key - expected iv:ciphertext:authTag");
  }
  const [ivHex, ciphertextHex, authTagHex] = parts as [string, string, string];
  const decipher = createDecipheriv(
    ALGORITHM,
    masterKey,
    Buffer.from(ivHex, "hex"),
  );
  decipher.setAuthTag(Buffer.from(authTagHex, "hex"));
  return new Uint8Array(
    Buffer.concat([
      decipher.update(Buffer.from(ciphertextHex, "hex")),
      decipher.final(),
    ]),
  );
}
