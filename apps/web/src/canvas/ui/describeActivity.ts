import { getCoinByType, networkConfig } from '@/config';
import type { ActivityEvent } from '@/server/queries/getAgencyActivity';

// Deepbook v3 stores order price as: quote_smallest * 1e9 / base_smallest.
// Converting to a human price (quote per base) cancels the smallest-unit scales:
//   human = raw * 10^(baseDecimals - quoteDecimals) / 1e9
const DEEPBOOK_PRICE_SCALING = 1e9;

export type ActivityKind =
  | 'spend'
  | 'swap'
  | 'order-buy'
  | 'order-sell'
  | 'cancel'
  | 'settle'
  | 'admin'
  | 'unknown';

export interface ActivityDescriptor {
  kind: ActivityKind;
  /** Human sentence, amounts already inlined. */
  title: string;
  /** Optional trailing context (e.g. pool pair) shown muted. */
  context?: string;
}

// ─── value helpers ────────────────────────────────────────────────────────────

/** TypeName payloads arrive as a string or `{ name }`, with or without `0x`. */
function typeStr(v: unknown): string {
  const raw =
    typeof v === 'string'
      ? v
      : v && typeof v === 'object' && 'name' in v
        ? String((v as { name: unknown }).name)
        : '';
  if (!raw) return '';
  return raw.startsWith('0x') ? raw : `0x${raw}`;
}

interface CoinMeta {
  symbol: string;
  decimals: number;
}

function coinMeta(typeName: unknown): CoinMeta {
  const ct = typeStr(typeName);
  if (ct) {
    const [, coin] = getCoinByType(ct);
    if (coin) return { symbol: coin.symbol, decimals: coin.decimals };
  }
  // Fall back to the last `::`-segment so we at least name the coin.
  const tail = ct.split('::').pop() ?? '';
  return { symbol: tail || '?', decimals: 0 };
}

/** Format a smallest-unit u64 string into a trimmed human amount. */
function fmtAmount(raw: unknown, decimals: number): string {
  const n = Number(raw) / 10 ** decimals;
  if (!Number.isFinite(n)) return String(raw ?? '');
  if (n === 0) return '0';
  if (Math.abs(n) >= 1_000_000) return `${trim(n / 1_000_000)}M`;
  if (Math.abs(n) >= 1_000) return `${trim(n / 1_000)}k`;
  return trim(n);
}

function trim(n: number): string {
  return n.toLocaleString(undefined, {
    maximumFractionDigits: Math.abs(n) >= 1 ? 4 : 6,
  });
}

interface PoolMeta {
  pair: string;
  base: CoinMeta;
  quote: CoinMeta;
}

function poolMeta(poolId: unknown): PoolMeta | null {
  const id = String(poolId ?? '').toLowerCase();
  if (!id) return null;
  for (const [key, pool] of Object.entries(networkConfig.pools)) {
    if (String(pool.id).toLowerCase() === id) {
      return {
        pair: key.replace('_', '/'),
        base: coinMeta(pool.base),
        quote: coinMeta(pool.quote),
      };
    }
  }
  return null;
}

function fmtPrice(raw: unknown, base: CoinMeta, quote: CoinMeta): string {
  const human =
    (Number(raw) * 10 ** (base.decimals - quote.decimals)) / DEEPBOOK_PRICE_SCALING;
  if (!Number.isFinite(human)) return String(raw ?? '');
  return trim(human);
}

// ─── descriptor ───────────────────────────────────────────────────────────────

/** Match on the trailing `module::Event` so the package id is irrelevant. */
function suffix(eventType: string): string {
  return eventType.split('::').slice(-2).join('::');
}

/** Humanise a raw `Event` name as a last resort: "SwapExecuted" → "Swap executed". */
function humanizeEventName(eventType: string): string {
  const name = eventType.split('::').pop() ?? eventType;
  const spaced = name.replace(/([a-z])([A-Z])/g, '$1 $2');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase();
}

export function describeActivity(event: ActivityEvent): ActivityDescriptor {
  const d = event.data ?? {};
  const sfx = suffix(event.eventType);

  switch (sfx) {
    case 'coin_adapter::CoinTaken': {
      const coin = coinMeta(d.coin_type);
      return { kind: 'spend', title: `Spent ${fmtAmount(d.amount, coin.decimals)} ${coin.symbol}` };
    }

    case 'deepbook_swap_adapter::SwapExecuted': {
      const base = coinMeta(d.base_type);
      const quote = coinMeta(d.quote_type);
      const baseToQuote = Boolean(d.is_base_to_quote);
      const inCoin = baseToQuote ? base : quote;
      const outCoin = baseToQuote ? quote : base;
      const inAmt = fmtAmount(d.amount_in, inCoin.decimals);
      const outAmt = fmtAmount(d.amount_out, outCoin.decimals);
      const unfilled = Number(d.amount_unfilled ?? 0) > 0
        ? `${fmtAmount(d.amount_unfilled, inCoin.decimals)} ${inCoin.symbol} unfilled`
        : undefined;
      return {
        kind: 'swap',
        title: `Swapped ${inAmt} ${inCoin.symbol} → ${outAmt} ${outCoin.symbol}`,
        context: unfilled,
      };
    }

    case 'deepbook_orders_adapter::LimitOrderPlaced': {
      const pool = poolMeta(d.pool_id);
      const side = d.is_bid ? 'buy' : 'sell';
      const base = pool?.base ?? { symbol: '', decimals: 0 };
      const quote = pool?.quote ?? { symbol: '', decimals: 0 };
      const qty = fmtAmount(d.quantity, base.decimals);
      const price = fmtPrice(d.price, base, quote);
      const filled = d.inserted === false ? 'filled/expired' : undefined;
      return {
        kind: d.is_bid ? 'order-buy' : 'order-sell',
        title: `Limit ${side} ${qty} ${base.symbol} @ ${price} ${quote.symbol}`.trim(),
        context: filled ?? pool?.pair,
      };
    }

    case 'deepbook_orders_adapter::MarketOrderPlaced': {
      const pool = poolMeta(d.pool_id);
      const side = d.is_bid ? 'buy' : 'sell';
      const base = pool?.base ?? { symbol: '', decimals: 0 };
      const qty = fmtAmount(d.quantity, base.decimals);
      return {
        kind: d.is_bid ? 'order-buy' : 'order-sell',
        title: `Market ${side} ${qty} ${base.symbol}`.trim(),
        context: pool?.pair,
      };
    }

    case 'deepbook_orders_adapter::OrderModified': {
      const pool = poolMeta(d.pool_id);
      const base = pool?.base ?? { symbol: '', decimals: 0 };
      return {
        kind: 'admin',
        title: `Modified order → ${fmtAmount(d.new_quantity, base.decimals)} ${base.symbol}`.trim(),
        context: pool?.pair,
      };
    }

    case 'deepbook_orders_adapter::OrderCanceled':
      return { kind: 'cancel', title: 'Canceled an order', context: poolMeta(d.pool_id)?.pair };

    case 'deepbook_orders_adapter::OrdersCanceled':
      return {
        kind: 'cancel',
        title: `Canceled ${Number(d.count ?? 0)} orders`,
        context: poolMeta(d.pool_id)?.pair,
      };

    case 'deepbook_orders_adapter::AllOrdersCanceled':
      return { kind: 'cancel', title: 'Canceled all orders', context: poolMeta(d.pool_id)?.pair };

    case 'deepbook_orders_adapter::SettledAmountsWithdrawn':
      return { kind: 'settle', title: 'Withdrew settled funds', context: poolMeta(d.pool_id)?.pair };

    case 'deepbook_orders_adapter::RebatesClaimed':
      return { kind: 'settle', title: 'Claimed maker rebates', context: poolMeta(d.pool_id)?.pair };

    case 'deepbook_orders_adapter::OpenOrdersReset':
      return { kind: 'admin', title: `Reset open-order counter (${Number(d.open_orders ?? 0)})` };

    default:
      return { kind: 'unknown', title: humanizeEventName(event.eventType) };
  }
}
