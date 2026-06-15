"use client";

// ─────────────────────────────────────────────────────────────────────────────
// Demo-only fake activity feed.
//
// Synthesises ActivityEvents that stream in live, for screen recordings where
// there's no real on-chain traffic to show. Events are shaped to match what the
// indexer emits, so they render through `describeActivity` exactly like the real
// thing — same coin types and pool IDs from config, so amounts/pairs resolve.
//
// Enable by adding `?demo` to the agency URL (or passing `demo` to ActivityPanel).
// Nothing here touches the chain or the DB.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from "react";

import { COINS, networkConfig, getCoinByType } from "@/config";
import type { ActivityEvent } from "@/server/queries/getAgencyActivity";

// Fake package id — only the trailing `module::Event` suffix matters to
// `describeActivity`, so the prefix is arbitrary.
const PKG = "0xdem0";

// Friendly identities so rows read nicely instead of as raw hex. ActivityPanel
// merges these into the permit-name / agent-label maps when in demo mode.
export const DEMO_PERMITS = [
	{ id: "0xperm1700000000000000000000000000000000000000000000000000000001", name: "Market maker" },
	{ id: "0xperm1700000000000000000000000000000000000000000000000000000002", name: "DCA bot" },
	{ id: "0xperm1700000000000000000000000000000000000000000000000000000003", name: "Rebalancer" },
] as const;

export const DEMO_AGENTS = [
	{ address: "0xa9e7000000000000000000000000000000000000000000000000000000000001", label: "mm-alpha" },
	{ address: "0xa9e7000000000000000000000000000000000000000000000000000000000002", label: "dca-sui" },
	{ address: "0xa9e7000000000000000000000000000000000000000000000000000000000003", label: "rebal-01" },
] as const;

// Rough human price (quote per base) per pair, so order prices look sane. The
// key is the user-facing pair label, e.g. "SUI/DBUSDC".
const PRICE_ANCHORS: Record<string, number> = {
	"SUI/DBUSDC": 3.6,
	"DEEP/SUI": 0.08,
	"DEEP/DBUSDC": 0.12,
	"DBUSDT/DBUSDC": 1.0,
	"DBTC/DBUSDC": 64000,
};

// Plausible order/swap base quantity per base symbol.
const QTY_ANCHORS: Record<string, number> = {
	SUI: 120,
	DEEP: 2500,
	DBTC: 0.05,
	DBUSDT: 500,
	DBUSDC: 500,
};

// ─── small random helpers ──────────────────────────────────────────────────

function rand(min: number, max: number): number {
	return min + Math.random() * (max - min);
}
function pick<T>(arr: readonly T[]): T {
	return arr[Math.floor(Math.random() * arr.length)]!;
}
function jitter(anchor: number, frac = 0.25): number {
	return anchor * rand(1 - frac, 1 + frac);
}
/** Human amount → smallest-unit u64 string. */
function toRaw(human: number, decimals: number): string {
	return String(Math.max(1, Math.round(human * 10 ** decimals)));
}

// Deepbook price encoding: raw = human * 1e9 * 10^(quoteDec - baseDec).
function toPriceRaw(human: number, baseDec: number, quoteDec: number): string {
	return String(Math.max(1, Math.round(human * 1e9 * 10 ** (quoteDec - baseDec))));
}

let seq = 0;
function nextId(): string {
	seq += 1;
	return `demo-${seq}`;
}

// ─── config-derived menus ───────────────────────────────────────────────────

const POOLS = Object.entries(networkConfig.pools).map(([key, p]) => {
	const pair = key.replace("_", "/");
	const [, base] = getCoinByType(p.base);
	const [, quote] = getCoinByType(p.quote);
	return {
		id: p.id as string,
		pair,
		baseType: p.base as string,
		quoteType: p.quote as string,
		baseDec: base?.decimals ?? 9,
		quoteDec: quote?.decimals ?? 6,
		baseSym: base?.symbol ?? "?",
		quoteSym: quote?.symbol ?? "?",
		price: PRICE_ANCHORS[pair] ?? 1,
		qty: QTY_ANCHORS[base?.symbol ?? ""] ?? 100,
	};
});

// Spendable coins for the "Spent X" rows — prefer a couple of recognisable ones.
const SPEND_COINS = (["DBUSDC", "SUI", "DEEP"] as const)
	.map((sym) => {
		const c = (COINS as Record<string, { type: string; decimals: number; symbol: string } | undefined>)[sym];
		return c ? { type: c.type, decimals: c.decimals } : null;
	})
	.filter((c): c is { type: string; decimals: number } => !!c);

// ─── event builders ──────────────────────────────────────────────────────────

type Build = (now: number) => ActivityEvent;

function base(now: number, eventType: string, data: Record<string, unknown>): ActivityEvent {
	return {
		id: nextId(),
		permitId: pick(DEMO_PERMITS).id,
		capId: null,
		eventType,
		sender: pick(DEMO_AGENTS).address,
		timestampMs: String(now),
		txDigest: randDigest(),
		data,
	};
}

function randDigest(): string {
	const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz123456789";
	let out = "";
	for (let i = 0; i < 44; i++) out += chars[Math.floor(Math.random() * chars.length)];
	return out;
}

const buildSwap: Build = (now) => {
	const pool = pick(POOLS);
	const baseToQuote = Math.random() < 0.5;
	const inHuman = jitter(pool.qty * (baseToQuote ? 1 : pool.price));
	const inDec = baseToQuote ? pool.baseDec : pool.quoteDec;
	const outDec = baseToQuote ? pool.quoteDec : pool.baseDec;
	const rate = baseToQuote ? pool.price : 1 / pool.price;
	const outHuman = inHuman * rate * rand(0.985, 0.999); // a little slippage
	const data: Record<string, unknown> = {
		base_type: pool.baseType,
		quote_type: pool.quoteType,
		is_base_to_quote: baseToQuote,
		amount_in: toRaw(inHuman, inDec),
		amount_out: toRaw(outHuman, outDec),
		amount_unfilled: Math.random() < 0.2 ? toRaw(inHuman * rand(0.05, 0.2), inDec) : "0",
	};
	return base(now, `${PKG}::deepbook_swap_adapter::SwapExecuted`, data);
};

const buildLimit: Build = (now) => {
	const pool = pick(POOLS);
	const isBid = Math.random() < 0.5;
	const data = {
		pool_id: pool.id,
		is_bid: isBid,
		quantity: toRaw(jitter(pool.qty), pool.baseDec),
		price: toPriceRaw(jitter(pool.price, 0.04), pool.baseDec, pool.quoteDec),
		inserted: Math.random() < 0.85,
	};
	return base(now, `${PKG}::deepbook_orders_adapter::LimitOrderPlaced`, data);
};

const buildMarket: Build = (now) => {
	const pool = pick(POOLS);
	const data = {
		pool_id: pool.id,
		is_bid: Math.random() < 0.5,
		quantity: toRaw(jitter(pool.qty), pool.baseDec),
	};
	return base(now, `${PKG}::deepbook_orders_adapter::MarketOrderPlaced`, data);
};

const buildSpend: Build = (now) => {
	const coin = SPEND_COINS.length ? pick(SPEND_COINS) : { type: "0x2::sui::SUI", decimals: 9 };
	const human = coin.decimals >= 9 ? jitter(40) : jitter(250);
	return base(now, `${PKG}::coin_adapter::CoinTaken`, {
		coin_type: coin.type,
		amount: toRaw(human, coin.decimals),
	});
};

const buildCancel: Build = (now) =>
	base(now, `${PKG}::deepbook_orders_adapter::OrderCanceled`, { pool_id: pick(POOLS).id });

const buildSettle: Build = (now) =>
	base(
		now,
		Math.random() < 0.5
			? `${PKG}::deepbook_orders_adapter::SettledAmountsWithdrawn`
			: `${PKG}::deepbook_orders_adapter::RebatesClaimed`,
		{ pool_id: pick(POOLS).id },
	);

// Weighted menu — trading dominates, housekeeping is rare.
const MENU: { build: Build; weight: number }[] = [
	{ build: buildSwap, weight: 5 },
	{ build: buildLimit, weight: 4 },
	{ build: buildMarket, weight: 2 },
	{ build: buildSpend, weight: 2 },
	{ build: buildCancel, weight: 1 },
	{ build: buildSettle, weight: 1 },
];
const TOTAL_WEIGHT = MENU.reduce((s, m) => s + m.weight, 0);

function makeEvent(now: number): ActivityEvent {
	let r = Math.random() * TOTAL_WEIGHT;
	for (const m of MENU) {
		r -= m.weight;
		if (r <= 0) return m.build(now);
	}
	return buildSwap(now);
}

// ─── hook ─────────────────────────────────────────────────────────────────────

const SEED_COUNT = 7;
const MAX_EVENTS = 40;

/**
 * Returns a live-updating list of fake events when `enabled`. A fresh event
 * arrives every ~2.5–4s; a 1s tick re-renders so relative timestamps count up.
 */
export function useDemoActivity(enabled: boolean): ActivityEvent[] {
	const [events, setEvents] = useState<ActivityEvent[]>([]);
	const [, force] = useState(0);
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		if (!enabled) {
			setEvents([]);
			return;
		}

		// Seed with a handful of events spread over the last few minutes.
		const now = Date.now();
		const seeded: ActivityEvent[] = [];
		for (let i = 0; i < SEED_COUNT; i++) {
			seeded.push(makeEvent(now - i * Math.round(rand(20_000, 70_000))));
		}
		setEvents(seeded);

		const scheduleNext = () => {
			timer.current = setTimeout(
				() => {
					setEvents((prev) => [makeEvent(Date.now()), ...prev].slice(0, MAX_EVENTS));
					scheduleNext();
				},
				Math.round(rand(2500, 4000)),
			);
		};
		scheduleNext();

		// Tick so "5s" → "6s" etc. update between event arrivals.
		const tick = setInterval(() => force((n) => n + 1), 1000);

		return () => {
			if (timer.current) clearTimeout(timer.current);
			clearInterval(tick);
		};
	}, [enabled]);

	return events;
}
