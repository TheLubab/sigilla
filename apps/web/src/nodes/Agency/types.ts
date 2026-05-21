import type { CoinKey } from "@/lib/hooks/useWalletCoins";

export interface AgencyData {
	agencyId: string;
	ownerCapId: string;
	balances: Array<{ type: string; symbol: string; amount: string; usd?: string }>;
	objects: Array<{ type: string; id: string; }>;
}

export interface DraftAgencyInitialDeposit {
	coinKey: CoinKey;
	/** Human-readable decimal string (e.g. "100" or "12.5"). */
	amount: string;
}

export interface DraftAgencyData {
	initialDeposits: Array<DraftAgencyInitialDeposit>;
}
