/**
 * Every event handler the indexer ships with. One file on purpose — there's a
 * lot of repetition (parse → log → maybe bump a counter or update a state row)
 * and it stays grep-able when it all lives next to each other.
 *
 * Adding a new event = one more `registry.set(...)` block.
 */
import { eq } from "drizzle-orm";
import {
	users,
	indexedAgencies,
	indexedPermits,
	indexedPermitCaps,
	indexedPermitsUses,
	type PermitPolicies,
	type Window,
} from "@sigil/db";
import { client } from "./_common/client";
import { db } from "./_common/db";
import { EventRegistry, type EventCtx } from "./listener";
import { normalizeStructTag } from "@mysten/sui/utils";

export const registry = new EventRegistry();

// ─── helpers ──────────────────────────────────────────────────────────────────

/** Extract the string type from BCS `TypeName` objects or strings */
function extractTypeName(typeObj: any): string {
	const raw =
		typeof typeObj === "string"
			? typeObj
			: typeObj && typeof typeObj.name === "string"
				? typeObj.name
				: String(typeObj);
	return normalizeStructTag(raw);
}

/** Recursively stringify bigints so the value survives the jsonb encoder. */
function jsonSafe(value: unknown): Record<string, unknown> {
	return JSON.parse(
		JSON.stringify(value, (_, v) => (typeof v === "bigint" ? v.toString() : v)),
	);
}

/**
 * Locks the Permit row, applies `mutate` to a writable PermitPolicies, and
 * writes it back. Used by every adapter policy-state event so the JSONB
 * updates don't race.
 */
async function patchPermitPolicies(
	ctx: EventCtx,
	permitId: string,
	mutate: (policies: PermitPolicies) => void,
) {
	await db.transaction(async (tx) => {
		const [permit] = await tx.select({ policies: indexedPermits.policies })
			.from(indexedPermits)
			.where(eq(indexedPermits.suiId, permitId))
			.for("update");
		if (!permit) {
			console.warn(`[indexer] Permit ${permitId} not found; skipping policy event ${ctx.eventType}`);
			return;
		}
		const policies = (permit.policies ?? {}) as PermitPolicies;
		mutate(policies);
		await tx.update(indexedPermits)
			.set({ policies, lastCheckpoint: ctx.checkpoint })
			.where(eq(indexedPermits.suiId, permitId));
	});
}

/** Build the per-window array stored in PermitPolicies from parallel u64 vectors. */
function makeWindows(maxes: unknown, resetsMs: unknown): Window[] {
	const maxArr = (maxes as bigint[] | undefined) ?? [];
	const resetArr = (resetsMs as bigint[] | undefined) ?? [];
	return maxArr.map((max, i) => ({
		max: String(max),
		resetMs: String(resetArr[i] ?? 0n),
	}));
}

/**
 * Standardizes inserting adapter/action events into `indexedPermitsUses`.
 * Looks up the `agencyId` via the given `permitId` to satisfy FK constraints.
 */
async function logUseEvent(
	ctx: EventCtx,
	permitId: string,
	data: unknown,
) {
	await db.transaction(async (tx) => {
		// 1. Fetch agencyId attached to the permit.
		const [permit] = await tx.select({ agencyId: indexedPermits.agencyId })
			.from(indexedPermits)
			.where(eq(indexedPermits.suiId, permitId))
			.limit(1);

		if (!permit) {
			console.warn(`[indexer] Permit ${permitId} not found, skipping event ${ctx.eventType}`);
			return;
		}

		// 2. Extract specific capId if the event structure provides one
		const capId = (data as any)?.permit_cap_id ? String((data as any).permit_cap_id) : null;

		// 3. Insert into the specific uses log table
		await tx.insert(indexedPermitsUses).values({
			agencyId: permit.agencyId,
			permitId: permitId,
			capId: capId,
			txDigest: ctx.txDigest,
			eventIndex: ctx.eventIndex,
			eventType: ctx.eventType,
			sender: ctx.sender,
			data: jsonSafe(data),
			checkpoint: ctx.checkpoint,
			timestampMs: ctx.timestampMs,
		}).onConflictDoNothing();
	});
}

// ─── agency ───────────────────────────────────────────────────────────────────

registry.set(client.sigil.events.agency.agencyCreated, {
	struct: client.sigil.bcs.agency.AgencyCreated,
	onEvent: async (data, ctx) => {
		await db.transaction(async (tx) => {
			// Ensure user exists before inserting agency (capOwnerAddress FK constraint)
			await tx.insert(users)
				.values({ suiAddress: ctx.sender })
				.onConflictDoNothing();

			await tx.insert(indexedAgencies)
				.values({
					suiId: String(data.agency_id),
					capOwnerAddress: ctx.sender,
					ownerCapId: String(data.owner_cap_id),
					balances: {},
					objects: {},
					lastCheckpoint: ctx.checkpoint,
				})
				.onConflictDoNothing();
		});
	},
});

registry.set(client.sigil.events.agency.balanceEvent, {
	struct: client.sigil.bcs.agency.BalanceEvent,
	onEvent: async (data, ctx) => {
		await db.transaction(async (tx) => {
			const agencyId = String(data.agency_id);
			const coinType = extractTypeName(data.coin_type);

			// Lock the row to prevent race conditions during JSONB updates
			const [agency] = await tx.select({ balances: indexedAgencies.balances })
				.from(indexedAgencies)
				.where(eq(indexedAgencies.suiId, agencyId))
				.for("update");

			if (!agency) return;

			const balances = (agency.balances || {}) as Record<string, string>;
			const current = BigInt(balances[coinType] || "0");
			const amount = BigInt(String(data.amount));
			const next = data.deposit ? current + amount : current - amount;

			if (next <= 0n) {
				delete balances[coinType];
			} else {
				balances[coinType] = next.toString();
			}

			await tx.update(indexedAgencies)
				.set({ balances, lastCheckpoint: ctx.checkpoint })
				.where(eq(indexedAgencies.suiId, agencyId));
		});
	},
});

registry.set(client.sigil.events.agency.objectEvent, {
	struct: client.sigil.bcs.agency.ObjectEvent,
	onEvent: async (data, ctx) => {
		await db.transaction(async (tx) => {
			const agencyId = String(data.agency_id);
			const objectId = String(data.object_id);
			const objectType = extractTypeName(data.object_type);

			const [agency] = await tx.select({ objects: indexedAgencies.objects })
				.from(indexedAgencies)
				.where(eq(indexedAgencies.suiId, agencyId))
				.for("update");

			if (!agency) return;

			const objects = (agency.objects || {}) as Record<string, string>;

			if (data.deposit) {
				objects[objectId] = objectType;
			} else {
				delete objects[objectId];
			}

			await tx.update(indexedAgencies)
				.set({ objects, lastCheckpoint: ctx.checkpoint })
				.where(eq(indexedAgencies.suiId, agencyId));
		});
	},
});

// ─── permit ───────────────────────────────────────────────────────────────────

registry.set(client.sigil.events.permit.permitCreated, {
	struct: client.sigil.bcs.permit.PermitCreated,
	onEvent: async (data, ctx) => {
		await db.transaction(async (tx) => {
			// onConflictDoUpdate (not DoNothing) so that if the web app pre-inserted
			// a name-only stub at creation time, we still fill in the authoritative
			// on-chain fields. `name` is intentionally left out of the update set.
			await tx.insert(indexedPermits)
				.values({
					suiId: String(data.permit_id),
					agencyId: String(data.agency_id),
					expiresAtMs: BigInt(data.expires_at ?? 0n),
					lastCheckpoint: ctx.checkpoint,
				})
				.onConflictDoUpdate({
					target: indexedPermits.suiId,
					set: {
						agencyId: String(data.agency_id),
						expiresAtMs: BigInt(data.expires_at ?? 0n),
						lastCheckpoint: ctx.checkpoint,
					},
				});
		});
	},
});

registry.set(client.sigil.events.permit.permitCapMinted, {
	struct: client.sigil.bcs.permit.PermitCapMinted,
	onEvent: async (data, ctx) => {
		await db.transaction(async (tx) => {
			await tx.insert(indexedPermitCaps)
				.values({
					capId: String(data.permit_cap_id),
					permitId: String(data.permit_id),
					isRevoked: false,
					lastCheckpoint: ctx.checkpoint,
				})
				.onConflictDoNothing();
		});
	},
});

registry.set(client.sigil.events.permit.permitCapRevoked, {
	struct: client.sigil.bcs.permit.PermitCapRevoked,
	onEvent: async (data, ctx) => {
		await db.transaction(async (tx) => {
			await tx.update(indexedPermitCaps)
				.set({
					isRevoked: true,
					lastCheckpoint: ctx.checkpoint,
					updatedAt: new Date(),
				})
				.where(eq(indexedPermitCaps.capId, String(data.permit_cap_id)));
		});
	},
});

registry.set(client.sigil.events.permit.permitExpiryUpdated, {
	struct: client.sigil.bcs.permit.PermitExpiryUpdated,
	onEvent: async (data, ctx) => {
		await db.transaction(async (tx) => {
			await tx.update(indexedPermits)
				.set({
					expiresAtMs: BigInt(data.expires_at ?? 0n),
					lastCheckpoint: ctx.checkpoint,
				})
				.where(eq(indexedPermits.suiId, String(data.permit_id)));
		});
	},
});

// ─── coin_adapter ─────────────────────────────────────────────────────────────

registry.set(client.sigil.events.coinAdapter.adapterRegistered, {
	struct: client.sigil.bcs.coinAdapter.AdapterRegistered,
	onEvent: (data, ctx) =>
		patchPermitPolicies(ctx, String(data.permit_id), (p) => {
			p.coinAdapter ??= { coins: {} };
		}),
});

registry.set(client.sigil.events.coinAdapter.policySet, {
	struct: client.sigil.bcs.coinAdapter.PolicySet,
	onEvent: (data, ctx) =>
		patchPermitPolicies(ctx, String(data.permit_id), (p) => {
			p.coinAdapter ??= { coins: {} };
			p.coinAdapter.coins[extractTypeName(data.coin_type)] = {
				perTxMax: String(data.per_tx_max),
				windows: makeWindows(data.windows_max, data.windows_reset_ms),
			};
		}),
});

registry.set(client.sigil.events.coinAdapter.policyRemoved, {
	struct: client.sigil.bcs.coinAdapter.PolicyRemoved,
	onEvent: (data, ctx) =>
		patchPermitPolicies(ctx, String(data.permit_id), (p) => {
			if (!p.coinAdapter) return;
			delete p.coinAdapter.coins[extractTypeName(data.coin_type)];
		}),
});

registry.set(client.sigil.events.coinAdapter.coinTaken, {
	struct: client.sigil.bcs.coinAdapter.CoinTaken,
	onEvent: (data, ctx) => logUseEvent(ctx, String(data.permit_id), data),
});

// ─── deepbook_swap_adapter ────────────────────────────────────────────────────

registry.set(client.sigil.events.deepbookSwap.adapterRegistered, {
	struct: client.sigil.bcs.deepbookSwap.AdapterRegistered,
	onEvent: (data, ctx) =>
		patchPermitPolicies(ctx, String(data.permit_id), (p) => {
			p.deepbookSwap ??= { pools: {}, coinBudgets: {} };
		}),
});

registry.set(client.sigil.events.deepbookSwap.poolPolicySet, {
	struct: client.sigil.bcs.deepbookSwap.PoolPolicySet,
	onEvent: (data, ctx) =>
		patchPermitPolicies(ctx, String(data.permit_id), (p) => {
			p.deepbookSwap ??= { pools: {}, coinBudgets: {} };
			p.deepbookSwap.pools[String(data.pool_id)] = {
				maxInPerTx: String(data.max_in_per_tx),
			};
		}),
});

registry.set(client.sigil.events.deepbookSwap.poolPolicyRemoved, {
	struct: client.sigil.bcs.deepbookSwap.PoolPolicyRemoved,
	onEvent: (data, ctx) =>
		patchPermitPolicies(ctx, String(data.permit_id), (p) => {
			if (!p.deepbookSwap) return;
			delete p.deepbookSwap.pools[String(data.pool_id)];
		}),
});

registry.set(client.sigil.events.deepbookSwap.coinBudgetSet, {
	struct: client.sigil.bcs.deepbookSwap.CoinBudgetSet,
	onEvent: (data, ctx) =>
		patchPermitPolicies(ctx, String(data.permit_id), (p) => {
			p.deepbookSwap ??= { pools: {}, coinBudgets: {} };
			p.deepbookSwap.coinBudgets[extractTypeName(data.coin_type)] = {
				perTxMax: String(data.per_tx_max),
				windows: makeWindows(data.windows_max, data.windows_reset_ms),
			};
		}),
});

registry.set(client.sigil.events.deepbookSwap.coinBudgetRemoved, {
	struct: client.sigil.bcs.deepbookSwap.CoinBudgetRemoved,
	onEvent: (data, ctx) =>
		patchPermitPolicies(ctx, String(data.permit_id), (p) => {
			if (!p.deepbookSwap) return;
			delete p.deepbookSwap.coinBudgets[extractTypeName(data.coin_type)];
		}),
});

registry.set(client.sigil.events.deepbookSwap.maxDeepFeeSet, {
	struct: client.sigil.bcs.deepbookSwap.MaxDeepFeeSet,
	onEvent: (data, ctx) =>
		patchPermitPolicies(ctx, String(data.permit_id), (p) => {
			p.deepbookSwap ??= { pools: {}, coinBudgets: {} };
			p.deepbookSwap.maxDeepFeePerTx = String(data.max_deep_fee_per_tx);
		}),
});

registry.set(client.sigil.events.deepbookSwap.swapExecuted, {
	struct: client.sigil.bcs.deepbookSwap.SwapExecuted,
	onEvent: (data, ctx) => logUseEvent(ctx, String(data.permit_id), data),
});

// ─── deepbook_orders_adapter ──────────────────────────────────────────────────

registry.set(client.sigil.events.deepbookOrders.adapterRegistered, {
	struct: client.sigil.bcs.deepbookOrders.AdapterRegistered,
	onEvent: (data, ctx) =>
		patchPermitPolicies(ctx, String(data.permit_id), (p) => {
			p.deepbookOrders ??= { pools: {} };
		}),
});

registry.set(client.sigil.events.deepbookOrders.adapterUnregistered, {
	struct: client.sigil.bcs.deepbookOrders.AdapterUnregistered,
	onEvent: (data, ctx) =>
		patchPermitPolicies(ctx, String(data.permit_id), (p) => {
			delete p.deepbookOrders;
		}),
});

registry.set(client.sigil.events.deepbookOrders.poolPolicySet, {
	struct: client.sigil.bcs.deepbookOrders.PoolPolicySet,
	onEvent: (data, ctx) =>
		patchPermitPolicies(ctx, String(data.permit_id), (p) => {
			p.deepbookOrders ??= { pools: {} };
			p.deepbookOrders.pools[String(data.pool_id)] = {
				maxOrderQuantity: String(data.max_order_quantity),
				priceMin: String(data.price_min),
				priceMax: String(data.price_max),
				allowedSides: Number(data.allowed_sides),
				requirePostOnly: Boolean(data.require_post_only),
				requirePayWithDeep: Boolean(data.require_pay_with_deep),
			};
		}),
});

registry.set(client.sigil.events.deepbookOrders.poolPolicyRemoved, {
	struct: client.sigil.bcs.deepbookOrders.PoolPolicyRemoved,
	onEvent: (data, ctx) =>
		patchPermitPolicies(ctx, String(data.permit_id), (p) => {
			if (!p.deepbookOrders) return;
			delete p.deepbookOrders.pools[String(data.pool_id)];
		}),
});

registry.set(client.sigil.events.deepbookOrders.maxOpenOrdersSet, {
	struct: client.sigil.bcs.deepbookOrders.MaxOpenOrdersSet,
	onEvent: (data, ctx) =>
		patchPermitPolicies(ctx, String(data.permit_id), (p) => {
			p.deepbookOrders ??= { pools: {} };
			p.deepbookOrders.maxOpenOrders = String(data.max_open_orders);
		}),
});

registry.set(client.sigil.events.deepbookOrders.openOrdersReset, {
	struct: client.sigil.bcs.deepbookOrders.OpenOrdersReset,
	onEvent: (data, ctx) => logUseEvent(ctx, String(data.permit_id), data),
});

registry.set(client.sigil.events.deepbookOrders.limitOrderPlaced, {
	struct: client.sigil.bcs.deepbookOrders.LimitOrderPlaced,
	onEvent: (data, ctx) => logUseEvent(ctx, String(data.permit_id), data),
});

registry.set(client.sigil.events.deepbookOrders.marketOrderPlaced, {
	struct: client.sigil.bcs.deepbookOrders.MarketOrderPlaced,
	onEvent: (data, ctx) => logUseEvent(ctx, String(data.permit_id), data),
});

registry.set(client.sigil.events.deepbookOrders.orderModified, {
	struct: client.sigil.bcs.deepbookOrders.OrderModified,
	onEvent: (data, ctx) => logUseEvent(ctx, String(data.permit_id), data),
});

registry.set(client.sigil.events.deepbookOrders.orderCanceled, {
	struct: client.sigil.bcs.deepbookOrders.OrderCanceled,
	onEvent: (data, ctx) => logUseEvent(ctx, String(data.permit_id), data),
});

registry.set(client.sigil.events.deepbookOrders.ordersCanceled, {
	struct: client.sigil.bcs.deepbookOrders.OrdersCanceled,
	onEvent: (data, ctx) => logUseEvent(ctx, String(data.permit_id), data),
});

registry.set(client.sigil.events.deepbookOrders.allOrdersCanceled, {
	struct: client.sigil.bcs.deepbookOrders.AllOrdersCanceled,
	onEvent: (data, ctx) => logUseEvent(ctx, String(data.permit_id), data),
});

registry.set(client.sigil.events.deepbookOrders.settledAmountsWithdrawn, {
	struct: client.sigil.bcs.deepbookOrders.SettledAmountsWithdrawn,
	onEvent: (data, ctx) => logUseEvent(ctx, String(data.permit_id), data),
});

registry.set(client.sigil.events.deepbookOrders.rebatesClaimed, {
	struct: client.sigil.bcs.deepbookOrders.RebatesClaimed,
	onEvent: (data, ctx) => logUseEvent(ctx, String(data.permit_id), data),
});
