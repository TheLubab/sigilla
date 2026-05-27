"use client";
import { type NodeProps } from "@xyflow/react";

import { AgencyNodeType } from "./Node";

export function DeployedState({ data }: NodeProps<AgencyNodeType>) {
	const balances = data.agency?.balances ?? [];

	const totalUsd = balances.every((b) => b.usd)
		? balances.reduce((sum, b) => sum + parseFloat(b.usd!.replace(/,/g, "")), 0)
		: null;

	const totalDisplay =
		totalUsd !== null
			? `$${totalUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
			: "—";

	return (
		<main className="relative z-50 p-4 h-full flex flex-col justify-between">
			<div className="flex justify-between items-center mb-1 text-xxs uppercase font-semibold tracking-wider">
				<span className="opacity-70">Balance</span>
				<div className="flex items-center gap-1">
					<span className="h-1.5 w-1.5 rounded-full bg-green-600" />
					<span className="opacity-70">Active</span>
				</div>
			</div>

			<div className="text-2xl font-bold tracking-tight">
				{totalDisplay}
			</div>

			<ul className="flex flex-col gap-1.5 my-2">
				{balances.map(({ usd, amount, symbol }) => (
					<li className="flex justify-between items-center font-medium px-0.5 opacity-70" key={symbol}>
						<span>{amount} {symbol}</span>
						<span>{usd ? `$${usd}` : "—"}</span>
					</li>
				))}
			</ul>

			<div className="grid grid-cols-2 gap-1.5 mt-auto">
				<button className="py-1.5 px-2 rounded-xl bg-base-50/40 hover:bg-base-50/60 cursor-pointer font-medium transition-all text-center">
					Deposit
				</button>
				<button className="py-1.5 px-2 rounded-xl bg-black/10 hover:bg-black/20 cursor-pointer font-medium transition-all text-center">
					Withdraw
				</button>
			</div>
		</main>
	);
}
