// Marker error: signing/submitting the on-chain tx failed. dispatch.ts
// translates this into a BullMQ UnrecoverableError so the job is NOT retried.
// Used for deterministic failures we don't want to hammer (gas, policy
// reject, slippage, expired permit). Pre-tx errors (LLM call, RPC blips
// before submission) are left as plain Error so BullMQ's normal retry kicks in.
export class OnChainTxError extends Error {
	constructor(message: string, options?: { cause?: unknown }) {
		super(message, options);
		this.name = "OnChainTxError";
	}
}
