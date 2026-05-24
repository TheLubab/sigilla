"use client";

import type { Node } from "@xyflow/react";
import { useCanvas } from "@/canvas/useCanvas";
import {
	CopyFieldRow,
	DeployingNotice,
	InspectorSection,
	ErrorBanner,
} from "@/canvas/ui/inspector/primitives";

import type { PermitNodeData, PolicyConfig } from "..";

import type { CoinConfigForm } from "../policies/spending";
import type { SwapConfigForm } from "../policies/quickswap";
import type { OrderbookConfigForm } from "../policies/orderbook";
import { defaultCoinConfig, SpendingForm, SPENDING_DESCRIPTION } from "../policies/spending";
import { defaultSwapConfig, QuickswapForm, QUICKSWAP_DESCRIPTION } from "../policies/quickswap";
import { defaultOrderbookConfig, OrderbookForm, ORDERBOOK_DESCRIPTION } from "../policies/orderbook";
import { replacePolicy } from "../policies/shared";
import { ExpiryPicker } from "../policies/expiry";

export const PERMIT_DESCRIPTION = "Sets the rules for what your agent is allowed to do.";

// ─── Inspector ────────────────────────────────────────────────────────────────

export function Inspector({ node }: { node: Node<PermitNodeData, "permit"> }) {
	const patch = useCanvas((s) => s.patchNodeData);
	const data = node.data;
	const policies = data.policies ?? [];
	const deploying = data.state === "deploying";
	const draft = data.draftPermit ?? { expiresAtMs: 0 };

	type SpendingPolicy = Extract<PolicyConfig, { kind: "spending" }>;
	type QuickswapPolicy = Extract<PolicyConfig, { kind: "quickswap" }>;
	type OrderbookPolicy = Extract<PolicyConfig, { kind: "orderbook" }>;

	const spending = policies.find((p): p is SpendingPolicy => p.kind === "spending");
	const quickswap = policies.find((p): p is QuickswapPolicy => p.kind === "quickswap");
	const orderbook = policies.find((p): p is OrderbookPolicy => p.kind === "orderbook");

	const enable = (kind: "spending" | "quickswap" | "orderbook") => {
		const config =
			kind === "spending" ? defaultCoinConfig() :
				kind === "quickswap" ? defaultSwapConfig() :
					defaultOrderbookConfig();
		patch(node.id, {
			policies: [...policies, { id: kind, kind, config } as PolicyConfig],
		} as any);
	};

	const disable = (kind: string) => {
		patch(node.id, { policies: policies.filter((p) => p.kind !== kind) } as any);
	};

	const patchSpending = (config: CoinConfigForm) => {
		if (!spending) return;
		patch(node.id, { policies: replacePolicy(policies, { ...spending, config }) } as any);
	};

	const patchQuickswap = (config: SwapConfigForm) => {
		if (!quickswap) return;
		patch(node.id, { policies: replacePolicy(policies, { ...quickswap, config }) } as any);
	};

	const patchOrderbook = (config: OrderbookConfigForm) => {
		if (!orderbook) return;
		patch(node.id, { policies: replacePolicy(policies, { ...orderbook, config }) } as any);
	};

	return (
		<div className="flex flex-col gap-4">
			<p className="text-xs text-muted">{PERMIT_DESCRIPTION}</p>

			{deploying && <DeployingNotice />}

			<div className={deploying ? "pointer-events-none opacity-50 flex flex-col gap-4" : "flex flex-col gap-4"}>
				{data.permit && (
					<InspectorSection label="Details">
						<CopyFieldRow label="Permit ID" value={data.permit.permitId} />
					</InspectorSection>
				)}

				<InspectorSection
					label="Spending"
					info={SPENDING_DESCRIPTION}
					onAdd={!spending ? () => enable("spending") : undefined}
					onRemove={spending ? () => disable("spending") : undefined}
				>
					{spending && <SpendingForm config={spending.config} onChange={patchSpending} />}
				</InspectorSection>

				<InspectorSection
					label="Quick Swap"
					info={QUICKSWAP_DESCRIPTION}
					onAdd={!quickswap ? () => enable("quickswap") : undefined}
					onRemove={quickswap ? () => disable("quickswap") : undefined}
				>
					{quickswap && <QuickswapForm config={quickswap.config} onChange={patchQuickswap} />}
				</InspectorSection>

				<InspectorSection
					label="Order Book"
					info={ORDERBOOK_DESCRIPTION}
					onAdd={!orderbook ? () => enable("orderbook") : undefined}
					onRemove={orderbook ? () => disable("orderbook") : undefined}
				>
					{orderbook && <OrderbookForm config={orderbook.config} onChange={patchOrderbook} />}
				</InspectorSection>

				{(data.state === "new" || data.state === "deploying") && (
					<InspectorSection label="Expiry">
						<ExpiryPicker
							value={draft.expiresAtMs}
							onChange={(ms) => patch(node.id, { draftPermit: { ...draft, expiresAtMs: ms } })}
						/>
					</InspectorSection>
				)}
			</div>

			{data.errorMessage && <ErrorBanner message={data.errorMessage} />}
		</div>
	);
}
