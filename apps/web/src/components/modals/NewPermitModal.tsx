"use client";

import { useState } from "react";
import { Transaction } from "@mysten/sui/transactions";
import { useCurrentAccount } from "@mysten/dapp-kit-react";
import { useQueryClient } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Loading03Icon } from "@hugeicons/core-free-icons";
import toast from "react-hot-toast";

import { useSigilClient } from "@/hooks/useSigilClient";
import { dAppKit } from "@/dapp-kit";
import { ExpiryPicker } from "@/canvas/nodes/Permit/inspector/ExpiryField";
import {
	POLICY_MODULES,
	type PolicyBuildCtx,
	type PolicyConfig,
	type PolicyKind,
} from "@/canvas/nodes/Permit/policies";
import { makeCoinCache } from "@/lib/coins/helpers";
import { InspectorSection } from "@/canvas/ui/inspector/primitives";

/**
 * Bundles `permit::new` + adapter `register` + per-coin/per-pool
 * `set*` calls into one PTB. The policy modules' `publish.build`
 * already emits these — we just wire them with `prev = null` (everything
 * is "first time" inside a fresh permit).
 */
export function NewPermitModal({
	open, onClose, agencyId, ownerCapId,
}: {
	open: boolean;
	onClose: () => void;
	agencyId: string;
	ownerCapId: string | null;
}) {
	const client = useSigilClient();
	const account = useCurrentAccount();
	const queryClient = useQueryClient();
	const [expiresAtMs, setExpiresAtMs] = useState(0);
	const [policies, setPolicies] = useState<PolicyConfig[]>([]);
	const [submitting, setSubmitting] = useState(false);

	if (!open) return null;

	const enable = (kind: PolicyKind) => {
		const m = POLICY_MODULES.find((m) => m.kind === kind)!;
		setPolicies([...policies, { id: kind, kind, config: m.defaultConfig() } as PolicyConfig]);
	};
	const disable = (kind: PolicyKind) =>
		setPolicies(policies.filter((p) => p.kind !== kind));
	const patchPolicy = (kind: PolicyKind, config: unknown) =>
		setPolicies(policies.map((p) => (p.kind === kind ? ({ ...p, config } as PolicyConfig) : p)));

	const handleSubmit = async () => {
		if (!account) {
			toast.error("Connect a wallet first");
			return;
		}
		if (!ownerCapId) {
			toast.error("Owner cap not yet indexed — try again in a moment");
			return;
		}
		setSubmitting(true);
		try {
			const tx = new Transaction();
			const sigil = client.sigil;
			const agency = tx.object(agencyId);
			const cap = tx.object(ownerCapId);
			const permit = tx.add(sigil.call.permit._new({
				arguments: { agency, cap, expiresAt: expiresAtMs },
			}));

			const { useCoin } = makeCoinCache();
			const policyCtx: PolicyBuildCtx = {
				tx, sigil, permit, cap,
				resolveCoin: (k) => useCoin(k),
			};
			for (const p of policies) {
				const m = POLICY_MODULES.find((m) => m.kind === p.kind)!;
				m.publish.build?.(p as never, null, policyCtx);
			}

			tx.add(sigil.call.permit.share({ arguments: { permit } }));

			const result = await dAppKit.signAndExecuteTransaction({ transaction: tx });
			if (result.FailedTransaction) {
				throw new Error(result.FailedTransaction.status.error?.message ?? "Transaction failed");
			}
			await client.core.waitForTransaction({
				result,
				include: { effects: true, events: true },
			});

			toast.success("Permit created");
			queryClient.invalidateQueries({ queryKey: ["agency-live", agencyId] });
			onClose();
		} catch (e) {
			toast.error(e instanceof Error ? e.message : "Failed to create permit");
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
			<div
				className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-base-50 p-6 shadow-xl"
				onClick={(e) => e.stopPropagation()}
			>
				<div className="flex items-center justify-between mb-6">
					<h2 className="text-xl font-semibold tracking-tight">New Permit</h2>
					<button onClick={onClose} className="rounded p-1 opacity-60 hover:opacity-100">
						<HugeiconsIcon icon={Cancel01Icon} className="h-4 w-4" strokeWidth={2.5} />
					</button>
				</div>

				<p className="mb-4 text-sm text-muted">
					Wire the rules an agent must follow. Created in one transaction with
					all initial policies; edits later go straight to chain.
				</p>

				<div className="flex flex-col gap-4">
					<InspectorSection label="Expiry">
						<ExpiryPicker value={expiresAtMs} onChange={setExpiresAtMs} />
					</InspectorSection>

					{POLICY_MODULES.map((m) => {
						const policy = policies.find((p) => p.kind === m.kind);
						const Form = m.Form;
						return (
							<InspectorSection
								key={m.kind}
								label={m.label}
								info={m.description}
								onAdd={!policy ? () => enable(m.kind) : undefined}
								onRemove={policy ? () => disable(m.kind) : undefined}
							>
								{policy && (
									<Form
										config={policy.config as never}
										onChange={(c) => patchPolicy(m.kind, c)}
									/>
								)}
							</InspectorSection>
						);
					})}
				</div>

				<div className="flex justify-end gap-2 mt-6">
					<button
						type="button"
						onClick={onClose}
						disabled={submitting}
						className="rounded-full px-4 py-2 text-sm font-medium opacity-60 hover:opacity-100"
					>
						Cancel
					</button>
					<button
						type="button"
						onClick={handleSubmit}
						disabled={submitting || !account || !ownerCapId}
						className="inline-flex items-center gap-1.5 rounded-full bg-base-900 px-5 py-2 text-sm font-medium text-base-50 transition-all hover:bg-accent disabled:opacity-40"
					>
						{submitting && (
							<HugeiconsIcon icon={Loading03Icon} className="h-3.5 w-3.5 animate-spin" />
						)}
						{submitting ? "Creating…" : "Create Permit"}
					</button>
				</div>
			</div>
		</div>
	);
}
