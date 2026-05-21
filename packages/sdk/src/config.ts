/**
 * Package addresses needed to call into Sigil + its Deepbook deps.
 *
 * Fill these in once Sigil is published to testnet/mainnet. Deepbook IDs
 * come from the official Mysten deployment.
 */
export interface SigilPackages {
  /** The published Sigil package ID. */
  sigil: string;
  /** Mysten's Deepbook v3 package ID on the same network. */
  deepbook: string;
  /** Mysten's `token` package ID (provides `DEEP`) on the same network. */
  token: string;
}

/** Placeholder until Sigil is published. The web app must override these. */
export const PLACEHOLDER_PACKAGES: SigilPackages = {
  sigil: "0x0",
  deepbook: "0x0",
  token: "0x0",
};
