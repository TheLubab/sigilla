import type { RunContext } from "../context";

export type ActiveRunContext = RunContext & {
	wallet: NonNullable<RunContext["wallet"]>;
	permit: NonNullable<RunContext["permit"]>;
	permitCapId: string;
};

export function assertPermitActive(ctx: RunContext): asserts ctx is ActiveRunContext {
	if (!ctx.wallet) throw new Error("Agent has no provisioned hot wallet");
	if (!ctx.permit) throw new Error("Agent has no permit configured");
	if (!ctx.permitCapId) throw new Error("Agent has no PermitCap issued — use 'Issue PermitCap' in the UI");
	const now = BigInt(Date.now());
	if (ctx.permit.expiresAtMs > 0n && now >= ctx.permit.expiresAtMs) {
		throw new Error(`Permit expired at ${ctx.permit.expiresAtMs}`);
	}
}
