"use client";
import { Button } from "@/ui/button";
import { useCanvas } from "../useCanvas";
import { Transaction, type TransactionObjectArgument } from "@mysten/sui/transactions";
import { useCurrentAccount } from "@mysten/dapp-kit-react";
import { useSigilClient } from "@/hooks/useSigilClient";
import { filterNodeByType } from "../utils";
import { CoinKey, COINS } from "@/config";
import { isValidSuiAddress, parseToUnits } from "@mysten/sui/utils";

export function ActionBar() {
	const nodes = useCanvas((s) => s.nodes);
	const edges = useCanvas((s) => s.edges);
	const client = useSigilClient();
	const { sigil } = client;
	const account = useCurrentAccount();

	const somethingWrong = (msg: string) => {
		alert("Something wrong: " + msg)
	}

	const getCoin = (coinKey: CoinKey) => {
		if (!Object.hasOwn(COINS, coinKey)) {
			somethingWrong(`${coinKey} is not supported`);
			return null;
		}
		const coin = COINS[coinKey];
		if (!isValidSuiAddress(coin.address)) {
			somethingWrong(`${coinKey}'address is invalid: ${coin.address}`);
			return null;
		}
		return coin;
	}

	const handlePublish = async () => {
		if (!account) {
			somethingWrong("no wallet connected");
			return;
		}

		console.log("nodes", nodes);
		console.log("edges", edges);

		const agencyNode = nodes.find(filterNodeByType("agency"));
		if (!agencyNode) {
			somethingWrong("Agency is required");
			return
		};
		const permitNodes = nodes.filter(filterNodeByType("permit"));
		const initialDeposits = agencyNode.data.draftAgency?.initialDeposits.map(({ coinKey, amount }) => {
			const coin = getCoin(coinKey);
			if (!coin) {
				return null;
			}
			return {
				coinKey,
				coin,
				amount,
				amount_raw: parseToUnits(amount, coin.decimals),
			}
		}).filter(x => x != null) ?? [];

		// Pre-fetch owned coin objects for every non-SUI deposit type. SUI is
		// taken from `tx.gas`; other coins need real on-chain object IDs to
		// split from.
		const nonSuiTypes = new Set<string>();
		for (const d of initialDeposits) {
			if (d.coinKey !== "SUI") nonSuiTypes.add(d.coin.type);
		}
		const ownedByType = new Map<string, string[]>();
		for (const coinType of nonSuiTypes) {
			const objectIds: string[] = [];
			let cursor: string | null = null;
			do {
				const page = await client.core.listCoins({
					owner: account.address,
					coinType,
					cursor,
				});
				objectIds.push(...page.objects.map((c) => c.objectId));
				cursor = page.hasNextPage ? page.cursor : null;
			} while (cursor);
			if (objectIds.length === 0) {
				somethingWrong(`no ${coinType} coins owned by wallet`);
				return;
			}
			ownedByType.set(coinType, objectIds);
		}

		const tx = new Transaction();

		// 1. new agency — produces (Agency, OwnerCap)
		const newAgency = tx.add(sigil.call.agency._new());
		const agency = newAgency[0]!;
		const cap = newAgency[1]!;

		// 2. deposit into agency — borrows &mut Agency.
		const mergedSourceByType = new Map<string, TransactionObjectArgument>();
		for (const d of initialDeposits) {
			let source: TransactionObjectArgument;
			if (d.coinKey === "SUI") {
				source = tx.gas;
			} else {
				const cached = mergedSourceByType.get(d.coin.type);
				if (cached) {
					source = cached;
				} else {
					const ids = ownedByType.get(d.coin.type)!;
					const primary = tx.object(ids[0]!);
					if (ids.length > 1) {
						tx.mergeCoins(primary, ids.slice(1).map((id) => tx.object(id)));
					}
					mergedSourceByType.set(d.coin.type, primary);
					source = primary;
				}
			}
			const [split] = tx.splitCoins(source, [d.amount_raw]);
			tx.add(
				sigil.call.agency.depositCoin({
					arguments: { agency, coin: split },
					typeArguments: [d.coin.type],
				}),
			);
		}

		// 3. new permits — borrows &Agency, &OwnerCap
		const permits = permitNodes.map((p) => {
			const permit = tx.add(
				sigil.call.permit._new({
					arguments: {
						agency,
						cap,
						expiresAt: p.data.draftPermit?.expiresAtMs || 0
					},
				}),
			);

			p.data.policies.map((policy) => {
				switch (policy.kind) {
					case "spending":
						tx.add(sigil.call.coinAdapter.register({
							arguments: { permit, cap }
						}));
						policy.config.coinPolicies.forEach((cp) => {
							const coin = getCoin(cp.coinKey);
							if (!coin) {
								return;
							}
							tx.add(sigil.call.coinAdapter.setPolicy({
								arguments: {
									permit,
									cap,
									perTxMax: cp.perTxMax,
									windowsMax: cp.windows.map((v) => v.max),
									windowsResetMs: cp.windows.map((v) => v.resetMs),
								},
								typeArguments: [coin.type],
							}));
						})
						break;
					case "quickswap":
						tx.add(sigil.call.deepbookSwap.register({
							arguments: {
								permit,
								cap,
								maxDeepFeePerTx: policy.config.maxDeepFeePerTx,
							}
						}));
						policy.config.coinBudgets.forEach((cb) => {
							const coin = getCoin(cb.coinKey);
							if (!coin) {
								return;
							}
							tx.add(
								sigil.call.deepbookSwap.setCoinBudget({
									arguments: {
										permit,
										cap,
										perTxMax: cb.perTxMax,
										windowsMax: cb.windows.map((v) => v.max),
										windowsResetMs: cb.windows.map((v) => v.resetMs),
									},
									typeArguments: [coin.type]
								})
							)
						});
						policy.config.poolPolicies.forEach((pp) => {
							tx.add(
								sigil.call.deepbookSwap.setPoolPolicy({
									arguments: {
										permit,
										cap,
										maxInPerTx: pp.maxInPerTx,
										poolId: pp.poolKey,
									}
								})
							)
						});
						break;
					case "orderbook":
						break;
				}
			})

			return permit;
		});

		// 4. share agency
		tx.add(sigil.call.agency.share({ arguments: { agency } }));

		// 5. share permits
		permits.forEach((permit) => {
			tx.add(sigil.call.permit.share({ arguments: { permit } }));
		});

		// 6. transfer owner cap to sender
		tx.transferObjects([cap], account.address);
	};

	return (
		<Button
			className="shadow-md"
			variant="primary"
			size="md"
			onClick={handlePublish}
		>
			Publish Workflow
		</Button>
	);
}
