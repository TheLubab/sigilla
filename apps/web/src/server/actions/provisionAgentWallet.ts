"use server";

import { eq } from "drizzle-orm";
import { createAgentWallet } from "@sigil/custody";
import { agencyNodes } from "@sigil/db";
import { env } from "@/env";
import { db } from "@/lib/db";
import { requireSession } from "@/lib/auth/session";

const AGENT_KINDS = new Set(["llm-agent", "strategy-agent", "mcp-server"]);

export async function provisionAgentWallet(
	agentNodeId: string,
): Promise<{ suiAddress: string }> {
	await requireSession();

	// Idempotency: if a wallet already exists, return its address rather than
	// minting another keypair (which would orphan the previous one).
	const existing = await db.query.agentWallets.findFirst({
		where: { agentNodeId },
		columns: { suiAddress: true },
	});
	if (existing) return { suiAddress: existing.suiAddress };

	const agent = await db.query.agencyNodes.findFirst({
		where: { id: agentNodeId },
		columns: { id: true, kind: true, config: true },
	});
	if (!agent) throw new Error("Agent node not found");
	if (!AGENT_KINDS.has(agent.kind)) {
		throw new Error(`Cannot provision a wallet for a ${agent.kind} node`);
	}

	const masterKey = new Uint8Array(Buffer.from(env.CUSTODY_MASTER_KEY, "hex"));
	const { suiAddress } = await createAgentWallet(db, masterKey, agentNodeId);

	// Stamp the address onto the node config so downstream code (cap-issuance,
	// canvas guards) sees it without joining against agent_wallets.
	const nextConfig = { ...(agent.config as object), hotWalletAddress: suiAddress };
	await db
		.update(agencyNodes)
		.set({ config: nextConfig as never })
		.where(eq(agencyNodes.id, agentNodeId));

	return { suiAddress };
}
