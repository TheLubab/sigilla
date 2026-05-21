export interface PermitData {
	permitId: string;
	/** Stored for on-chain revoke; not shown in UI. */
	permitCapId: string;
}

export interface DraftPermitData {
	expiresAtMs: number;
}
