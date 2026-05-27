"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CancelCircleIcon, Loading02Icon, Loading03Icon } from "@hugeicons/core-free-icons";

import { cn } from "@/lib/utils";
import type { PermitData } from "../types";
import { useRevokePermit } from "../hooks/useRevokePermit";

interface Props {
	nodeId: string;
	permit: PermitData;
	upstreamOwnerCapId: string | null;
	revoked: boolean;
}

export function DeployedState({ nodeId, permit, upstreamOwnerCapId, revoked }: Props) {
	const revoke = useRevokePermit();
	const [busy, setBusy] = useState(false);
	const canRevoke = !revoked && !!upstreamOwnerCapId && !busy;

	const handleRevoke = async () => {
		if (!canRevoke || !upstreamOwnerCapId) return;
		setBusy(true);
		try {
			await revoke({
				nodeId,
				permitId: permit.permitId,
				ownerCapId: upstreamOwnerCapId,
				permitCapId: permit.permitCapId,
			});
		} finally {
			setBusy(false);
		}
	};

	return (
		<>
			{revoked ? (
				<div className="flex w-full items-center justify-center gap-1.5 py-2 text-xxs font-medium">
					<HugeiconsIcon icon={CancelCircleIcon} className="size-3.5" strokeWidth={2.5} />
					Access revoked
				</div>
			) : (
				<button
					type="button"
					disabled={!canRevoke || busy}
					onClick={handleRevoke}
					title={!upstreamOwnerCapId ? "Upstream Agency must be deployed first" : "Revoke agent access, irreversible!"}
					className="mx-auto flex px-3 cursor-pointer rounded-full items-center justify-center gap-1.5 bg-red-500 py-1 text-xxs font-medium text-base-50 hover:bg-red-600 disabled:opacity-35 disabled:pointer-events-none"
				>
					{busy &&
						<HugeiconsIcon icon={Loading03Icon} className={"size-3.5 animate-spin"} strokeWidth={2.5} />
					}
					{busy ? "Revoking…" : "Revoke"}
				</button>
			)}
		</>
	);
}
